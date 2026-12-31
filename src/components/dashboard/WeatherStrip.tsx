interface WeatherStripProps {
  temperature: number;
  humidity: number;
  windSpeed: number;
  isSmogTrap: boolean;
}

export default function WeatherStrip({
  temperature,
  humidity,
  windSpeed,
  isSmogTrap,
}: WeatherStripProps) {
  return (
    <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-slate-200 bg-white px-5 py-3 dark:border-slate-700 dark:bg-slate-800">
      {/* Temperature */}
      <div className="flex items-center gap-2">
        <svg viewBox="0 0 24 24" className="h-5 w-5 text-orange-400" fill="none" stroke="currentColor" strokeWidth={2}>
          <path d="M12 9V2m0 7a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z" />
          <path d="M12 2a1 1 0 0 1 1 1v6a1 1 0 0 1-2 0V3a1 1 0 0 1 1-1Z" />
        </svg>
        <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
          {temperature}°C
        </span>
      </div>

      <div className="h-5 w-px bg-slate-200 dark:bg-slate-700" />

      {/* Humidity */}
      <div className="flex items-center gap-2">
        <svg viewBox="0 0 24 24" className="h-5 w-5 text-blue-400" fill="currentColor">
          <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0L12 2.69z" />
        </svg>
        <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
          {humidity}%
        </span>
      </div>

      <div className="h-5 w-px bg-slate-200 dark:bg-slate-700" />

      {/* Wind */}
      <div className="flex items-center gap-2">
        <svg viewBox="0 0 24 24" className="h-5 w-5 text-sky-400" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
          <path d="M9.59 4.59A2 2 0 1 1 11 8H2" />
          <path d="M12.59 19.41A2 2 0 1 0 14 16H2" />
          <path d="M17.73 7.73A2.5 2.5 0 1 1 19.5 12H2" />
        </svg>
        <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
          {windSpeed} m/s
        </span>
      </div>

      {/* Smog trap */}
      {isSmogTrap && (
        <>
          <div className="h-5 w-px bg-slate-200 dark:bg-slate-700" />
          <div className="flex items-center gap-2">
            <span className="relative flex h-3 w-3">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-75" />
              <span className="relative inline-flex h-3 w-3 rounded-full bg-amber-500" />
            </span>
            <span className="text-sm font-semibold text-amber-600 dark:text-amber-400">
              Smog Trap
            </span>
          </div>
        </>
      )}
    </div>
  );
}
