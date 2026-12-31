import { z } from "zod";

export const WeatherDataSchema = z.object({
  temperatureC: z.number(),
  windSpeedMs: z.number().min(0),
  humidityPercent: z.number().min(0).max(100),
  pressureHpa: z.number().min(800).max(1100).optional(),
});
export type WeatherData = z.infer<typeof WeatherDataSchema>;

export interface SmogTrapResult {
  isTrapped: boolean;
  confidence: number;
  explanation: string;
}

const round1 = (n: number): number => Math.round(n * 10) / 10;

export function detectSmogTrap(weather: WeatherData): SmogTrapResult {
  const w = WeatherDataSchema.parse(weather);

  let score = 0;
  const factors: string[] = [];

  if (w.windSpeedMs < 1) {
    score += 40;
    factors.push("very calm winds (<1 m/s)");
  } else if (w.windSpeedMs < 2) {
    score += 25;
    factors.push("calm winds (<2 m/s)");
  }

  if (w.humidityPercent > 85) {
    score += 25;
    factors.push("very high humidity (>85%)");
  } else if (w.humidityPercent > 70) {
    score += 15;
    factors.push("high humidity (>70%)");
  }

  if (w.temperatureC < 5) {
    score += 25;
    factors.push("very cold (<5°C)");
  } else if (w.temperatureC < 15) {
    score += 15;
    factors.push("cool temperatures (<15°C)");
  }

  if (w.pressureHpa !== undefined && w.pressureHpa > 1025) {
    score += 10;
    factors.push("high pressure system");
  }

  const confidence = round1(Math.min(score, 100));
  const isTrapped = confidence >= 50;

  let explanation: string;
  if (!isTrapped) {
    explanation = "Conditions do not suggest a smog trap.";
  } else if (factors.length === 0) {
    explanation = "Possible smog trap detected.";
  } else {
    explanation = `Smog trap likely: ${factors.join(", ")}. Pollutants may accumulate near the surface.`;
  }

  return { isTrapped, confidence, explanation };
}
