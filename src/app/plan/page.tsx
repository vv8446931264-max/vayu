"use client";

import { useState, useEffect, useCallback } from "react";
import { fetchCurrentAir, fetchForecast } from "@/lib/air-data";

interface PlanData {
  aqi: { aqi: number; category: string; dominantPollutant: string; standard: string };
  indoor: { indoorPm25: number; reductionPercent: number; recommendations: string[] };
  risk: { level: string; recommendation: string; shouldStayIndoor: boolean; maxOutdoorMinutes: number };
  outdoorSchedule: { bestWindow: string; worstWindow: string | null; bestPm25: number | null; worstPm25: number | null };
  indoorTips: string[];
  recommendations: string[];
  weather: { temperature: number; humidity: number; windSpeed: number };
  generatedAt: string;
}

function riskColor(level: string): string {
  if (level === "LOW") return "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300";
  if (level === "MODERATE") return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300";
  if (level === "HIGH") return "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300";
  return "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300";
}

function hourColor(pm25: number): string {
  if (pm25 < 35) return "bg-green-400 dark:bg-green-600";
  if (pm25 < 75) return "bg-yellow-400 dark:bg-yellow-500";
  if (pm25 < 150) return "bg-orange-400 dark:bg-orange-500";
  return "bg-red-500 dark:bg-red-600";
}

