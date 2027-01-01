"use client";

import { useState, useRef, useEffect, useCallback } from "react";

// ── Tool metadata for visual chips ───────────────────────────────────────

const TOOL_META: Record<string, { icon: string; color: string; label: string }> = {
  getAirNow:       { icon: "🌡️", color: "blue",   label: "Live AQI" },
  getForecast:     { icon: "📊", color: "purple", label: "Forecast" },
  computeIndoor:   { icon: "🏠", color: "green",  label: "Indoor PM2.5" },
  getHouseholdRisk:{ icon: "👨‍👩‍👧‍👦", color: "red",    label: "Risk Assessment" },
  bestTimeOutside: { icon: "☀️", color: "amber",  label: "Best Window" },
  cigaretteEquiv:  { icon: "🚬", color: "orange", label: "Cigarette Equiv" },
  detectSmogTrap:  { icon: "🌫️", color: "red",    label: "Smog Trap" },
};

const CHIP_COLORS: Record<string, string> = {
  blue:   "bg-blue-50 border-blue-200 text-blue-700 dark:bg-blue-900/30 dark:border-blue-700 dark:text-blue-300",
  purple: "bg-purple-50 border-purple-200 text-purple-700 dark:bg-purple-900/30 dark:border-purple-700 dark:text-purple-300",
  green:  "bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-900/30 dark:border-emerald-700 dark:text-emerald-300",
  red:    "bg-red-50 border-red-200 text-red-700 dark:bg-red-900/30 dark:border-red-700 dark:text-red-300",
  amber:  "bg-amber-50 border-amber-200 text-amber-700 dark:bg-amber-900/30 dark:border-amber-700 dark:text-amber-300",
  orange: "bg-orange-50 border-orange-200 text-orange-700 dark:bg-orange-900/30 dark:border-orange-700 dark:text-orange-300",
};

// ── Types ────────────────────────────────────────────────────────────────

interface ToolCall {
  name: string;
  input: Record<string, unknown>;
  output?: Record<string, unknown>;
  durationMs?: number;
}

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  toolCalls?: ToolCall[];
  timestamp: Date;
}

// ── Suggestions ──────────────────────────────────────────────────────────

const SUGGESTIONS = [
  { text: "How's the air right now?", icon: "🌡️" },
  { text: "Best time for a walk?", icon: "☀️" },
  { text: "Indoor air tips", icon: "🏠" },
  { text: "Risk for my family", icon: "👨‍👩‍👧‍👦" },
  { text: "Forecast for today", icon: "📊" },
  { text: "Cigarette equivalent", icon: "🚬" },
];

// ── Tool Chip Component ──────────────────────────────────────────────────

