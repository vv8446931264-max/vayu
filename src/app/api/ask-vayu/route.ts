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

type Intent = "air_now" | "forecast" | "indoor" | "risk" | "compare" | "smog" | "general" | "explain" | "tips" | "cigarette";

function detectIntents(message: string): Intent[] {
  const lower = message.toLowerCase();
  const intents: Intent[] = [];
  if (lower.includes("forecast") || lower.includes("tomorrow") || lower.includes("next") || lower.includes("predict") || lower.includes("today")) intents.push("forecast");
  if (lower.includes("indoor") || lower.includes("home") || lower.includes("purifier") || lower.includes("window")) intents.push("indoor");
  if (lower.includes("risk") || lower.includes("child") || lower.includes("asthma") || lower.includes("family") || lower.includes("health") || lower.includes("pregnant") || lower.includes("elderly") || lower.includes("baby")) intents.push("risk");
  if (lower.includes("compare") || lower.includes(" vs ") || lower.includes("versus")) intents.push("compare");
  if (lower.includes("smog") || lower.includes("inversion") || lower.includes("trap")) intents.push("smog");
  if (lower.includes("cigarette") || lower.includes("smoking") || lower.includes("smoke equiv")) intents.push("cigarette");
  if (lower.includes("what is") || lower.includes("what's") || lower.includes("explain") || lower.includes("how does") || lower.includes("tell me about") || lower.includes("meaning")) intents.push("explain");
  if (lower.includes("tip") || lower.includes("advice") || lower.includes("protect") || lower.includes("how to") || lower.includes("what can i") || lower.includes("what should")) intents.push("tips");
  if (lower.includes("air") || lower.includes("aqi") || lower.includes("quality") || lower.includes("pollution") || lower.includes("right now") || lower.includes("safe")) intents.push("air_now");
  if (intents.length === 0) intents.push("air_now", "general");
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

// ponytail: knowledge base for explain/tips intents — no LLM needed
const KNOWLEDGE: Record<string, string> = {
  aqi: "**AQI (Air Quality Index)** is a standardized scale from 0–500 that tells you how clean or polluted the air is. 0–50 is Good (green), 51–100 Moderate (yellow), 101–150 Unhealthy for Sensitive Groups, 151–200 Unhealthy, 201–300 Very Unhealthy, and 301+ is Hazardous. Different countries use different standards — India uses NAQI while the US uses EPA AQI. Vayu auto-detects the right standard for each city.",
  pm25: "**PM2.5** are tiny particles less than 2.5 microns (30× thinner than a human hair) that penetrate deep into your lungs and bloodstream. They come from vehicle exhaust, construction, cooking fires, and industrial emissions. WHO recommends annual average PM2.5 below 5 µg/m³, but many cities in South Asia regularly exceed 100 µg/m³.",
  cigarette: "The **cigarette equivalence** is based on research by Berkeley Earth: every 22 µg/m³ of PM2.5 breathed for 24 hours equals roughly one cigarette. In cities like Delhi (PM2.5 often 200+), residents effectively \"smoke\" 8–10 cigarettes daily just by breathing.",
  indoor: "**Indoor air** is typically 30–70% less polluted than outdoor air with windows closed. An air purifier with HEPA filter can reduce PM2.5 by 50–80%. Avoid burning incense, candles, or using gas stoves without ventilation. Keep windows closed when AQI > 100. Indoor plants help a little, but purifiers are far more effective.",
  protect: "**How to protect yourself**: (1) Check AQI before going out — avoid exercise outdoors when AQI > 100. (2) Wear an N95 mask when AQI > 150. (3) Use a HEPA air purifier indoors. (4) Keep windows closed during high pollution hours (typically early morning and evening). (5) Children, elderly, and those with asthma/heart conditions should stay indoors when AQI > 100.",
  children: "**Children are extra vulnerable** to air pollution — they breathe faster, spend more time outdoors, and their lungs are still developing. Studies show long-term PM2.5 exposure can reduce lung development by up to 10% in children. Keep kids indoors when AQI > 100, and ensure schools have air filtration.",
  smog: "A **smog trap** (temperature inversion) happens when a layer of warm air sits above cool air near the ground, trapping pollutants close to the surface. Common in winter mornings in cities surrounded by mountains or near rivers. Delhi, Beijing, and Lahore are notorious for smog traps. Vayu detects these using temperature, wind speed, and humidity data.",
};

function pickKnowledge(message: string): string | null {
  const lower = message.toLowerCase();
  if (lower.includes("cigarette") || lower.includes("smoking")) return KNOWLEDGE.cigarette;
  if (lower.includes("pm2.5") || lower.includes("pm 2.5") || lower.includes("particulate")) return KNOWLEDGE.pm25;
  if (lower.includes("indoor") || lower.includes("purifier") || lower.includes("home air")) return KNOWLEDGE.indoor;
  if (lower.includes("child") || lower.includes("kid") || lower.includes("baby") || lower.includes("school")) return KNOWLEDGE.children;
  if (lower.includes("smog") || lower.includes("inversion") || lower.includes("trap")) return KNOWLEDGE.smog;
  if (lower.includes("protect") || lower.includes("safe") || lower.includes("how to") || lower.includes("tip") || lower.includes("advice") || lower.includes("what should")) return KNOWLEDGE.protect;
  if (lower.includes("aqi") || lower.includes("air quality index") || lower.includes("what is")) return KNOWLEDGE.aqi;
  return null;
}

function generateResponse(city: string, intents: Intent[], tools: ToolCall[], message: string): string {
  const parts: string[] = [];

  // Handle educational/explanation intents first
  if (intents.includes("explain") || intents.includes("tips")) {
    const kb = pickKnowledge(message);
    if (kb) parts.push(kb);
  }

  for (const tool of tools) {
    const out = tool.output as Record<string, unknown>;

    switch (tool.name) {
      case "getAirNow": {
        const aqi = out.aqi as number;
        const cat = out.category as string;
        const pm25 = out.pm25 as number;
        const cig = out.cigarettes as number;
        const whoX = (pm25 / 15).toFixed(1);

        // Conversational intro varies by severity
        let intro: string;
        if (aqi <= 50) intro = `Great news! The air in **${city}** is **${cat}** right now.`;
        else if (aqi <= 100) intro = `The air in **${city}** is **${cat}** — acceptable, but sensitive individuals should be cautious.`;
        else if (aqi <= 150) intro = `Heads up — the air in **${city}** is **${cat}**. Sensitive groups (children, elderly, asthma) should limit outdoor time.`;
        else if (aqi <= 200) intro = `The air in **${city}** is **${cat}** — everyone may start experiencing health effects.`;
        else if (aqi <= 300) intro = `⚠️ The air in **${city}** is **Very Unhealthy**. Avoid prolonged outdoor activities.`;
        else intro = `🚨 **HAZARDOUS** air quality in **${city}**! Stay indoors, use air purifiers, and wear N95 masks if you must go out.`;

        parts.push(
          `${intro} US EPA AQI: **${aqi}** | PM2.5: ${pm25.toFixed(1)} µg/m³ (${whoX}× WHO guideline).` +
          (cig > 0.5 ? ` Breathing this for 24h ≈ **${cig.toFixed(1)} cigarettes**.` : "")
        );
        break;
      }
      case "getForecast": {
        const bw = out.bestWindow as Record<string, unknown>;
        if (bw) {
          const startH = bw.startHour as number;
          const endH = (bw.endHour as number) + 1;
          const avgPm = (bw.avgPm25 as number).toFixed(0);
          const period = startH < 12 ? "morning" : startH < 17 ? "afternoon" : "evening";
          parts.push(
            `**Best time outside**: **${startH}:00 – ${endH}:00** (${period}) when PM2.5 drops to ~${avgPm} µg/m³. ` +
            `Plan walks, exercise, or outdoor play during this window.`
          );
        }
        break;
      }
      case "computeIndoor": {
        const indoor = out.indoorPm25 as number;
        const pct = out.reductionPercent as number;
        const recs = out.recommendations as string[];
        parts.push(
          `**Indoor air**: With windows closed, indoor PM2.5 ≈ **${indoor.toFixed(0)} µg/m³** (${pct.toFixed(0)}% lower than outside). ` +
          (recs?.length ? recs.slice(0, 2).map(r => `💡 ${r}`).join(" ") : "Keep windows closed and consider a HEPA purifier.")
        );
        break;
      }
      case "getHouseholdRisk": {
        const level = out.level as string;
        const rec = out.recommendation as string;
        const stay = out.shouldStayIndoor as boolean;
        parts.push(
          `**Health risk**: **${level}**. ${rec} ` +
          (stay ? "Keep vulnerable family members indoors with air purification." : `Up to ${out.maxOutdoorMinutes} minutes outdoors is okay for healthy adults.`)
        );
        break;
      }
      case "detectSmogTrap": {
        const trapped = out.isTrapped as boolean;
        const desc = out.description as string;
        parts.push(`**Smog trap**: ${trapped ? "⚠️ Temperature inversion detected" : "✅ No inversion"} — ${desc}`);
        break;
      }
    }
  }

  if (parts.length === 0) {
    return `I'm **Vayu**, your air quality guardian! I can tell you:\n\n🌡️ **Live AQI** for any city on Earth\n📊 **Forecasts** and best time to go outside\n🏠 **Indoor air quality** tips\n👨‍👩‍👧‍👦 **Family risk assessment**\n🚬 **Cigarette equivalence** of your air\n🌫️ **Smog trap** detection\n\nTry: *"AQI for Mumbai"*, *"Is it safe outside in Delhi?"*, or *"What is PM2.5?"*`;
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
      if ((trap as unknown as Record<string, unknown>).isTrapped) {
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

  const answer = generateResponse(cityName, intents, tools, message);

  return NextResponse.json({
    answer,
    tools: tools.map(t => ({ name: t.name, input: t.input, output: t.output, durationMs: t.durationMs })),
    city: cityName,
    coordinates: { lat, lng },
  });
}
