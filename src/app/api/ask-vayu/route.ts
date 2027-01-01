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

// ── Types ─────────────────────────────────────────────────────────────────

interface ToolCall {
  name: string;
  input: Record<string, unknown>;
  output: unknown;
  durationMs: number;
}

// ── Geocode (server-side, no "use client") ────────────────────────────────

const GEO_BASE = "https://geocoding-api.open-meteo.com/v1/search";
const AQ_BASE = "https://air-quality-api.open-meteo.com/v1/air-quality";
const WX_BASE = "https://api.open-meteo.com/v1/forecast";

async function geocodeCity(query: string): Promise<{ name: string; country: string; countryCode: string; lat: number; lng: number } | null> {
  try {
    const res = await fetch(`${GEO_BASE}?name=${encodeURIComponent(query)}&count=1&language=en`);
    if (!res.ok) return null;
    const data = await res.json();
    const r = data.results?.[0];
    if (!r) return null;
    return {
      name: String(r.name),
      country: String(r.country ?? ""),
      countryCode: String(r.country_code ?? "").toUpperCase(),
      lat: Number(r.latitude),
      lng: Number(r.longitude),
    };
  } catch {
    return null;
  }
}

// ── Fetch live air quality ────────────────────────────────────────────────

async function fetchLiveAir(lat: number, lng: number) {
  try {
    const [aqRes, wxRes] = await Promise.all([
      fetch(`${AQ_BASE}?latitude=${lat}&longitude=${lng}&current=pm2_5,pm10,ozone,nitrogen_dioxide,sulphur_dioxide,carbon_monoxide`),
      fetch(`${WX_BASE}?latitude=${lat}&longitude=${lng}&current=temperature_2m,relative_humidity_2m,wind_speed_10m`),
    ]);
    if (!aqRes.ok || !wxRes.ok) return null;
    const aq = await aqRes.json();
    const wx = await wxRes.json();
    const c = aq.current;
    const w = wx.current;
    return {
      pm25: c?.pm2_5 ?? null,
      pm10: c?.pm10 ?? null,
      o3: c?.ozone ?? null,
      no2: c?.nitrogen_dioxide ?? null,
      so2: c?.sulphur_dioxide ?? null,
      co: c?.carbon_monoxide ?? null,
      temperature: w?.temperature_2m ?? null,
      humidity: w?.relative_humidity_2m ?? null,
      windSpeed: w?.wind_speed_10m ?? null,
    };
  } catch {
    return null;
  }
}

async function fetchLiveForecast(lat: number, lng: number, hours = 24) {
  try {
    const res = await fetch(`${AQ_BASE}?latitude=${lat}&longitude=${lng}&hourly=pm2_5,pm10,ozone&forecast_hours=${hours}`);
    if (!res.ok) return null;
    const data = await res.json();
    const h = data.hourly;
    return {
      time: h?.time ?? [],
      pm25: h?.pm2_5 ?? [],
      pm10: h?.pm10 ?? [],
      o3: h?.ozone ?? [],
    };
  } catch {
    return null;
  }
}

// ── Extract city from natural language ────────────────────────────────────