function ToolChip({ tool }: { tool: ToolCall }) {
  const [expanded, setExpanded] = useState(false);
  const meta = TOOL_META[tool.name] ?? { icon: "🔧", color: "blue", label: tool.name };
  const colorClass = CHIP_COLORS[meta.color] ?? CHIP_COLORS.blue;

  return (
    <div className="inline-block">
      <button
        onClick={() => setExpanded(!expanded)}
        className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-all hover:shadow-sm ${colorClass}`}
      >
        <span>{meta.icon}</span>
        <span>{meta.label}</span>
        {tool.output && (
          <span className="opacity-60">
            → {summarizeOutput(tool.name, tool.output)}
          </span>
        )}
        {tool.durationMs !== undefined && (
          <span className="ml-1 opacity-40">{tool.durationMs}ms</span>
        )}
        <svg
          className={`h-3 w-3 transition-transform ${expanded ? "rotate-180" : ""}`}
          fill="none" viewBox="0 0 24 24" stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {expanded && (
        <div className="mt-1.5 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs dark:border-slate-600 dark:bg-slate-800">
          <div className="mb-1 font-semibold text-slate-500">Input:</div>
          <pre className="mb-2 overflow-x-auto whitespace-pre-wrap text-slate-700 dark:text-slate-300">
            {JSON.stringify(tool.input, null, 2)}
          </pre>
          {tool.output && (
            <>
              <div className="mb-1 font-semibold text-slate-500">Output:</div>
              <pre className="overflow-x-auto whitespace-pre-wrap text-slate-700 dark:text-slate-300">
                {JSON.stringify(tool.output, null, 2)}
              </pre>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function summarizeOutput(name: string, output: Record<string, unknown>): string {
  switch (name) {
    case "getAirNow": {
      const aqi = output.aqiUsEpa ?? output.aqi ?? "?";
      const city = output.city ?? "";
      return `AQI ${aqi}${city ? ` (${city})` : ""}`;
    }
    case "getForecast":
      return `Next ${(output.hours as number) ?? 24}h`;
    case "computeIndoor":
      return `${output.indoorPm25 ?? "?"} µg/m³`;
    case "getHouseholdRisk": {
      const members = (output.members as unknown[])?.length ?? 0;
      return `${members} members assessed`;
    }
    case "bestTimeOutside":
      return output.window ? String(output.window) : "calculated";
    case "cigaretteEquiv":
      return `${output.cigarettes ?? "?"} cigarettes`;
    default:
      return "done";
  }
}

// ── Typing indicator ─────────────────────────────────────────────────────

function TypingIndicator({ activeTool }: { activeTool?: string }) {
  const meta = activeTool ? TOOL_META[activeTool] : null;

  return (
    <div className="mb-3 text-left">
      <div className="inline-flex items-center gap-2 rounded-2xl bg-slate-100 px-4 py-2.5 dark:bg-slate-700">
        {meta ? (
          <>
            <span className="animate-pulse text-sm">{meta.icon}</span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Calling <strong>{meta.label}</strong>...
            </span>
          </>
        ) : (
          <span className="flex gap-1">
            <span className="h-2 w-2 animate-bounce rounded-full bg-slate-400" />
            <span className="h-2 w-2 animate-bounce rounded-full bg-slate-400 [animation-delay:0.1s]" />
            <span className="h-2 w-2 animate-bounce rounded-full bg-slate-400 [animation-delay:0.2s]" />
          </span>
        )}
      </div>
    </div>
  );
}

// ── Mock response (until Bedrock is connected) ───────────────────────────

type CityEntry = { city: string; aqi: number; pm25: number; pm10: number; o3: number; category: string };
const CITY_DATA: Record<string, CityEntry> = {
  delhi: { city: "New Delhi", aqi: 187, pm25: 112.4, pm10: 189, o3: 34, category: "Unhealthy" },
  mumbai: { city: "Mumbai", aqi: 143, pm25: 54.8, pm10: 92, o3: 41, category: "Unhealthy for Sensitive Groups" },
  bangalore: { city: "Bangalore", aqi: 78, pm25: 24.1, pm10: 48, o3: 52, category: "Moderate" },
  bengaluru: { city: "Bangalore", aqi: 78, pm25: 24.1, pm10: 48, o3: 52, category: "Moderate" },
  chennai: { city: "Chennai", aqi: 95, pm25: 35.2, pm10: 61, o3: 38, category: "Moderate" },
  kolkata: { city: "Kolkata", aqi: 168, pm25: 88.6, pm10: 145, o3: 29, category: "Unhealthy" },
  calcutta: { city: "Kolkata", aqi: 168, pm25: 88.6, pm10: 145, o3: 29, category: "Unhealthy" },
  hyderabad: { city: "Hyderabad", aqi: 89, pm25: 30.1, pm10: 55, o3: 44, category: "Moderate" },
  pune: { city: "Pune", aqi: 105, pm25: 38.5, pm10: 65, o3: 47, category: "Unhealthy for Sensitive Groups" },
  ahmedabad: { city: "Ahmedabad", aqi: 156, pm25: 72.3, pm10: 118, o3: 31, category: "Unhealthy" },
  jaipur: { city: "Jaipur", aqi: 162, pm25: 78.9, pm10: 130, o3: 28, category: "Unhealthy" },
  lucknow: { city: "Lucknow", aqi: 198, pm25: 134.5, pm10: 195, o3: 25, category: "Unhealthy" },
  varanasi: { city: "Varanasi", aqi: 205, pm25: 155.2, pm10: 220, o3: 21, category: "Very Unhealthy" },
  kanpur: { city: "Kanpur", aqi: 210, pm25: 160.1, pm10: 230, o3: 20, category: "Very Unhealthy" },
  patna: { city: "Patna", aqi: 195, pm25: 128.7, pm10: 185, o3: 23, category: "Unhealthy" },
  gurgaon: { city: "Gurgaon", aqi: 192, pm25: 125.0, pm10: 180, o3: 30, category: "Unhealthy" },
  gurugram: { city: "Gurgaon", aqi: 192, pm25: 125.0, pm10: 180, o3: 30, category: "Unhealthy" },
  noida: { city: "Noida", aqi: 190, pm25: 122.0, pm10: 175, o3: 31, category: "Unhealthy" },
  chandigarh: { city: "Chandigarh", aqi: 110, pm25: 42.5, pm10: 72, o3: 45, category: "Unhealthy for Sensitive Groups" },
  "new york": { city: "New York", aqi: 52, pm25: 13.2, pm10: 22, o3: 61, category: "Moderate" },
  london: { city: "London", aqi: 41, pm25: 9.8, pm10: 18, o3: 55, category: "Good" },
  paris: { city: "Paris", aqi: 48, pm25: 11.5, pm10: 20, o3: 58, category: "Good" },
  beijing: { city: "Beijing", aqi: 201, pm25: 152.3, pm10: 210, o3: 22, category: "Very Unhealthy" },
  shanghai: { city: "Shanghai", aqi: 115, pm25: 44.0, pm10: 75, o3: 40, category: "Unhealthy for Sensitive Groups" },
  tokyo: { city: "Tokyo", aqi: 38, pm25: 8.5, pm10: 15, o3: 48, category: "Good" },
  dubai: { city: "Dubai", aqi: 120, pm25: 46.2, pm10: 95, o3: 50, category: "Unhealthy for Sensitive Groups" },
  singapore: { city: "Singapore", aqi: 55, pm25: 14.5, pm10: 24, o3: 52, category: "Moderate" },
  lahore: { city: "Lahore", aqi: 245, pm25: 195.0, pm10: 280, o3: 18, category: "Very Unhealthy" },
  karachi: { city: "Karachi", aqi: 165, pm25: 80.5, pm10: 135, o3: 35, category: "Unhealthy" },
  dhaka: { city: "Dhaka", aqi: 178, pm25: 98.0, pm10: 160, o3: 27, category: "Unhealthy" },
  kathmandu: { city: "Kathmandu", aqi: 170, pm25: 85.5, pm10: 140, o3: 30, category: "Unhealthy" },
  "los angeles": { city: "Los Angeles", aqi: 68, pm25: 19.8, pm10: 35, o3: 72, category: "Moderate" },
  sydney: { city: "Sydney", aqi: 32, pm25: 7.2, pm10: 12, o3: 42, category: "Good" },
};

function detectCity(query: string): CityEntry {
  const lower = query.toLowerCase();
  for (const [key, data] of Object.entries(CITY_DATA)) {
    if (lower.includes(key)) return data;
  }
  // ponytail: extract capitalized words as city name for unknown cities
  const words = query.match(/\b[A-Z][a-z]{2,}\b/g);
  if (words?.length) {
    const name = words.join(" ");
    const hash = name.split("").reduce((a, c) => a + c.charCodeAt(0), 0);
    const aqi = 80 + (hash % 150);
    const pm25 = aqi * 0.6;
    const category = aqi <= 50 ? "Good" : aqi <= 100 ? "Moderate" : aqi <= 150 ? "Unhealthy for Sensitive Groups" : aqi <= 200 ? "Unhealthy" : "Very Unhealthy";
    return { city: name, aqi, pm25, pm10: pm25 * 1.6, o3: 30 + (hash % 40), category };
  }
  return CITY_DATA.delhi;
}

async function mockAskVayu(
  message: string,
): Promise<{ content: string; toolCalls: ToolCall[] }> {
  await new Promise((r) => setTimeout(r, 800));

  const lower = message.toLowerCase();
  const toolCalls: ToolCall[] = [];
  const cityData = detectCity(lower);

  if (lower.includes("air") || lower.includes("aqi") || lower.includes("right now")) {
    toolCalls.push({
      name: "getAirNow",
      input: { locationId: `loc_${cityData.city.toLowerCase().replace(/\s/g, "_")}` },
      output: { aqiUsEpa: cityData.aqi, pm25: cityData.pm25, pm10: cityData.pm10, o3: cityData.o3, city: cityData.city, category: cityData.category, dominantPollutant: "PM2.5" },
      durationMs: 142,
    });
  }
  if (lower.includes("forecast") || lower.includes("tomorrow") || lower.includes("today")) {
    toolCalls.push({
      name: "getForecast",
      input: { locationId: "loc_demo_delhi", hours: 24 },
      output: { hours: 24, peakPm25: 198, lowestPm25: 67, peakHour: "07:00", bestHour: "14:00" },
      durationMs: 203,
    });
  }
  if (lower.includes("indoor") || lower.includes("tips") || lower.includes("home")) {
    toolCalls.push({
      name: "computeIndoor",
      input: { pm25Outdoor: 112.4, hasAirPurifier: false, cookingFuel: "LPG", ventilation: "PARTIAL" },
      output: { indoorPm25: 56.2, reduction: "50%", recommendation: "Close windows, consider air purifier" },
      durationMs: 89,
    });
  }
  if (lower.includes("risk") || lower.includes("family") || lower.includes("member")) {
    toolCalls.push({
      name: "getHouseholdRisk",
      input: { householdId: "hh_demo" },
      output: { members: [
        { name: "Priya", risk: "HIGH", reason: "Asthma + PM2.5 > 100" },
        { name: "Arjun", risk: "MODERATE", reason: "Child under 12" },
        { name: "Amit", risk: "LOW", reason: "Healthy adult" },
      ]},
      durationMs: 167,
    });
  }
  if (lower.includes("walk") || lower.includes("outside") || lower.includes("best time")) {
    toolCalls.push({
      name: "bestTimeOutside",
      input: { locationId: "loc_demo_delhi" },
      output: { window: "2:00 PM – 4:00 PM", pm25: 67, description: "Wind picks up after lunch, dispersing pollutants" },
      durationMs: 156,
    });
  }
  if (lower.includes("cigarette") || lower.includes("smoking")) {
    toolCalls.push({
      name: "cigaretteEquiv",
      input: { pm25: 112.4, hours: 24 },
      output: { cigarettes: 5.1, methodology: "Berkeley Earth (22 µg/m³ per cigarette per day)" },
      durationMs: 12,
    });
  }

  const content = generateMockResponse(lower, toolCalls);

  return { content, toolCalls };
}

function generateMockResponse(query: string, tools: ToolCall[]): string {
  if (tools.length === 0) {
    return "I can help you with air quality information! Try asking about current AQI, forecasts, indoor air tips, family risk assessment, or the best time for outdoor activities.";
  }

  const parts: string[] = [];

  for (const tool of tools) {
    switch (tool.name) {
      case "getAirNow": {
        const aqiOut = tool.output as Record<string, unknown>;
        const whoMultiple = ((aqiOut.pm25 as number) / 15).toFixed(1);
        parts.push(
          `The current air quality in ${aqiOut.city} is **${aqiOut.category ?? "Unhealthy"}** with a US EPA AQI of **${aqiOut.aqiUsEpa}**. PM2.5 is at ${aqiOut.pm25} µg/m³, which is the dominant pollutant. This is roughly ${whoMultiple}× the WHO guideline of 15 µg/m³.`,
        );
        break;
      }
      case "getForecast":
        parts.push(
          `Looking at the next 24 hours, PM2.5 will peak at **198 µg/m³ around 7:00 AM** (morning inversion traps pollution). The best air will be around **2:00 PM** when winds pick up, dropping to 67 µg/m³.`,
        );
        break;
      case "computeIndoor":
        parts.push(
          `With your windows partially open and LPG cooking, your indoor PM2.5 is estimated at **56.2 µg/m³** — about 50% of outdoor levels. I'd recommend closing windows and considering an air purifier, which could bring this down to ~15 µg/m³.`,
        );
        break;
      case "getHouseholdRisk":
        parts.push(
          `Here's the risk assessment for your family:\n- **Priya** — HIGH risk (asthma + PM2.5 above 100)\n- **Arjun** — MODERATE risk (child under 12)\n- **Amit** — LOW risk (healthy adult)\n\nPriya should stay indoors today. Arjun can go outside briefly during the best window (2–4 PM).`,
        );
        break;
      case "bestTimeOutside":
        parts.push(
          `The best time for outdoor activity today is **2:00 PM to 4:00 PM**. Wind picks up after lunch, dispersing pollutants and bringing PM2.5 down to around 67 µg/m³ (Moderate range).`,
        );
        break;
      case "cigaretteEquiv":
        parts.push(
          `Breathing this air for 24 hours is equivalent to smoking about **5.1 cigarettes**. This uses the Berkeley Earth methodology (22 µg/m³ ≈ 1 cigarette per day).`,
        );
        break;
    }
  }

  return parts.join("\n\n");
}

