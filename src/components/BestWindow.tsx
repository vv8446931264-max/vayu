"use client";

interface BestWindowProps {
  hourlyPm25: number[];
  bestStart: number;
  bestEnd: number;
  bestAvg: number;
}

function barColor(pm25: number): string {
  if (pm25 <= 12) return "bg-green-400";
  if (pm25 <= 35) return "bg-yellow-400";
  if (pm25 <= 55) return "bg-orange-400";
  if (pm25 <= 150) return "bg-red-400";
  if (pm25 <= 250) return "bg-purple-500";
  return "bg-rose-700";
}

export default function BestWindow({
  hourlyPm25,
  bestStart,
  bestEnd,
  bestAvg,
}: BestWindowProps) {
  const max = Math.max(...hourlyPm25, 1);

  return (
    <div className="rounded-xl bg-white p-5 shadow-sm dark:bg-slate-800">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Best Time Outside
          </p>
          <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
            {bestStart}:00 — {bestEnd + 1}:00
          </p>
          <p className="text-sm text-slate-500">
            Avg PM2.5: <span className="font-semibold">{bestAvg.toFixed(1)}</span>
          </p>
        </div>
      </div>

      <div className="mt-4 flex items-end gap-[2px]" style={{ height: 80 }}>
        {hourlyPm25.map((val, i) => {
          const h = Math.max((val / max) * 100, 4);
          const isBest = i >= bestStart && i <= bestEnd;

          return (
            <div key={i} className="group relative flex-1" title={`${i}:00 — ${val.toFixed(0)} µg/m³`}>
              <div
                className={`w-full rounded-t-sm transition-all ${barColor(val)} ${
                  isBest ? "ring-2 ring-green-300 ring-offset-1 dark:ring-green-500" : ""
                }`}
                style={{ height: `${h}%` }}
              />
            </div>
          );
        })}
      </div>

      <div className="mt-1 flex justify-between text-[10px] text-slate-400">
        <span>0h</span>
        <span>6h</span>
        <span>12h</span>
        <span>18h</span>
        <span>24h</span>
      </div>
    </div>
  );
}
