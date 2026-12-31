"use client";

interface Pollutant {
  name: string;
  value: number;
  unit: string;
  limit: number;
}

export default function PollutantGrid({ pollutants }: { pollutants: Pollutant[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {pollutants.map((p) => {
        const pct = Math.min((p.value / p.limit) * 100, 100);
        const barColor =
          pct < 33 ? "bg-green-500" : pct < 66 ? "bg-yellow-500" : "bg-red-500";

        return (
          <div
            key={p.name}
            className="rounded-xl bg-white p-4 shadow-sm dark:bg-slate-800"
          >
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {p.name}
            </p>
            <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
              {p.value.toFixed(1)}
              <span className="ml-1 text-xs font-normal text-slate-400">{p.unit}</span>
            </p>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
              <div
                className={`h-full rounded-full ${barColor} transition-all`}
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
