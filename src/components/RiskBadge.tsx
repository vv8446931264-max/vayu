"use client";

interface RiskBadgeProps {
  level: string;
  recommendation: string;
  shouldStayIndoor: boolean;
  maxOutdoorMinutes: number;
  memberName: string;
}

const LEVEL_STYLES: Record<string, string> = {
  LOW: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
  MODERATE: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
  HIGH: "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200",
  VERY_HIGH: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
  SEVERE: "bg-rose-200 text-rose-900 dark:bg-rose-900 dark:text-rose-100",
};

export default function RiskBadge({
  level,
  recommendation,
  shouldStayIndoor,
  maxOutdoorMinutes,
  memberName,
}: RiskBadgeProps) {
  const style = LEVEL_STYLES[level] ?? LEVEL_STYLES.LOW;

  return (
    <div className="flex items-center gap-4 rounded-xl bg-white p-4 shadow-sm dark:bg-slate-800">
      <div className="flex-1">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-slate-900 dark:text-white">
            {memberName}
          </span>
          <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${style}`}>
            {level.replace("_", " ")}
          </span>
        </div>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{recommendation}</p>
      </div>
      <div className="text-right text-xs text-slate-500 dark:text-slate-400">
        {shouldStayIndoor ? (
          <span className="font-bold text-red-600 dark:text-red-400">Stay indoors</span>
        ) : (
          <span>Max {maxOutdoorMinutes} min outside</span>
        )}
      </div>
    </div>
  );
}
