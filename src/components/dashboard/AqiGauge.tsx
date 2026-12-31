'use client';

import { useMemo } from 'react';

interface AqiGaugeProps {
  aqi: number;
  standard: string;
}

interface AqiBand {
  max: number;
  color: string;
  label: string;
}

const BANDS: AqiBand[] = [
  { max: 50, color: '#22c55e', label: 'Good' },
  { max: 100, color: '#eab308', label: 'Moderate' },
  { max: 150, color: '#f97316', label: 'Unhealthy for Sensitive' },
  { max: 200, color: '#ef4444', label: 'Unhealthy' },
  { max: 300, color: '#a855f7', label: 'Very Unhealthy' },
  { max: 500, color: '#881337', label: 'Hazardous' },
];

function getBand(aqi: number): AqiBand {
  const clamped = Math.max(0, Math.min(500, aqi));
  return BANDS.find((b) => clamped <= b.max) ?? BANDS[BANDS.length - 1];
}

export default function AqiGauge({ aqi, standard }: AqiGaugeProps) {
  const band = useMemo(() => getBand(aqi), [aqi]);
  const clamped = Math.max(0, Math.min(500, aqi));
  const fraction = clamped / 500;

  const cx = 120;
  const cy = 120;
  const r = 90;
  const startAngle = Math.PI;
  const endAngle = 2 * Math.PI;
  const sweepAngle = startAngle + fraction * (endAngle - startAngle);

  const arcX = (a: number) => cx + r * Math.cos(a);
  const arcY = (a: number) => cy + r * Math.sin(a);

  const bgPath = `M ${arcX(startAngle)} ${arcY(startAngle)} A ${r} ${r} 0 1 1 ${arcX(endAngle)} ${arcY(endAngle)}`;

  const largeArc = fraction > 0.5 ? 1 : 0;
  const valuePath =
    fraction > 0
      ? `M ${arcX(startAngle)} ${arcY(startAngle)} A ${r} ${r} 0 ${largeArc} 1 ${arcX(sweepAngle)} ${arcY(sweepAngle)}`
      : '';

  return (
    <div className="flex flex-col items-center gap-2">
      <svg
        viewBox="0 0 240 140"
        className="w-full max-w-[280px]"
        role="img"
        aria-label={`AQI ${aqi}: ${band.label}`}
      >
        {/* Background arc */}
        <path
          d={bgPath}
          fill="none"
          stroke="currentColor"
          className="text-slate-200 dark:text-slate-700"
          strokeWidth={18}
          strokeLinecap="round"
        />

        {/* Color band segments */}
        {BANDS.map((b, i) => {
          const prevMax = i === 0 ? 0 : BANDS[i - 1].max;
          const segStart = startAngle + (prevMax / 500) * Math.PI;
          const segEnd = startAngle + (b.max / 500) * Math.PI;
          const segLarge = (b.max - prevMax) / 500 > 0.5 ? 1 : 0;
          return (
            <path
              key={b.max}
              d={`M ${arcX(segStart)} ${arcY(segStart)} A ${r} ${r} 0 ${segLarge} 1 ${arcX(segEnd)} ${arcY(segEnd)}`}
              fill="none"
              stroke={b.color}
              strokeWidth={4}
              opacity={0.3}
            />
          );
        })}

        {/* Value arc */}
        {valuePath && (
          <path
            d={valuePath}
            fill="none"
            stroke={band.color}
            strokeWidth={18}
            strokeLinecap="round"
            className="transition-all duration-700 ease-out"
          />
        )}

        {/* Needle dot */}
        <circle
          cx={arcX(sweepAngle)}
          cy={arcY(sweepAngle)}
          r={6}
          fill={band.color}
          stroke="white"
          strokeWidth={2}
          className="transition-all duration-700 ease-out"
        />

        {/* AQI number */}
        <text
          x={cx}
          y={cy - 8}
          textAnchor="middle"
          className="fill-slate-900 dark:fill-white text-4xl font-bold"
          style={{ fontSize: '42px', fontWeight: 700 }}
        >
          {aqi}
        </text>

        {/* Standard label */}
        <text
          x={cx}
          y={cy + 18}
          textAnchor="middle"
          className="fill-slate-500 dark:fill-slate-400"
          style={{ fontSize: '11px' }}
        >
          {standard.replace('_', ' ')}
        </text>
      </svg>

      {/* Category */}
      <span
        className="inline-block rounded-full px-4 py-1 text-sm font-semibold text-white transition-colors duration-300"
        style={{ backgroundColor: band.color }}
      >
        {band.label}
      </span>
    </div>
  );
}
