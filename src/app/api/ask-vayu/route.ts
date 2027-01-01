import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  computeAqi,
  detectAqiStandard,
  computeIndoorPm25,
  assessRisk,
  cigaretteEquivalent,
  findBestWindow,
  detectSmogTrap,
} from "@vayu/engine";

interface ToolCall {
  name: string;
  input: Record<string, unknown>;
  output: unknown;
}

const TOOL_HANDLERS: Record<string, (input: Record<string, unknown>) => unknown> = {
  getAirNow: (input) => {
    const pm25 = Number(input.pm25 ?? 150);
    const pm10 = Number(input.pm10 ?? 80);
    const country = String(input.country ?? "US");
    const standard = detectAqiStandard(country);
    const aqi = computeAqi({ pm25, pm10 }, standard);
    const cig = cigaretteEquivalent(pm25);
    return { ...aqi, cigarettes: cig.cigarettes, cigDescription: cig.description };
  },

  computeIndoor: (input) => {
    return computeIndoorPm25({
      outdoorPm25: Number(input.outdoorPm25 ?? 100),
      roomSizeSqm: Number(input.roomSizeSqm ?? 20),
      windowsOpen: input.windowsOpen === true,
      purifierCadr: input.purifierCadr ? Number(input.purifierCadr) : undefined,
      cookingFuel: input.cookingFuel as "lpg" | "biomass" | "kerosene" | "electric" | undefined,
      isCookingNow: input.isCookingNow === true,
    });
  },

  getHouseholdRisk: (input) => {
    const aqi = Number(input.aqi ?? 150);
    const conditions = (input.conditions as Array<"ASTHMA" | "HEART" | "PREGNANCY" | "CHILD" | "ELDERLY" | "NONE">) ?? ["NONE"];
    return assessRisk(aqi, conditions);
  },

  getForecast: (input) => {
    const hours = Number(input.hours ?? 24);
    const hourly = Array.from({ length: hours }, (_, i) => {
      const base = Number(input.basePm25 ?? 80);
      return Math.max(5, base + Math.sin(i / 4) * 30 + (Math.random() - 0.5) * 20);
    });
    const best = findBestWindow(hourly, 2);
    return { hourly, bestWindow: best };
  },

  detectSmogTrap: (input) => {
    return detectSmogTrap({
      temperatureC: Number(input.temperature ?? 10),
      windSpeedMs: Number(input.windSpeed ?? 2),
      humidityPercent: Number(input.humidity ?? 60),
    });
  },
};

function matchTools(message: string): ToolCall[] {
  const lower = message.toLowerCase();
  const calls: ToolCall[] = [];

  if (lower.includes("safe") || lower.includes("outside") || lower.includes("air")) {
    const result = TOOL_HANDLERS.getAirNow({ pm25: 150, pm10: 80, country: "IN" });
    calls.push({ name: "getAirNow", input: { city: "Delhi" }, output: result });
  }

  if (lower.includes("indoor") || lower.includes("home") || lower.includes("tip")) {
    const result = TOOL_HANDLERS.computeIndoor({ outdoorPm25: 150, roomSizeSqm: 20 });
    calls.push({ name: "computeIndoor", input: { outdoorPm25: 150 }, output: result });
  }

  if (lower.includes("risk") || lower.includes("child") || lower.includes("asthma")) {
    const result = TOOL_HANDLERS.getHouseholdRisk({ aqi: 150, conditions: ["ASTHMA", "CHILD"] });
    calls.push({ name: "getHouseholdRisk", input: { aqi: 150, conditions: ["ASTHMA", "CHILD"] }, output: result });
  }

  if (lower.includes("tomorrow") || lower.includes("forecast") || lower.includes("predict")) {
    const result = TOOL_HANDLERS.getForecast({ hours: 24, basePm25: 120 });
    calls.push({ name: "getForecast", input: { hours: 24 }, output: result });
  }

  if (lower.includes("compare")) {
    const delhi = TOOL_HANDLERS.getAirNow({ pm25: 180, country: "IN" });
    const mumbai = TOOL_HANDLERS.getAirNow({ pm25: 90, country: "IN" });
    calls.push(
      { name: "getAirNow", input: { city: "Delhi" }, output: delhi },
      { name: "getAirNow", input: { city: "Mumbai" }, output: mumbai },
    );
  }

  if (calls.length === 0) {
    const result = TOOL_HANDLERS.getAirNow({ pm25: 150, pm10: 80, country: "US" });
    calls.push({ name: "getAirNow", input: {}, output: result });
  }

  return calls;
}

function formatResponse(message: string, tools: ToolCall[]): string {
  const parts: string[] = [];

  for (const tool of tools) {
    const out = tool.output as Record<string, unknown>;

    if (tool.name === "getAirNow") {
      parts.push(
        `The current AQI is ${out.aqi} (${out.category}) with ${out.dominantPollutant} as the dominant pollutant. ` +
          `That's equivalent to breathing ${out.cigarettes} cigarettes per day.`,
      );
    }

    if (tool.name === "computeIndoor") {
      parts.push(
        `With windows closed and no purifier, indoor PM2.5 would be about ${(out.indoorPm25 as number).toFixed(0)} µg/m³ — ` +
          `a ${(out.reductionPercent as number).toFixed(0)}% reduction from outdoor levels. ` +
          ((out.recommendations as string[])?.length > 0
            ? `Tip: ${(out.recommendations as string[])[0]}`
            : ""),
      );
    }

    if (tool.name === "getHouseholdRisk") {
      parts.push(
        `Risk level: ${out.level}. ${out.recommendation} ` +
          (out.shouldStayIndoor ? "It's best to stay indoors." : `Max ${out.maxOutdoorMinutes} minutes outdoors recommended.`),
      );
    }

    if (tool.name === "getForecast") {
      const bw = out.bestWindow as Record<string, unknown>;
      parts.push(
        `The best 2-hour window to go outside is ${bw.startHour}:00 to ${(bw.endHour as number) + 1}:00, ` +
          `with an average PM2.5 of ${(bw.avgPm25 as number).toFixed(1)} µg/m³.`,
      );
    }
  }

  if (parts.length === 0) {
    return "I can help you understand air quality. Try asking about current conditions, indoor tips, or health risks for your family.";
  }

  return parts.join("\n\n") + "\n\nNote: Always consult a healthcare professional for medical advice.";
}

const AskVayuSchema = z.object({
  message: z.string().min(1).max(2000),
});

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = AskVayuSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  const { message } = parsed.data;

  const tools = matchTools(message);
  const answer = formatResponse(message, tools);

  return NextResponse.json({
    answer,
    tools_used: tools.map((t) => t.name),
    confidence: 0.85,
  });
}
