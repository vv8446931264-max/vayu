'use client';

import { useEffect, useState } from 'react';

interface LiveBadgeProps {
  updatedAt: string;
  source: string;
  isLive: boolean;
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins === 1) return '1 min ago';
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs === 1) return '1 hr ago';
  return `${hrs} hrs ago`;
}

const SOURCE_LABELS: Record<string, string> = {
  OPEN_METEO: 'Open-Meteo',
  OPENAQ: 'OpenAQ',
  CACHED: 'Cached',
};

export default function LiveBadge({ updatedAt, source, isLive }: LiveBadgeProps) {
  const [ago, setAgo] = useState(timeAgo(updatedAt));

  useEffect(() => {
    setAgo(timeAgo(updatedAt));
    const interval = setInterval(() => setAgo(timeAgo(updatedAt)), 30000);
    return () => clearInterval(interval);
  }, [updatedAt]);

  return (
    <div className="flex items-center gap-3">
      {/* Live indicator */}
      <div className="flex items-center gap-1.5">
        <span className="relative flex h-2.5 w-2.5">
          {isLive && (
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-green-400 opacity-75" />
          )}
          <span
            className={`relative inline-flex h-2.5 w-2.5 rounded-full ${
              isLive ? 'bg-green-500' : 'bg-slate-400'
            }`}
          />
        </span>
        <span className="text-xs font-semibold uppercase tracking-wide text-green-600 dark:text-green-400">
          {isLive ? 'Live' : 'Offline'}
        </span>
      </div>

      {/* Updated time */}
      <span className="text-xs text-slate-400 dark:text-slate-500">{ago}</span>

      {/* Source badge */}
      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-500 dark:bg-slate-700 dark:text-slate-400">
        {SOURCE_LABELS[source] ?? source}
      </span>
    </div>
  );
}
