import { z } from "zod";

export const AqiStandard = z.enum(["us-epa", "india-cpcb", "europe-eea", "china-mee"]);
export type AqiStandard = z.infer<typeof AqiStandard>;

export const PollutantsSchema = z.object({
  pm25: z.number().min(0).optional(),
  pm10: z.number().min(0).optional(),
  o3: z.number().min(0).optional(),
  no2: z.number().min(0).optional(),
  so2: z.number().min(0).optional(),
  co: z.number().min(0).optional(),
});
export type Pollutants = z.infer<typeof PollutantsSchema>;

export interface AqiResult {
  aqi: number;
  category: string;
  color: string;
  dominantPollutant: string;
  standard: AqiStandard;
}

type Breakpoints = { concentrations: number[]; aqiValues: number[] };

const round1 = (n: number): number => Math.round(n * 10) / 10;

function interpolate(
  value: number,
  bps: Breakpoints,
): number {
  const { concentrations: C, aqiValues: I } = bps;
  if (value <= C[0]) return I[0];
  if (value >= C[C.length - 1]) return I[I.length - 1];

  for (let i = 0; i < C.length - 1; i++) {
    if (value >= C[i] && value <= C[i + 1]) {
      return round1(
        ((I[i + 1] - I[i]) / (C[i + 1] - C[i])) * (value - C[i]) + I[i],
      );
    }
  }
  return I[I.length - 1];
}

// ── US EPA AQI ──────────────────────────────────────────
const US_EPA = {
  pm25: {
    concentrations: [0, 12.0, 35.4, 55.4, 150.4, 250.4, 350.4, 500.4],
    aqiValues: [0, 50, 100, 150, 200, 300, 400, 500],
  },
  pm10: {
    concentrations: [0, 54, 154, 254, 354, 424, 504, 604],
    aqiValues: [0, 50, 100, 150, 200, 300, 400, 500],
  },
  o3: {
    concentrations: [0, 0.054, 0.070, 0.085, 0.105, 0.200],
    aqiValues: [0, 50, 100, 150, 200, 300],
  },
} satisfies Record<string, Breakpoints>;

const US_EPA_CATEGORIES = [
  { max: 50, label: "Good", color: "#00e400" },
  { max: 100, label: "Moderate", color: "#ffff00" },
  { max: 150, label: "Unhealthy for Sensitive Groups", color: "#ff7e00" },
  { max: 200, label: "Unhealthy", color: "#ff0000" },
  { max: 300, label: "Very Unhealthy", color: "#8f3f97" },
  { max: 500, label: "Hazardous", color: "#7e0023" },
];

// ── India CPCB AQI ──────────────────────────────────────
const INDIA_CPCB = {
  pm25: {
    concentrations: [0, 30, 60, 90, 120, 250, 380],
    aqiValues: [0, 50, 100, 200, 300, 400, 500],
  },
  pm10: {
    concentrations: [0, 50, 100, 250, 350, 430, 510],
    aqiValues: [0, 50, 100, 200, 300, 400, 500],
  },
} satisfies Record<string, Breakpoints>;

const INDIA_CATEGORIES = [
  { max: 50, label: "Good", color: "#009966" },
  { max: 100, label: "Satisfactory", color: "#58bc20" },
  { max: 200, label: "Moderate", color: "#ffde33" },
  { max: 300, label: "Poor", color: "#ff9933" },
  { max: 400, label: "Very Poor", color: "#cc0033" },
  { max: 500, label: "Severe", color: "#660099" },
];

// ── Europe EEA AQI (1-based levels) ────────────────────
const EUROPE_EEA = {
  pm25: {
    concentrations: [0, 10, 20, 25, 50, 75, 800],
    aqiValues: [1, 1, 2, 3, 4, 5, 6],
  },
  pm10: {
    concentrations: [0, 20, 40, 50, 100, 150, 1200],
    aqiValues: [1, 1, 2, 3, 4, 5, 6],
  },
  o3: {
    concentrations: [0, 50, 100, 130, 240, 380, 800],
    aqiValues: [1, 1, 2, 3, 4, 5, 6],
  },
} satisfies Record<string, Breakpoints>;

