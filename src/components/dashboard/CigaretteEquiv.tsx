interface CigaretteEquivProps {
  pm25: number;
}

function CigIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 12" className={className} fill="none">
      <rect x={0} y={2} width={18} height={8} rx={1} fill="#f5f5dc" stroke="#d4a373" strokeWidth={0.5} />
      <rect x={14} y={2} width={4} height={8} rx={0.5} fill="#d4a373" />
      <rect x={18} y={3} width={6} height={6} rx={0.5} fill="#ef4444" opacity={0.7} />
      <path d="M20 2c0.5-1.5 2-2 2-2s-0.5 1.5-1 2.5" stroke="#94a3b8" strokeWidth={0.5} opacity={0.5} />
    </svg>
  );
}

export default function CigaretteEquiv({ pm25 }: CigaretteEquivProps) {
  const cigarettes = pm25 / 22;
  const whoRatio = pm25 / 15;
  const cigCount = Math.min(Math.round(cigarettes), 20);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-800">
      <h3 className="mb-1 text-sm font-semibold text-slate-700 dark:text-slate-300">
        Cigarette Equivalence
      </h3>
      <p className="mb-3 text-xs text-slate-400 dark:text-slate-500">
        Berkeley Earth: 22 µg/m³ daily PM2.5 ≈ 1 cigarette/day
      </p>

      <div className="mb-3 flex flex-wrap gap-1">
        {Array.from({ length: cigCount }).map((_, i) => (
          <CigIcon key={i} className="h-3 w-6" />
        ))}
        {cigCount >= 20 && (
          <span className="self-center text-xs text-slate-400">+</span>
        )}
      </div>

      <p className="text-lg font-bold text-slate-900 dark:text-white">
        Breathing this air ={' '}
        <span className="text-red-500">{cigarettes.toFixed(1)} cigarettes/day</span>
      </p>

      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
        WHO limit: 15 µg/m³ — currently{' '}
        <span className="font-semibold text-red-500">{whoRatio.toFixed(1)}× over</span>
      </p>
    </div>
  );
}
