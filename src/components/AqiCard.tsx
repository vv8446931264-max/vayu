"use client";

interface AqiCardProps {
  aqi: number;
  category: string;
  color: string;
  dominantPollutant: string;
  standard: string;
  city: string;
  updatedAt: string;
}

const BG: Record<string, string> = {
  green: "from-green-400 to-green-600 dark:from-green-600 dark:to-green-800",
  yellow: "from-yellow-300 to-yellow-500 dark:from-yellow-600 dark:to-yellow-800",
  orange: "from-orange-400 to-orange-600 dark:from-orange-600 dark:to-orange-800",
  red: "from-red-400 to-red-600 dark:from-red-600 dark:to-red-800",
  purple: "from-purple-500 to-purple-700 dark:from-purple-700 dark:to-purple-900",
  maroon: "from-rose-700 to-rose-900 dark:from-rose-800 dark:to-rose-950",
};

export default function AqiCard({
  aqi,
  category,
  color,
  dominantPollutant,
  standard,
  city,
  updatedAt,
}: AqiCardProps) {
  const bg = BG[color] ?? BG.green;

  return (
    <div
      className={`relative overflow-hidden rounded-2xl bg-gradient-to-br ${bg} p-6 text-white shadow-xl`}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium opacity-80">{city}</p>
          <p className="mt-1 text-7xl font-bold tracking-tight">{aqi}</p>
          <p className="mt-1 text-lg font-semibold">{category}</p>
        </div>
        <div className="text-right text-sm opacity-70">
          <p>{standard.toUpperCase()}</p>
          <p className="mt-1">
            Dominant: <span className="font-medium">{dominantPollutant}</span>
          </p>
          <p className="mt-1">{updatedAt}</p>
        </div>
      </div>
      <div className="absolute -right-6 -top-6 h-32 w-32 rounded-full bg-white/10" />
      <div className="absolute -bottom-4 -left-4 h-24 w-24 rounded-full bg-white/5" />
    </div>
  );
}
