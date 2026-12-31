"use client";

function CigIcon({ filled }: { filled: boolean }) {
  return (
    <svg
      width="16"
      height="32"
      viewBox="0 0 16 32"
      className={`inline-block ${filled ? "opacity-100" : "opacity-20"}`}
    >
      <rect x="2" y="4" width="12" height="24" rx="2" fill={filled ? "#f97316" : "#94a3b8"} />
      <rect x="2" y="4" width="12" height="6" rx="2" fill={filled ? "#ef4444" : "#cbd5e1"} />
      <rect x="5" y="0" width="2" height="4" rx="1" fill="#94a3b8" opacity="0.5" />
      <rect x="9" y="1" width="2" height="3" rx="1" fill="#94a3b8" opacity="0.3" />
    </svg>
  );
}

interface CigaretteEquivProps {
  cigarettes: number;
  description: string;
}

export default function CigaretteEquiv({ cigarettes, description }: CigaretteEquivProps) {
  const full = Math.floor(cigarettes);
  const icons = Math.min(full, 20);

  return (
    <div className="rounded-xl bg-white p-5 shadow-sm dark:bg-slate-800">
      <p className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
        Cigarette Equivalence
      </p>
      <p className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">
        {cigarettes} <span className="text-base font-normal text-slate-500">cig/day</span>
      </p>
      <div className="mt-3 flex flex-wrap gap-1">
        {Array.from({ length: Math.max(icons, 1) }).map((_, i) => (
          <CigIcon key={i} filled={i < icons} />
        ))}
      </div>
      <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">{description}</p>
    </div>
  );
}
