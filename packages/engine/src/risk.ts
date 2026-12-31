import { z } from "zod";

export const Condition = z.enum([
  "ASTHMA",
  "HEART",
  "PREGNANCY",
  "CHILD",
  "ELDERLY",
  "NONE",
]);
export type Condition = z.infer<typeof Condition>;

export const RiskLevel = z.enum([
  "LOW",
  "MODERATE",
  "HIGH",
  "VERY_HIGH",
  "SEVERE",
]);
export type RiskLevel = z.infer<typeof RiskLevel>;

export interface RiskResult {
  level: RiskLevel;
  recommendation: string;
  shouldStayIndoor: boolean;
  maxOutdoorMinutes: number;
}

const RISK_ORDER: RiskLevel[] = ["LOW", "MODERATE", "HIGH", "VERY_HIGH", "SEVERE"];
const riskIndex = (l: RiskLevel): number => RISK_ORDER.indexOf(l);
const maxRisk = (a: RiskLevel, b: RiskLevel): RiskLevel =>
  riskIndex(a) >= riskIndex(b) ? a : b;

type Band = 0 | 1 | 2 | 3 | 4 | 5;

function aqiBand(aqi: number): Band {
  if (aqi <= 50) return 0;
  if (aqi <= 100) return 1;
  if (aqi <= 150) return 2;
  if (aqi <= 200) return 3;
  if (aqi <= 300) return 4;
  return 5;
}

const MATRIX: Record<Condition, RiskLevel[]> = {
  NONE:      ["LOW", "LOW",      "MODERATE",  "HIGH",      "VERY_HIGH", "SEVERE"],
  ASTHMA:    ["LOW", "MODERATE", "HIGH",      "VERY_HIGH", "SEVERE",    "SEVERE"],
  HEART:     ["LOW", "LOW",      "MODERATE",  "HIGH",      "VERY_HIGH", "SEVERE"],
  CHILD:     ["LOW", "MODERATE", "HIGH",      "VERY_HIGH", "SEVERE",    "SEVERE"],
  ELDERLY:   ["LOW", "MODERATE", "HIGH",      "VERY_HIGH", "SEVERE",    "SEVERE"],
  PREGNANCY: ["LOW", "MODERATE", "HIGH",      "VERY_HIGH", "SEVERE",    "SEVERE"],
};

const RECOMMENDATIONS: Record<RiskLevel, string> = {
  LOW: "Air quality is acceptable. Enjoy outdoor activities.",
  MODERATE: "Sensitive individuals should consider reducing prolonged outdoor exertion.",
  HIGH: "Reduce prolonged outdoor exertion. Keep windows closed.",
  VERY_HIGH: "Avoid outdoor activities. Use an air purifier indoors.",
  SEVERE: "Stay indoors. Seal windows. Use purifier on max. Seek medical help if symptoms appear.",
};

const MAX_OUTDOOR_MINUTES: Record<RiskLevel, number> = {
  LOW: 480,
  MODERATE: 240,
  HIGH: 60,
  VERY_HIGH: 15,
  SEVERE: 0,
};

export function assessRisk(
  aqi: number,
  conditions: Condition[],
): RiskResult {
  z.number().min(0).parse(aqi);
  const parsed = z.array(Condition).parse(conditions);

  const band = aqiBand(aqi);
  const effectiveConditions = parsed.length === 0 ? [Condition.enum.NONE] : parsed;

  let worst: RiskLevel = "LOW";
  for (const cond of effectiveConditions) {
    const level = MATRIX[cond][band];
    worst = maxRisk(worst, level);
  }

  return {
    level: worst,
    recommendation: RECOMMENDATIONS[worst],
    shouldStayIndoor: riskIndex(worst) >= riskIndex("HIGH"),
    maxOutdoorMinutes: MAX_OUTDOOR_MINUTES[worst],
  };
}
