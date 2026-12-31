"use client";

import { useState, useEffect, useCallback } from "react";
import {
  computeAqi,
  detectAqiStandard,
  computeIndoorPm25,
  assessRisk,
  cigaretteEquivalent,
  findBestWindow,
  detectSmogTrap,
} from "@vayu/engine";
import { fetchCurrentAir, fetchForecast } from "@/lib/air-data";
import type { CityResult } from "@/lib/geocode";

import AqiCard from "@/components/AqiCard";
import PollutantGrid from "@/components/PollutantGrid";
import CigaretteEquiv from "@/components/CigaretteEquiv";
import BestWindow from "@/components/BestWindow";
import IndoorCard from "@/components/IndoorCard";
import RiskBadge from "@/components/RiskBadge";
import SmogTrapBanner from "@/components/SmogTrapBanner";
import CitySearch from "@/components/CitySearch";
import AskVayu from "@/components/AskVayu";
import WhatIfSlider from "@/components/WhatIfSlider";

const AQI_COLORS: Record<string, string> = {
  Good: "green",
  Moderate: "yellow",
  "Unhealthy for Sensitive Groups": "orange",
  Unhealthy: "red",
  "Very Unhealthy": "purple",
  Hazardous: "maroon",
  Excellent: "green",
  Satisfactory: "green",
  Poor: "orange",
  "Very Poor": "purple",
  Severe: "maroon",
};

interface DashData {
  aqi: ReturnType<typeof computeAqi>;
  pollutants: { name: string; value: number; unit: string; limit: number }[];
  cig: ReturnType<typeof cigaretteEquivalent>;
  indoor: ReturnType<typeof computeIndoorPm25>;
  bestWindow: ReturnType<typeof findBestWindow>;
  smogTrap: ReturnType<typeof detectSmogTrap>;
  risks: { name: string; result: ReturnType<typeof assessRisk> }[];
  hourlyPm25: number[];
  city: string;
  updatedAt: string;
}

const DEMO_MEMBERS = [
  { name: "You", conditions: ["NONE" as const] },
  { name: "Child (5yr)", conditions: ["CHILD" as const] },
  { name: "Grandma (asthma)", conditions: ["ELDERLY" as const, "ASTHMA" as const] },
];

export default function DashboardPage() {
  const [data, setData] = useState<DashData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadCity = useCallback(async (city: string, lat: number, lng: number, countryCode: string) => {
    setLoading(true);
    setError(null);

    try {
      const [current, forecast] = await Promise.all([
        fetchCurrentAir(lat, lng),
        fetchForecast(lat, lng, 24),
      ]);

      const pm25 = current.pm25 ?? 0;
      const pm10 = current.pm10 ?? 0;
      const o3 = current.o3 ?? 0;
      const standard = detectAqiStandard(countryCode);
      const aqi = computeAqi({ pm25, pm10, o3: o3 / 1000 }, standard);
      const cig = cigaretteEquivalent(pm25);
      const indoor = computeIndoorPm25({ outdoorPm25: pm25, roomSizeSqm: 20 });
      const hourlyPm25 = forecast.pm25.map((v) => v ?? 0);
      const bestWindow = findBestWindow(
        hourlyPm25.length > 0 ? hourlyPm25 : [pm25],
        2,
      );
      const smogTrap = detectSmogTrap({
        temperatureC: current.temperature ?? 20,
        windSpeedMs: current.windSpeed ?? 5,
        humidityPercent: current.humidity ?? 50,
      });
      const risks = DEMO_MEMBERS.map((m) => ({
        name: m.name,
        result: assessRisk(aqi.aqi, m.conditions),
      }));

      const pollutants = [
        { name: "PM2.5", value: pm25, unit: "µg/m³", limit: 75 },
        { name: "PM10", value: pm10, unit: "µg/m³", limit: 150 },
        { name: "O3", value: current.o3 ?? 0, unit: "µg/m³", limit: 180 },
        { name: "NO2", value: current.no2 ?? 0, unit: "µg/m³", limit: 200 },
        { name: "SO2", value: current.so2 ?? 0, unit: "µg/m³", limit: 350 },
        { name: "CO", value: current.co ?? 0, unit: "µg/m³", limit: 10000 },
      ];

      setData({
        aqi,
        pollutants,
        cig,
        indoor,
        bestWindow,
        smogTrap,
        risks,
        hourlyPm25,
        city,
        updatedAt: new Date().toLocaleTimeString(),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load air data");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCity("Delhi, India", 28.6139, 77.209, "IN");
  }, [loadCity]);

  const handleCitySelect = (city: CityResult) => {
    loadCity(`${city.name}, ${city.country}`, city.lat, city.lng, city.countryCode);
  };

  return (
    <main className="min-h-screen">
      <div className="mx-auto max-w-5xl px-4 py-6">
        <div className="mb-4">
          <CitySearch onSelect={handleCitySelect} />
        </div>
        {loading && !data && (
          <div className="flex h-64 items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-500 border-t-transparent" />
          </div>
        )}

        {error && (
          <div className="rounded-xl bg-red-50 p-4 text-red-700 dark:bg-red-900/30 dark:text-red-300">
            {error}
          </div>
        )}

        {data && (
          <div className="space-y-4">
            <AqiCard
              aqi={data.aqi.aqi}
              category={data.aqi.category}
              color={AQI_COLORS[data.aqi.category] ?? "green"}
              dominantPollutant={data.aqi.dominantPollutant}
              standard={data.aqi.standard}
              city={data.city}
              updatedAt={data.updatedAt}
            />

            <SmogTrapBanner
              isTrapped={data.smogTrap.isTrapped}
              confidence={data.smogTrap.confidence}
              explanation={data.smogTrap.explanation}
            />

            <div className="grid gap-4 md:grid-cols-2">
              <PollutantGrid pollutants={data.pollutants} />
              <CigaretteEquiv
                cigarettes={data.cig.cigarettes}
                description={data.cig.description}
              />
            </div>

            <BestWindow
              hourlyPm25={data.hourlyPm25}
              bestStart={data.bestWindow.startHour}
              bestEnd={data.bestWindow.endHour}
              bestAvg={data.bestWindow.avgPm25}
            />

            <IndoorCard
              indoorPm25={data.indoor.indoorPm25}
              outdoorPm25={data.indoor.indoorPm25 / (1 - data.indoor.reductionPercent / 100) || 0}
              reductionPercent={data.indoor.reductionPercent}
              recommendations={data.indoor.recommendations}
            />

            <WhatIfSlider
              outdoorPm25={data.pollutants.find((p) => p.name === "PM2.5")?.value ?? 0}
            />

            <div className="space-y-2">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Family Risk Assessment
              </h2>
              {data.risks.map((r) => (
                <RiskBadge
                  key={r.name}
                  memberName={r.name}
                  level={r.result.level}
                  recommendation={r.result.recommendation}
                  shouldStayIndoor={r.result.shouldStayIndoor}
                  maxOutdoorMinutes={r.result.maxOutdoorMinutes}
                />
              ))}
            </div>

            <AskVayu />
          </div>
        )}
      </div>
    </main>
  );
}
