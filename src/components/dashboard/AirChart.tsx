'use client';

import { useMemo, useState } from 'react';

interface DataPoint {
  hour: number;
  pm25: number;
}

interface AirChartProps {
  hourlyData: DataPoint[];
  bestWindowStart?: number;
  bestWindowEnd?: number;
  worstWindowStart?: number;
  worstWindowEnd?: number;
}

const W = 720;
const H = 260;
const PAD = { top: 20, right: 20, bottom: 30, left: 50 };
const PLOT_W = W - PAD.left - PAD.right;
const PLOT_H = H - PAD.top - PAD.bottom;
const WHO_LIMIT = 15;

export default function AirChart({
  hourlyData,
  bestWindowStart = 13,
  bestWindowEnd = 15,
  worstWindowStart = 7,
  worstWindowEnd = 9,
}: AirChartProps) {
  const [hover, setHover] = useState<DataPoint | null>(null);

  const { maxY, points, linePath, areaPath } = useMemo(() => {
    const vals = hourlyData.map((d) => d.pm25);
    const myMax = Math.max(...vals, WHO_LIMIT + 10);
    const roundedMax = Math.ceil(myMax / 50) * 50;

    const pts = hourlyData.map((d) => ({
      ...d,
      x: PAD.left + (d.hour / 23) * PLOT_W,
      y: PAD.top + (1 - d.pm25 / roundedMax) * PLOT_H,
    }));

    const line = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
    const area =
      line +
      ` L ${pts[pts.length - 1].x} ${PAD.top + PLOT_H} L ${pts[0].x} ${PAD.top + PLOT_H} Z`;

    return { maxY: roundedMax, points: pts, linePath: line, areaPath: area };
  }, [hourlyData]);

  const whoY = PAD.top + (1 - WHO_LIMIT / maxY) * PLOT_H;

  function windowRect(start: number, end: number, color: string) {
    const x1 = PAD.left + (start / 23) * PLOT_W;
    const x2 = PAD.left + (end / 23) * PLOT_W;
    return (
      <rect
        x={x1}
        y={PAD.top}
        width={x2 - x1}
        height={PLOT_H}
        fill={color}
        opacity={0.12}
        rx={4}
      />
    );
  }

  return (
    <div className="w-full overflow-x-auto rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800">
      <h3 className="mb-2 text-sm font-semibold text-slate-700 dark:text-slate-300">
        24-Hour PM2.5
      </h3>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full"
        role="img"
        aria-label="24-hour PM2.5 chart"
        onMouseLeave={() => setHover(null)}
      >
        {/* Grid lines */}
        {[0, 0.25, 0.5, 0.75, 1].map((f) => {
          const y = PAD.top + f * PLOT_H;
          const val = Math.round(maxY * (1 - f));
          return (
            <g key={f}>
              <line
                x1={PAD.left}
                y1={y}
                x2={PAD.left + PLOT_W}
                y2={y}
                stroke="currentColor"
                className="text-slate-100 dark:text-slate-700"
                strokeWidth={1}
              />
              <text
                x={PAD.left - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-slate-400 dark:fill-slate-500"
                style={{ fontSize: '11px' }}
              >
                {val}
              </text>
            </g>
          );
        })}

        {/* Window highlights */}
        {windowRect(bestWindowStart, bestWindowEnd, '#22c55e')}
        {windowRect(worstWindowStart, worstWindowEnd, '#ef4444')}

        {/* WHO guideline */}
        <line
          x1={PAD.left}
          y1={whoY}
          x2={PAD.left + PLOT_W}
          y2={whoY}
          stroke="#3b82f6"
          strokeWidth={1.5}
          strokeDasharray="6 4"
        />
        <text
          x={PAD.left + PLOT_W + 2}
          y={whoY + 3}
          className="fill-blue-500"
          style={{ fontSize: '9px' }}
        >
          WHO
        </text>

        {/* Area fill */}
        <path d={areaPath} fill="url(#pmGradient)" opacity={0.3} />

        {/* Line */}
        <path
          d={linePath}
          fill="none"
          stroke="#f97316"
          strokeWidth={2.5}
          strokeLinejoin="round"
        />

        {/* Gradient def */}
        <defs>
          <linearGradient id="pmGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#f97316" stopOpacity={0.4} />
            <stop offset="100%" stopColor="#f97316" stopOpacity={0} />
          </linearGradient>
        </defs>

        {/* Data points + hover areas */}
        {points.map((p) => (
          <g key={p.hour}>
            <rect
              x={p.x - PLOT_W / 48}
              y={PAD.top}
              width={PLOT_W / 24}
              height={PLOT_H}
              fill="transparent"
              onMouseEnter={() => setHover({ hour: p.hour, pm25: hourlyData[p.hour].pm25 })}
            />
            <circle
              cx={p.x}
              cy={p.y}
              r={hover?.hour === p.hour ? 5 : 2.5}
              fill={hover?.hour === p.hour ? '#ea580c' : '#f97316'}
              className="transition-all duration-150"
            />
          </g>
        ))}

        {/* X-axis labels */}
        {[0, 3, 6, 9, 12, 15, 18, 21].map((h) => {
          const x = PAD.left + (h / 23) * PLOT_W;
          return (
            <text
              key={h}
              x={x}
              y={H - 6}
              textAnchor="middle"
              className="fill-slate-400 dark:fill-slate-500"
              style={{ fontSize: '11px' }}
            >
              {String(h).padStart(2, '0')}:00
            </text>
          );
        })}

        {/* Tooltip */}
        {hover && (
          <g>
            <rect
              x={PAD.left + (hover.hour / 23) * PLOT_W - 42}
              y={PAD.top - 18}
              width={84}
              height={22}
              rx={6}
              className="fill-slate-800 dark:fill-slate-200"
            />
            <text
              x={PAD.left + (hover.hour / 23) * PLOT_W}
              y={PAD.top - 3}
              textAnchor="middle"
              className="fill-white dark:fill-slate-900"
              style={{ fontSize: '11px', fontWeight: 600 }}
            >
              {String(hover.hour).padStart(2, '0')}:00 — {hover.pm25.toFixed(0)} µg/m³
            </text>
          </g>
        )}
      </svg>

      {/* Legend */}
      <div className="mt-2 flex flex-wrap gap-4 text-xs text-slate-500 dark:text-slate-400">
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-green-500 opacity-40" /> Best
          window
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-red-500 opacity-40" /> Worst
          window
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-3 w-3 border-t-2 border-dashed border-blue-500" /> WHO
          guideline (15 µg/m³)
        </span>
      </div>
    </div>
  );
}