export default function PlanPage() {
  const [plan, setPlan] = useState<PlanData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [checkedTips, setCheckedTips] = useState<Set<number>>(new Set());
  const [hourlyPm25, setHourlyPm25] = useState<number[]>([]);

  const generatePlan = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const lat = 28.6139;
      const lng = 77.209;
      const [current, forecast] = await Promise.all([
        fetchCurrentAir(lat, lng),
        fetchForecast(lat, lng, 24),
      ]);

      const hours = forecast.pm25.map((v) => v ?? 0);
      setHourlyPm25(hours);

      const res = await fetch("/api/generate-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pm25: current.pm25 ?? 0,
          pm10: current.pm10 ?? 0,
          temperature: current.temperature ?? 15,
          humidity: current.humidity ?? 60,
          windSpeed: current.windSpeed ?? 2,
          countryCode: "IN",
          memberConditions: ["CHILD", "ASTHMA"],
          hasPurifier: false,
          cookingFuel: "lpg",
          roomSizeSqm: 20,
          hourlyPm25: hours,
        }),
      });

      if (!res.ok) throw new Error("Failed to generate plan");
      const data = await res.json();
      setPlan(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate plan");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    generatePlan();
  }, [generatePlan]);

  const toggleTip = (idx: number) => {
    setCheckedTips((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  };

  if (loading && !plan) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="text-center">
          <div className="mx-auto mb-3 h-8 w-8 animate-spin rounded-full border-4 border-blue-500 border-t-transparent" />
          <p className="text-sm text-slate-500">Generating your protection plan...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-8">
        <div className="rounded-xl bg-red-50 p-4 text-red-700 dark:bg-red-900/30 dark:text-red-300">{error}</div>
      </div>
    );
  }

  if (!plan) return null;

  return (
    <div className="mx-auto max-w-3xl px-4 py-6">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">Today&apos;s Protection Plan</h1>
          <p className="text-xs text-slate-500">
            Generated {new Date(plan.generatedAt).toLocaleTimeString()} for Delhi
          </p>
        </div>
        <button
          onClick={generatePlan}
          disabled={loading}
          className="rounded-lg bg-blue-500 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-600 disabled:opacity-50"
        >
          {loading ? "Regenerating..." : "Regenerate"}
        </button>
      </div>

      {/* AQI + Risk Summary */}
      <div className="mb-4 grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl bg-white p-4 shadow-sm dark:bg-slate-800">
          <p className="text-xs text-slate-500">Current AQI</p>
          <p className="text-3xl font-bold text-slate-900 dark:text-white">{plan.aqi.aqi}</p>
          <p className="text-sm text-slate-600 dark:text-slate-400">{plan.aqi.category}</p>
        </div>
        <div className="rounded-xl bg-white p-4 shadow-sm dark:bg-slate-800">
          <p className="text-xs text-slate-500">Risk Level</p>
          <span className={`mt-1 inline-block rounded-full px-3 py-1 text-sm font-semibold ${riskColor(plan.risk.level)}`}>
            {plan.risk.level}
          </span>
          <p className="mt-1 text-xs text-slate-500">{plan.risk.shouldStayIndoor ? "Stay indoors" : `Max ${plan.risk.maxOutdoorMinutes}min outdoors`}</p>
        </div>
        <div className="rounded-xl bg-white p-4 shadow-sm dark:bg-slate-800">
          <p className="text-xs text-slate-500">Indoor PM2.5</p>
          <p className="text-3xl font-bold text-slate-900 dark:text-white">{plan.indoor.indoorPm25.toFixed(0)}</p>
          <p className="text-sm text-green-600 dark:text-green-400">{plan.indoor.reductionPercent.toFixed(0)}% reduction</p>
        </div>
      </div>

      {/* Best Outdoor Window */}
      <div className="mb-4 rounded-xl bg-gradient-to-r from-green-50 to-blue-50 p-5 dark:from-green-900/20 dark:to-blue-900/20">
        <h2 className="mb-1 text-sm font-bold text-slate-700 dark:text-slate-300">Best Time to Go Outside</h2>
        <p className="text-2xl font-bold text-green-700 dark:text-green-400">{plan.outdoorSchedule.bestWindow}</p>
        {plan.outdoorSchedule.bestPm25 && (
          <p className="text-sm text-slate-600 dark:text-slate-400">Average PM2.5: {plan.outdoorSchedule.bestPm25.toFixed(1)} µg/m³</p>
        )}
        {plan.outdoorSchedule.worstWindow && (
          <p className="mt-2 text-xs text-red-600 dark:text-red-400">Avoid: {plan.outdoorSchedule.worstWindow}</p>
        )}
      </div>

      {/* Hourly Timeline */}
      {hourlyPm25.length > 0 && (
        <div className="mb-4 rounded-xl bg-white p-5 shadow-sm dark:bg-slate-800">
          <h2 className="mb-3 text-sm font-bold text-slate-700 dark:text-slate-300">24-Hour Air Quality Timeline</h2>
          <div className="flex gap-0.5">
            {hourlyPm25.slice(0, 24).map((pm, i) => (
              <div key={i} className="group relative flex-1">
                <div
                  className={`rounded-sm transition-all ${hourColor(pm)}`}
                  style={{ height: `${Math.max(8, Math.min(60, pm / 3))}px` }}
                  title={`${i}:00 — PM2.5: ${pm.toFixed(0)} µg/m³`}
                />
                {i % 3 === 0 && (
                  <p className="mt-1 text-center text-[9px] text-slate-400">{i}h</p>
                )}
              </div>
            ))}
          </div>
          <div className="mt-2 flex items-center gap-3 text-[10px] text-slate-400">
            <span className="flex items-center gap-1"><span className="inline-block h-2 w-2 rounded bg-green-400" /> Good</span>
            <span className="flex items-center gap-1"><span className="inline-block h-2 w-2 rounded bg-yellow-400" /> Moderate</span>
            <span className="flex items-center gap-1"><span className="inline-block h-2 w-2 rounded bg-orange-400" /> Unhealthy</span>
            <span className="flex items-center gap-1"><span className="inline-block h-2 w-2 rounded bg-red-500" /> Hazardous</span>
          </div>
        </div>
      )}

      {/* Indoor Tips Checklist */}
      <div className="mb-4 rounded-xl bg-white p-5 shadow-sm dark:bg-slate-800">
        <h2 className="mb-3 text-sm font-bold text-slate-700 dark:text-slate-300">Indoor Protection Checklist</h2>
        <div className="space-y-2">
          {plan.indoorTips.map((tip, i) => (
            <label key={i} className="flex cursor-pointer items-start gap-3 rounded-lg p-2 transition-colors hover:bg-slate-50 dark:hover:bg-slate-700/50">
              <input
                type="checkbox"
                checked={checkedTips.has(i)}
                onChange={() => toggleTip(i)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-500 accent-blue-500"
              />
              <span className={`text-sm ${checkedTips.has(i) ? "text-slate-400 line-through" : "text-slate-700 dark:text-slate-300"}`}>
                {tip}
              </span>
            </label>
          ))}
        </div>
        <p className="mt-3 text-xs text-slate-400">
          {checkedTips.size}/{plan.indoorTips.length} completed
        </p>
      </div>

      {/* Recommendations */}
      <div className="rounded-xl bg-white p-5 shadow-sm dark:bg-slate-800">
        <h2 className="mb-3 text-sm font-bold text-slate-700 dark:text-slate-300">Recommendations</h2>
        <ul className="space-y-2">
          {plan.recommendations.map((rec, i) => (
            <li key={i} className="flex items-start gap-2 text-sm text-slate-700 dark:text-slate-300">
              <span className="mt-1 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-blue-500" />
              {rec}
            </li>
          ))}
        </ul>
      </div>

      {/* Weather */}
      <div className="mt-4 flex justify-center gap-6 text-xs text-slate-400">
        <span>{plan.weather.temperature.toFixed(1)}°C</span>
        <span>{plan.weather.humidity.toFixed(0)}% humidity</span>
        <span>{plan.weather.windSpeed.toFixed(1)} m/s wind</span>
      </div>
    </div>
  );
}
