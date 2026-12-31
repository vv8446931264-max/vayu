"use client";

import { useState, useMemo } from "react";
import { computeIndoorPm25 } from "@vayu/engine";

interface Props {
  outdoorPm25: number;
  roomSizeSqm?: number;
}

const FUEL_OPTIONS = [
  { value: "lpg" as const, label: "LPG / Gas" },
  { value: "biomass" as const, label: "Biomass / Wood" },
  { value: "kerosene" as const, label: "Kerosene" },
  { value: "electric" as const, label: "Electric" },
];

function pm25Color(val: number): string {
  if (val < 35) return "text-green-600 dark:text-green-400";
  if (val < 75) return "text-yellow-600 dark:text-yellow-400";
  if (val < 150) return "text-orange-500 dark:text-orange-400";
  return "text-red-600 dark:text-red-400";
}

function pm25Bg(val: number): string {
  if (val < 35) return "bg-green-500";
  if (val < 75) return "bg-yellow-500";
  if (val < 150) return "bg-orange-500";
  return "bg-red-500";
}

export default function WhatIfSlider({ outdoorPm25, roomSizeSqm = 20 }: Props) {
  const [windowsOpen, setWindowsOpen] = useState(false);
  const [purifierCadr, setPurifierCadr] = useState(0);
  const [cookingFuel, setCookingFuel] = useState<"lpg" | "biomass" | "kerosene" | "electric">("lpg");
  const [isCookingNow, setIsCookingNow] = useState(false);

  const baseline = useMemo(
    () => computeIndoorPm25({ outdoorPm25, roomSizeSqm }),
    [outdoorPm25, roomSizeSqm],
  );

  const current = useMemo(
    () =>
      computeIndoorPm25({
        outdoorPm25,
        roomSizeSqm,
        windowsOpen,
        purifierCadr: purifierCadr > 0 ? purifierCadr : undefined,
        cookingFuel,
        isCookingNow,
      }),
    [outdoorPm25, roomSizeSqm, windowsOpen, purifierCadr, cookingFuel, isCookingNow],
  );

  const diff = baseline.indoorPm25 - current.indoorPm25;

  return (
    <div className="rounded-xl bg-white p-5 shadow-sm dark:bg-slate-800">
      <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
        What-If Simulator
      </h2>
      <p className="mb-4 text-xs text-slate-400">Adjust settings to see how indoor air quality changes</p>

      <div className="mb-5 flex items-center gap-6">
        <div className="text-center">
          <p className="text-xs text-slate-400">Baseline</p>
          <p className={`text-2xl font-bold ${pm25Color(baseline.indoorPm25)}`}>
            {baseline.indoorPm25.toFixed(0)}
          </p>
          <p className="text-[10px] text-slate-400">µg/m³</p>
        </div>
        <div className="text-2xl text-slate-300">→</div>
        <div className="text-center">
          <p className="text-xs text-slate-400">With changes</p>
          <p className={`text-2xl font-bold ${pm25Color(current.indoorPm25)}`}>
            {current.indoorPm25.toFixed(0)}
          </p>
          <p className="text-[10px] text-slate-400">µg/m³</p>
        </div>
        {Math.abs(diff) > 0.5 && (
          <div className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${diff > 0 ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" : "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"}`}>
            {diff > 0 ? "↓" : "↑"} {Math.abs(diff).toFixed(0)} µg/m³
          </div>
        )}
      </div>

      <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-700 mb-5">
        <div
          className={`h-2 rounded-full transition-all duration-300 ${pm25Bg(current.indoorPm25)}`}
          style={{ width: `${Math.min(100, (current.indoorPm25 / outdoorPm25) * 100)}%` }}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <div className="mb-1 flex items-center justify-between">
            <label className="text-xs font-medium text-slate-600 dark:text-slate-300">Windows</label>
            <button
              onClick={() => setWindowsOpen(!windowsOpen)}
              className={`relative h-6 w-11 rounded-full transition-colors ${windowsOpen ? "bg-orange-500" : "bg-slate-300 dark:bg-slate-600"}`}
            >
              <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${windowsOpen ? "left-[22px]" : "left-0.5"}`} />
            </button>
          </div>
          <p className="text-[10px] text-slate-400">{windowsOpen ? "Open — outdoor air enters" : "Closed — filtered infiltration"}</p>
        </div>

        <div>
          <div className="mb-1 flex items-center justify-between">
            <label className="text-xs font-medium text-slate-600 dark:text-slate-300">Cooking now</label>
            <button
              onClick={() => setIsCookingNow(!isCookingNow)}
              className={`relative h-6 w-11 rounded-full transition-colors ${isCookingNow ? "bg-orange-500" : "bg-slate-300 dark:bg-slate-600"}`}
            >
              <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${isCookingNow ? "left-[22px]" : "left-0.5"}`} />
            </button>
          </div>
          <p className="text-[10px] text-slate-400">{isCookingNow ? `Cooking with ${cookingFuel}` : "Not cooking"}</p>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
            Air Purifier CADR: {purifierCadr === 0 ? "None" : `${purifierCadr} m³/hr`}
          </label>
          <input
            type="range"
            min={0}
            max={600}
            step={50}
            value={purifierCadr}
            onChange={(e) => setPurifierCadr(Number(e.target.value))}
            className="w-full accent-blue-500"
          />
          <div className="flex justify-between text-[10px] text-slate-400">
            <span>None</span>
            <span>600</span>
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
            Cooking fuel
          </label>
          <select
            value={cookingFuel}
            onChange={(e) => setCookingFuel(e.target.value as typeof cookingFuel)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm dark:border-slate-600 dark:bg-slate-700 dark:text-white"
          >
            {FUEL_OPTIONS.map((f) => (
              <option key={f.value} value={f.value}>{f.label}</option>
            ))}
          </select>
        </div>
      </div>

      {current.recommendations.length > 0 && (
        <div className="mt-4 rounded-lg bg-blue-50 p-3 dark:bg-blue-900/20">
          <p className="mb-1 text-xs font-semibold text-blue-700 dark:text-blue-300">Recommendations</p>
          <ul className="space-y-1">
            {current.recommendations.slice(0, 3).map((r, i) => (
              <li key={i} className="text-xs text-blue-600 dark:text-blue-400">• {r}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
