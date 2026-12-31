"use client";

interface IndoorCardProps {
  indoorPm25: number;
  outdoorPm25: number;
  reductionPercent: number;
  recommendations: string[];
}

export default function IndoorCard({
  indoorPm25,
  outdoorPm25,
  reductionPercent,
  recommendations,
}: IndoorCardProps) {
  return (
    <div className="rounded-xl bg-white p-5 shadow-sm dark:bg-slate-800">
      <p className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
        Indoor Air Quality
      </p>

      <div className="mt-3 flex items-end gap-6">
        <div>
          <p className="text-sm text-slate-500">Indoor</p>
          <p className="text-3xl font-bold text-slate-900 dark:text-white">
            {indoorPm25.toFixed(0)}
            <span className="ml-1 text-xs font-normal text-slate-400">µg/m³</span>
          </p>
        </div>
        <div>
          <p className="text-sm text-slate-500">Outdoor</p>
          <p className="text-xl font-semibold text-slate-600 dark:text-slate-300">
            {outdoorPm25.toFixed(0)}
            <span className="ml-1 text-xs font-normal text-slate-400">µg/m³</span>
          </p>
        </div>
        <div className="ml-auto">
          <span
            className={`inline-block rounded-full px-3 py-1 text-sm font-bold ${
              reductionPercent > 50
                ? "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300"
                : reductionPercent > 20
                  ? "bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300"
                  : "bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300"
            }`}
          >
            {reductionPercent > 0 ? "-" : ""}
            {reductionPercent.toFixed(0)}%
          </span>
        </div>
      </div>

      {recommendations.length > 0 && (
        <ul className="mt-4 space-y-1">
          {recommendations.map((r, i) => (
            <li
              key={i}
              className="flex items-start gap-2 text-sm text-slate-600 dark:text-slate-300"
            >
              <span className="mt-0.5 text-blue-500">&#8226;</span>
              {r}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
