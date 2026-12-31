"use client";

interface SmogTrapBannerProps {
  isTrapped: boolean;
  confidence: number;
  explanation: string;
}

export default function SmogTrapBanner({
  isTrapped,
  confidence,
  explanation,
}: SmogTrapBannerProps) {
  if (!isTrapped) return null;

  const bg =
    confidence >= 80
      ? "bg-red-500 dark:bg-red-700"
      : "bg-amber-500 dark:bg-amber-700";

  return (
    <div className={`${bg} rounded-xl p-4 text-white shadow-md`}>
      <div className="flex items-center gap-3">
        <span className="text-2xl">&#9888;</span>
        <div className="flex-1">
          <p className="font-bold">Smog Trap Detected</p>
          <p className="mt-0.5 text-sm opacity-90">{explanation}</p>
        </div>
        <span className="rounded-full bg-white/20 px-3 py-1 text-sm font-bold">
          {confidence}%
        </span>
      </div>
    </div>
  );
}