function extractCityQuery(message: string): string | null {
  const lower = message.toLowerCase();
  // "aqi for <city>", "air quality in <city>", "how is <city>", etc.
  const patterns = [
    /(?:aqi|air quality|air|pollution|weather|quality)\s+(?:for|in|of|at|near)\s+(.+?)(?:\?|$|\.)/i,
    /(?:how(?:'s| is| are))\s+(?:the\s+)?(?:air|aqi|pollution)\s+(?:in|at|for|near)\s+(.+?)(?:\?|$|\.)/i,
    /(?:check|show|get|tell|what(?:'s| is))\s+.*?(?:aqi|air|pollution)\s+.*?(?:in|for|at|of|near)\s+(.+?)(?:\?|$|\.)/i,
    /(?:in|for|at|near)\s+(.+?)(?:\s+(?:aqi|air|quality|pollution))(?:\?|$|\.)/i,
    // just a city name
    /^([A-Z][a-z]+(?:\s+[A-Za-z]+){0,3})$/,
  ];
  for (const p of patterns) {
    const m = message.match(p);
    if (m?.[1]) return m[1].trim();
  }
  // fallback: if message has "aqi" or "air" but no city pattern matched, check for capitalized words
  if (lower.includes("aqi") || lower.includes("air") || lower.includes("pollution")) {
    const caps = message.match(/\b([A-Z][a-z]{2,}(?:\s+[A-Z][a-z]{2,})*)\b/g);
    if (caps?.length) {
      const skip = new Set(["How", "What", "Tell", "Show", "Check", "The", "AQI", "Air", "Quality", "Pollution"]);
      const city = caps.find(w => !skip.has(w));
      if (city) return city;
    }
  }
  return null;
}

// ── Detect intent ─────────────────────────────────────────────────────────

type Intent = "air_now" | "forecast" | "indoor" | "risk" | "compare" | "smog" | "general";

function detectIntents(message: string): Intent[] {
  const lower = message.toLowerCase();
  const intents: Intent[] = [];
  if (lower.includes("forecast") || lower.includes("tomorrow") || lower.includes("next") || lower.includes("predict") || lower.includes("today")) intents.push("forecast");
  if (lower.includes("indoor") || lower.includes("home") || lower.includes("purifier") || lower.includes("window")) intents.push("indoor");
  if (lower.includes("risk") || lower.includes("child") || lower.includes("asthma") || lower.includes("family") || lower.includes("health")) intents.push("risk");
  if (lower.includes("compare") || lower.includes(" vs ") || lower.includes("versus")) intents.push("compare");
  if (lower.includes("smog") || lower.includes("inversion") || lower.includes("trap")) intents.push("smog");
  if (lower.includes("air") || lower.includes("aqi") || lower.includes("quality") || lower.includes("pollution") || lower.includes("right now") || lower.includes("safe")) intents.push("air_now");
  if (intents.length === 0) intents.push("general");
  return [...new Set(intents)];
}

// ── Generate smart response from real data ────────────────────────────────

function aqiCategory(aqi: number): string {
  if (aqi <= 50) return "Good";
  if (aqi <= 100) return "Moderate";
  if (aqi <= 150) return "Unhealthy for Sensitive Groups";
  if (aqi <= 200) return "Unhealthy";
  if (aqi <= 300) return "Very Unhealthy";
  return "Hazardous";
}

function generateResponse(city: string, intents: Intent[], tools: ToolCall[]): string {
  const parts: string[] = [];

  for (const tool of tools) {
    const out = tool.output as Record<string, unknown>;

    switch (tool.name) {
      case "getAirNow": {
        const aqi = out.aqi as number;
        const cat = out.category as string;
        const pm25 = out.pm25 as number;
        const cig = out.cigarettes as number;
        const whoX = (pm25 / 15).toFixed(1);
        parts.push(
          `The current air quality in **${city}** is **${cat}** with a US EPA AQI of **${aqi}**. ` +
          `PM2.5 is at ${pm25.toFixed(1)} µg/m³ (${whoX}× WHO guideline). ` +
          (cig > 0.5 ? `Breathing this air for 24 hours ≈ smoking **${cig.toFixed(1)} cigarettes**.` : "Air quality is within safe limits.")
        );
        break;
      }
      case "getForecast": {
        const bw = out.bestWindow as Record<string, unknown>;
        if (bw) {
          parts.push(
            `**Forecast**: The best time to go outside is around **${bw.startHour}:00 – ${(bw.endHour as number) + 1}:00** ` +
            `when PM2.5 drops to ~${(bw.avgPm25 as number).toFixed(0)} µg/m³.`
          );
        }
        break;
      }
      case "computeIndoor": {
        const indoor = out.indoorPm25 as number;
        const pct = out.reductionPercent as number;
        const recs = out.recommendations as string[];
        parts.push(
          `**Indoor air**: With windows closed, indoor PM2.5 ≈ ${indoor.toFixed(0)} µg/m³ (${pct.toFixed(0)}% lower than outside). ` +
          (recs?.length ? `💡 ${recs[0]}` : "")
        );
        break;
      }
      case "getHouseholdRisk": {
        const level = out.level as string;
        const rec = out.recommendation as string;
        const stay = out.shouldStayIndoor as boolean;
        parts.push(
          `**Health risk**: ${level}. ${rec} ` +
          (stay ? "It's best to stay indoors." : `Up to ${out.maxOutdoorMinutes} minutes outdoors is okay.`)
        );
        break;
      }
      case "detectSmogTrap": {
        const trapped = out.isTrapped as boolean;
        const desc = out.description as string;
        parts.push(`**Smog trap**: ${trapped ? "⚠️ Yes" : "✅ No"} — ${desc}`);
        break;
      }
    }
  }

  if (parts.length === 0) {
    return `I can help you with air quality! Try asking:\n- "AQI for Mumbai"\n- "Is it safe to go outside in Delhi?"\n- "Air quality forecast for Bangalore"\n- "Indoor air tips"\n- "Health risks for children"`;
  }

  return parts.join("\n\n");
}

// ── Main handler ──────────────────────────────────────────────────────────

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
  const intents = detectIntents(message);
  const cityQuery = extractCityQuery(message);

  // Geocode the city
  const geo = cityQuery ? await geocodeCity(cityQuery) : null;
  const cityName = geo?.name ?? cityQuery ?? "Delhi";
  const lat = geo?.lat ?? 28.6139;
  const lng = geo?.lng ?? 77.209;
  const countryCode = geo?.countryCode ?? "IN";

  const tools: ToolCall[] = [];

  // Fetch real data based on intents
  if (intents.includes("air_now") || intents.includes("general")) {
    const t0 = Date.now();
    const air = await fetchLiveAir(lat, lng);
    const pm25 = air?.pm25 ?? 50;
    const pm10 = air?.pm10 ?? 30;
    const standard = detectAqiStandard(countryCode);
    const aqi = computeAqi({ pm25, pm10 }, standard);
    const cig = cigaretteEquivalent(pm25);
    tools.push({
      name: "getAirNow",
      input: { city: cityName, lat, lng },
      output: { ...aqi, pm25, pm10, o3: air?.o3, no2: air?.no2, cigarettes: cig.cigarettes, city: cityName },
      durationMs: Date.now() - t0,
    });

    // smog trap if we have weather data
    if (air?.temperature != null) {
      const trap = detectSmogTrap({
        temperatureC: air.temperature,
        windSpeedMs: air.windSpeed ?? 2,
        humidityPercent: air.humidity ?? 60,
      });
      if ((trap as Record<string, unknown>).isTrapped) {
        tools.push({ name: "detectSmogTrap", input: {}, output: trap, durationMs: 1 });
      }
    }
  }

  if (intents.includes("forecast")) {
    const t0 = Date.now();
    const fc = await fetchLiveForecast(lat, lng, 24);
    if (fc) {
      const pm25Arr = fc.pm25.map((v: number | null) => v ?? 0);
      const best = findBestWindow(pm25Arr, 2);
      tools.push({
        name: "getForecast",
        input: { city: cityName, hours: 24 },
        output: { hourly: pm25Arr.slice(0, 24), bestWindow: best, times: fc.time.slice(0, 24) },
        durationMs: Date.now() - t0,
      });
    }
  }

  if (intents.includes("indoor")) {
    const t0 = Date.now();
    const air = await fetchLiveAir(lat, lng);
    const pm25 = air?.pm25 ?? 50;
    const indoor = computeIndoorPm25({ outdoorPm25: pm25, roomSizeSqm: 20, windowsOpen: false });
    tools.push({
      name: "computeIndoor",
      input: { outdoorPm25: pm25 },
      output: indoor,
      durationMs: Date.now() - t0,
    });
  }

  if (intents.includes("risk")) {
    const t0 = Date.now();
    const air = await fetchLiveAir(lat, lng);
    const pm25 = air?.pm25 ?? 50;
    const standard = detectAqiStandard(countryCode);
    const aqi = computeAqi({ pm25, pm10: air?.pm10 ?? 30 }, standard);
    const risk = assessRisk(aqi.aqi as number, ["CHILD", "ELDERLY"]);
    tools.push({
      name: "getHouseholdRisk",
      input: { aqi: aqi.aqi, conditions: ["CHILD", "ELDERLY"] },
      output: risk,
      durationMs: Date.now() - t0,
    });
  }

  const answer = generateResponse(cityName, intents, tools);

  return NextResponse.json({
    answer,
    tools: tools.map(t => ({ name: t.name, input: t.input, output: t.output, durationMs: t.durationMs })),
    city: cityName,
    coordinates: { lat, lng },
  });
}
