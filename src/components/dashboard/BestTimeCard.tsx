interface BestTimeCardProps {
  bestStart: number;
  bestEnd: number;
  bestPm25: number;
  dayAvgPm25: number;
}

export default function BestTimeCard({
  bestStart,
  bestEnd,
  bestPm25,
  dayAvgPm25,
}: BestTimeCardProps) {
  const dropPercent = dayAvgPm25 > 0 ? ((dayAvgPm25 - bestPm25) / dayAvgPm25) * 100 : 0;

  const formatHour = (h: number) => `${String(h).padStart(2, '0')}:00`;

  return (
    <div className="rounded-2xl border border-green-200 bg-green-50 p-5 dark:border-green-900 dark:bg-green-950/30">
      <div className="mb-1 flex items-center gap-2">
        <svg viewBox="0 0 24 24" className="h-5 w-5 text-green-600 dark:text-green-400" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
          <circle cx={12} cy={12} r={10} />
          <path d="M12 6v6l4 2" />
        </svg>
        <h3 className="text-sm font-semibold text-green-800 dark:text-green-300">
          Best Time Outside
        </h3>
      </div>
      <p className="text-2xl font-bold text-green-700 dark:text-green-200">
        {formatHour(bestStart)} – {formatHour(bestEnd)}
      </p>
      <p className="mt-1 text-sm text-green-600 dark:text-green-400">
        PM2.5 drops to{' '}
        <span className="font-semibold">{bestPm25.toFixed(0)} µg/m³</span>
        {' '}({dropPercent.toFixed(0)}% lower than daily average)
      </p>
    </div>
  );
}
