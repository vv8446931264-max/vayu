"use client";

import { z } from "zod";

const AIR_QUALITY_BASE = "https://air-quality-api.open-meteo.com/v1/air-quality";
const WEATHER_BASE = "https://api.open-meteo.com/v1/forecast";

// ── Cache ──────────────────────────────────────────────────────────────────
const cache = new Map<string, { data: unknown; ts: number }>();
const CACHE_TTL = 10 * 60 * 1000;

function cached<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.ts < CACHE_TTL) return Promise.resolve(hit.data as T);
  return fn().then((d) => {
    cache.set(key, { data: d, ts: Date.now() });
    return d;
  });
}

// ── Errors ─────────────────────────────────────────────────────────────────
export class AirDataError extends Error {
  constructor(
    message: string,
    public code: "NETWORK" | "API" | "VALIDATION",
  ) {
    super(message);
    this.name = "AirDataError";
  }
}

// ── Schemas ────────────────────────────────────────────────────────────────
export const CurrentAirSchema = z.object({
  pm25: z.number().nullable(),
  pm10: z.number().nullable(),
  o3: z.number().nullable(),
  no2: z.number().nullable(),
  so2: z.number().nullable(),
  co: z.number().nullable(),
  temperature: z.number().nullable(),
  humidity: z.number().nullable(),
  windSpeed: z.number().nullable(),
  time: z.string(),
});
export type CurrentAir = z.infer<typeof CurrentAirSchema>;

export const HourlyForecastSchema = z.object({
  time: z.array(z.string()),
  pm25: z.array(z.number().nullable()),
  pm10: z.array(z.number().nullable()),
  o3: z.array(z.number().nullable()),
});
export type HourlyForecast = z.infer<typeof HourlyForecastSchema>;

// ── Mock data for demo / fallback ─────────────────────────────────────────
function demoCurrentAir(lat: number): CurrentAir {
  const isIndia = lat > 8 && lat < 37;
  const pm25 = isIndia ? 165 + Math.random() * 40 : 25 + Math.random() * 15;
  return {
    pm25, pm10: pm25 * 1.4, o3: 35 + Math.random() * 20,
    no2: 20 + Math.random() * 30, so2: 8 + Math.random() * 10,
    co: 400 + Math.random() * 200,
    temperature: isIndia ? 14 + Math.random() * 4 : 8 + Math.random() * 10,
    humidity: 55 + Math.random() * 20, windSpeed: 1.5 + Math.random() * 3,
    time: new Date().toISOString(),
  };
}

function demoForecast(lat: number, hours: number): HourlyForecast {
  const isIndia = lat > 8 && lat < 37;
  const base = isIndia ? 150 : 22;
  const now = new Date();
  return {
    time: Array.from({ length: hours }, (_, i) => {
      const d = new Date(now); d.setHours(now.getHours() + i); return d.toISOString();
    }),
    pm25: Array.from({ length: hours }, (_, i) =>
      Math.max(5, base + Math.sin(i / 4) * (base * 0.3) + (Math.random() - 0.5) * 20)
    ),
    pm10: Array.from({ length: hours }, (_, i) =>
      Math.max(8, base * 1.4 + Math.sin(i / 4) * (base * 0.4) + (Math.random() - 0.5) * 25)
    ),
    o3: Array.from({ length: hours }, (_, i) =>
      Math.max(5, 35 + Math.sin(i / 6) * 15 + (Math.random() - 0.5) * 10)
    ),
  };
}

// ── Fetch current air + weather ────────────────────────────────────────────
export async function fetchCurrentAir(lat: number, lng: number): Promise<CurrentAir> {
  return cached(`current:${lat}:${lng}`, async () => {
    try {
      const [aqRes, wxRes] = await Promise.all([
        fetch(
          `${AIR_QUALITY_BASE}?latitude=${lat}&longitude=${lng}&current=pm2_5,pm10,ozone,nitrogen_dioxide,sulphur_dioxide,carbon_monoxide`,
        ),
        fetch(
          `${WEATHER_BASE}?latitude=${lat}&longitude=${lng}&current=temperature_2m,relative_humidity_2m,wind_speed_10m`,
        ),
      ]);

      if (!aqRes.ok || !wxRes.ok) return demoCurrentAir(lat);

      const aq = await aqRes.json();
      const wx = await wxRes.json();

      const c = aq.current;
      const w = wx.current;

      return CurrentAirSchema.parse({
        pm25: c?.pm2_5 ?? null,
        pm10: c?.pm10 ?? null,
        o3: c?.ozone ?? null,
        no2: c?.nitrogen_dioxide ?? null,
        so2: c?.sulphur_dioxide ?? null,
        co: c?.carbon_monoxide ?? null,
        temperature: w?.temperature_2m ?? null,
        humidity: w?.relative_humidity_2m ?? null,
        windSpeed: w?.wind_speed_10m ?? null,
        time: c?.time ?? new Date().toISOString(),
      });
    } catch {
      return demoCurrentAir(lat);
    }
  });
}

// ── Fetch hourly forecast ──────────────────────────────────────────────────
export async function fetchForecast(
  lat: number,
  lng: number,
  hours: number = 24,
): Promise<HourlyForecast> {
  return cached(`forecast:${lat}:${lng}:${hours}`, async () => {
    try {
      const res = await fetch(
        `${AIR_QUALITY_BASE}?latitude=${lat}&longitude=${lng}&hourly=pm2_5,pm10,ozone&forecast_hours=${hours}`,
      );

      if (!res.ok) return demoForecast(lat, hours);

      const data = await res.json();
      const h = data.hourly;

      return HourlyForecastSchema.parse({
        time: h?.time ?? [],
        pm25: h?.pm2_5 ?? [],
        pm10: h?.pm10 ?? [],
        o3: h?.ozone ?? [],
      });
    } catch {
      return demoForecast(lat, hours);
    }
  });
}

// ── Fetch historical data ──────────────────────────────────────────────────
export async function fetchHistorical(
  lat: number,
  lng: number,
  startDate: string,
  endDate: string,
): Promise<HourlyForecast> {
  return cached(`hist:${lat}:${lng}:${startDate}:${endDate}`, async () => {
    try {
      const res = await fetch(
        `${AIR_QUALITY_BASE}?latitude=${lat}&longitude=${lng}&hourly=pm2_5,pm10,ozone&start_date=${startDate}&end_date=${endDate}`,
      );

      if (!res.ok) return demoForecast(lat, 48);

      const data = await res.json();
      const h = data.hourly;

      return HourlyForecastSchema.parse({
        time: h?.time ?? [],
        pm25: h?.pm2_5 ?? [],
        pm10: h?.pm10 ?? [],
        o3: h?.ozone ?? [],
      });
    } catch {
      return demoForecast(lat, 48);
    }
  });
}