const EUROPE_CATEGORIES = [
  { max: 1, label: "Good", color: "#50f0e6" },
  { max: 2, label: "Fair", color: "#50ccaa" },
  { max: 3, label: "Moderate", color: "#f0e641" },
  { max: 4, label: "Poor", color: "#ff5050" },
  { max: 5, label: "Very Poor", color: "#960032" },
  { max: 6, label: "Extremely Poor", color: "#7d2181" },
];

// ── China MEE AQI ───────────────────────────────────────
const CHINA_MEE = {
  pm25: {
    concentrations: [0, 35, 75, 115, 150, 250, 350, 500],
    aqiValues: [0, 50, 100, 150, 200, 300, 400, 500],
  },
  pm10: {
    concentrations: [0, 50, 150, 250, 350, 420, 500, 600],
    aqiValues: [0, 50, 100, 150, 200, 300, 400, 500],
  },
} satisfies Record<string, Breakpoints>;

const CHINA_CATEGORIES = [
  { max: 50, label: "Excellent", color: "#00e400" },
  { max: 100, label: "Good", color: "#ffff00" },
  { max: 150, label: "Lightly Polluted", color: "#ff7e00" },
  { max: 200, label: "Moderately Polluted", color: "#ff0000" },
  { max: 300, label: "Heavily Polluted", color: "#99004c" },
  { max: 500, label: "Severely Polluted", color: "#7e0023" },
];

function getCategory(
  aqi: number,
  categories: { max: number; label: string; color: string }[],
): { category: string; color: string } {
  for (const cat of categories) {
    if (aqi <= cat.max) return { category: cat.label, color: cat.color };
  }
  const last = categories[categories.length - 1];
  return { category: last.label, color: last.color };
}

function computeForStandard(
  pollutants: Pollutants,
  standard: AqiStandard,
): AqiResult {
  let tables: Record<string, Breakpoints>;
  let categories: { max: number; label: string; color: string }[];

  switch (standard) {
    case "us-epa":
      tables = US_EPA;
      categories = US_EPA_CATEGORIES;
      break;
    case "india-cpcb":
      tables = INDIA_CPCB;
      categories = INDIA_CATEGORIES;
      break;
    case "europe-eea":
      tables = EUROPE_EEA;
      categories = EUROPE_CATEGORIES;
      break;
    case "china-mee":
      tables = CHINA_MEE;
      categories = CHINA_CATEGORIES;
      break;
  }

  let maxAqi = 0;
  let dominant = "pm25";

  const entries: [string, number | undefined][] = [
    ["pm25", pollutants.pm25],
    ["pm10", pollutants.pm10],
    ["o3", pollutants.o3],
  ];

  for (const [name, value] of entries) {
    if (value === undefined) continue;
    const bp = tables[name];
    if (!bp) continue;
    const sub = interpolate(value, bp);
    if (sub > maxAqi) {
      maxAqi = sub;
      dominant = name;
    }
  }

  maxAqi = round1(maxAqi);
  const { category, color } = getCategory(maxAqi, categories);

  return { aqi: maxAqi, category, color, dominantPollutant: dominant, standard };
}

export function computeAqi(pollutants: Pollutants, standard: AqiStandard): AqiResult {
  const parsed = PollutantsSchema.parse(pollutants);
  const std = AqiStandard.parse(standard);
  return computeForStandard(parsed, std);
}

const COUNTRY_TO_STANDARD: Record<string, AqiStandard> = {
  US: "us-epa", CA: "us-epa", MX: "us-epa",
  IN: "india-cpcb",
  CN: "china-mee",
};

const EUROPE_CODES = new Set([
  "AT","BE","BG","HR","CY","CZ","DK","EE","FI","FR","DE","GR","HU",
  "IE","IT","LV","LT","LU","MT","NL","PL","PT","RO","SK","SI","ES",
  "SE","NO","IS","LI","CH","GB","UK",
]);

export function detectAqiStandard(countryCode: string): AqiStandard {
  const upper = countryCode.toUpperCase();
  if (COUNTRY_TO_STANDARD[upper]) return COUNTRY_TO_STANDARD[upper];
  if (EUROPE_CODES.has(upper)) return "europe-eea";
  return "us-epa";
}
