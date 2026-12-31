'use client';

interface Pollutant {
  key: string;
  label: string;
  value: number;
  unit: string;
  thresholdWho: number;
}

interface PollutantCardsProps {
  pm25: number;
  pm10: number;
  o3: number;
  no2: number;
  so2: number;
  co: number;
  dominantPollutant: string;
}

function getLevelColor(value: number, threshold: number): string {
  const ratio = value / threshold;
  if (ratio <= 1) return 'bg-green-500';
  if (ratio <= 2) return 'bg-yellow-500';
  if (ratio <= 4) return 'bg-orange-500';
  if (ratio <= 8) return 'bg-red-500';
  return 'bg-purple-600';
}

export default function PollutantCards({
  pm25,
  pm10,
  o3,
  no2,
  so2,
  co,
  dominantPollutant,
}: PollutantCardsProps) {
  const pollutants: Pollutant[] = [
    { key: 'PM2.5', label: 'PM2.5', value: pm25, unit: 'µg/m³', thresholdWho: 15 },
    { key: 'PM10', label: 'PM10', value: pm10, unit: 'µg/m³', thresholdWho: 45 },
    { key: 'O3', label: 'O₃', value: o3, unit: 'µg/m³', thresholdWho: 100 },
    { key: 'NO2', label: 'NO₂', value: no2, unit: 'µg/m³', thresholdWho: 25 },
    { key: 'SO2', label: 'SO₂', value: so2, unit: 'µg/m³', thresholdWho: 40 },
    { key: 'CO', label: 'CO', value: co, unit: 'mg/m³', thresholdWho: 4 },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
      {pollutants.map((p) => {
        const isDominant = p.key === dominantPollutant;
        return (
          <div
            key={p.key}
            className={`rounded-2xl border p-4 transition-all duration-300 ${
              isDominant
                ? 'border-red-400 bg-red-50 shadow-md dark:border-red-600 dark:bg-red-950/30'
                : 'border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800'
            }`}
          >
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {p.label}
              </span>
              <span
                className={`h-2.5 w-2.5 rounded-full ${getLevelColor(p.value, p.thresholdWho)}`}
              />
            </div>
            <div className="text-2xl font-bold text-slate-900 dark:text-white">
              {p.value.toFixed(p.key === 'CO' ? 1 : 0)}
            </div>
            <div className="text-xs text-slate-400 dark:text-slate-500">{p.unit}</div>
            {isDominant && (
              <span className="mt-2 inline-block rounded-md bg-red-100 px-2 py-0.5 text-[10px] font-semibold text-red-700 dark:bg-red-900/40 dark:text-red-300">
                DOMINANT
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}