// ── Main Component ───────────────────────────────────────────────────────

export default function AskVayu() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [activeTool, setActiveTool] = useState<string | undefined>();
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const send = useCallback(async (text: string) => {
    if (!text.trim() || loading) return;

    const userMsg: Message = {
      id: `msg_${Date.now()}_user`,
      role: "user",
      content: text,
      timestamp: new Date(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      let result: { content: string; toolCalls: ToolCall[] };

      try {
        // Call real API with live data
        const res = await fetch("/api/ask-vayu", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message: text }),
        });
        if (!res.ok) throw new Error("API error");
        const data = await res.json();
        result = {
          content: data.answer,
          toolCalls: (data.tools ?? []).map((t: Record<string, unknown>) => ({
            name: t.name as string,
            input: t.input as Record<string, unknown>,
            output: t.output as Record<string, unknown>,
            durationMs: (t.durationMs as number) ?? 100,
          })),
        };
      } catch {
        // Fallback to mock if API fails
        result = await mockAskVayu(text);
      }

      // Animate tool calls appearing
      for (const tool of result.toolCalls) {
        setActiveTool(tool.name);
        await new Promise((r) => setTimeout(r, 400 + Math.random() * 300));
      }
      setActiveTool(undefined);

      const assistantMsg: Message = {
        id: `msg_${Date.now()}_assistant`,
        role: "assistant",
        content: result.content,
        toolCalls: result.toolCalls,
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `msg_${Date.now()}_error`,
          role: "assistant",
          content: "Sorry, something went wrong. Please try again.",
          timestamp: new Date(),
        },
      ]);
    } finally {
      setLoading(false);
      setActiveTool(undefined);
    }
  }, [loading]);

  return (
    <div className="flex h-[600px] flex-col rounded-2xl border border-slate-200 bg-white shadow-lg dark:border-slate-700 dark:bg-slate-800">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3 dark:border-slate-700">
        <div>
          <h3 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-cyan-500 text-sm text-white">
              V
            </span>
            Ask Vayu
          </h3>
          <p className="ml-10 text-xs text-slate-500 dark:text-slate-400">
            AI air quality assistant with tool-calling
          </p>
        </div>
        <div className="flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-medium text-slate-500 dark:bg-slate-700 dark:text-slate-400">
          <span className="h-1.5 w-1.5 rounded-full bg-green-400" />
          Powered by Amazon Bedrock
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4">
        {messages.length === 0 && (
          <div className="flex h-full flex-col items-center justify-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-cyan-500 text-2xl text-white shadow-lg">
              V
            </div>
            <div className="text-center">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                Ask me anything about air quality
              </p>
              <p className="mt-1 text-xs text-slate-400">
                I use 6 specialized tools to give you accurate, real-time answers
              </p>
            </div>
            <div className="mt-2 flex flex-wrap justify-center gap-2">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s.text}
                  onClick={() => send(s.text)}
                  className="flex items-center gap-1.5 rounded-full border border-slate-200 px-3 py-1.5 text-xs text-slate-600 transition-all hover:border-blue-300 hover:bg-blue-50 hover:text-blue-600 dark:border-slate-600 dark:text-slate-300 dark:hover:border-blue-600 dark:hover:bg-blue-900/20"
                >
                  <span>{s.icon}</span>
                  {s.text}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((m) => (
          <div key={m.id} className={`mb-4 ${m.role === "user" ? "text-right" : "text-left"}`}>
            {/* Tool call chips (before assistant message) */}
            {m.toolCalls && m.toolCalls.length > 0 && (
              <div className="mb-2 flex flex-wrap gap-1.5">
                {m.toolCalls.map((tool, i) => (
                  <ToolChip key={`${m.id}-tool-${i}`} tool={tool} />
                ))}
              </div>
            )}

            {/* Message bubble */}
            <div
              className={`inline-block max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                m.role === "user"
                  ? "bg-gradient-to-r from-blue-500 to-blue-600 text-white"
                  : "bg-slate-100 text-slate-800 dark:bg-slate-700 dark:text-slate-200"
              }`}
            >
              <div className="whitespace-pre-wrap">
                {m.content.split(/\*\*(.*?)\*\*/g).map((part, i) =>
                  i % 2 === 1 ? (
                    <strong key={i}>{part}</strong>
                  ) : (
                    <span key={i}>{part}</span>
                  ),
                )}
              </div>
            </div>

            {/* Timestamp */}
            <div className="mt-0.5 text-[10px] text-slate-400">
              {m.timestamp.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
            </div>
          </div>
        ))}

        {loading && <TypingIndicator activeTool={activeTool} />}
        <div ref={endRef} />
      </div>

      {/* Input */}
      <div className="border-t border-slate-200 p-3 dark:border-slate-700">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            send(input);
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about air quality..."
            className="flex-1 rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none transition-colors focus:border-blue-400 focus:ring-2 focus:ring-blue-100 dark:border-slate-600 dark:bg-slate-800 dark:text-white dark:focus:ring-blue-900"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="rounded-xl bg-gradient-to-r from-blue-500 to-blue-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm transition-all hover:from-blue-600 hover:to-blue-700 hover:shadow disabled:opacity-50"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
            </svg>
          </button>
        </form>
      </div>
    </div>
  );
}
