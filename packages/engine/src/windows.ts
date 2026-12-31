import { z } from "zod";

export const WindowParamsSchema = z.object({
  hourlyPm25: z.array(z.number().min(0)).min(1),
  windowHours: z.number().int().min(1),
});

export interface TimeWindow {
  startHour: number;
  endHour: number;
  avgPm25: number;
  percentBetterThanDay: number;
}

const round1 = (n: number): number => Math.round(n * 10) / 10;

function slidingWindow(
  hourlyPm25: number[],
  windowHours: number,
  mode: "best" | "worst",
): TimeWindow {
  const n = hourlyPm25.length;
  const w = Math.min(windowHours, n);

  const dayAvg = hourlyPm25.reduce((s, v) => s + v, 0) / n;

  let windowSum = 0;
  for (let i = 0; i < w; i++) windowSum += hourlyPm25[i];

  let bestSum = windowSum;
  let bestStart = 0;

  for (let i = 1; i <= n - w; i++) {
    windowSum = windowSum - hourlyPm25[i - 1] + hourlyPm25[i + w - 1];
    const isBetter =
      mode === "best" ? windowSum < bestSum : windowSum > bestSum;
    if (isBetter) {
      bestSum = windowSum;
      bestStart = i;
    }
  }

  const avgPm25 = round1(bestSum / w);
  const percentBetterThanDay =
    dayAvg > 0 ? round1(((dayAvg - avgPm25) / dayAvg) * 100) : 0;

  return {
    startHour: bestStart,
    endHour: bestStart + w - 1,
    avgPm25,
    percentBetterThanDay,
  };
}

export function findBestWindow(
  hourlyPm25: number[],
  windowHours: number,
): TimeWindow {
  const p = WindowParamsSchema.parse({ hourlyPm25, windowHours });
  return slidingWindow(p.hourlyPm25, p.windowHours, "best");
}

export function findWorstWindow(
  hourlyPm25: number[],
  windowHours: number,
): TimeWindow {
  const p = WindowParamsSchema.parse({ hourlyPm25, windowHours });
  return slidingWindow(p.hourlyPm25, p.windowHours, "worst");
}
