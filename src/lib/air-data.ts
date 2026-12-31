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

// ── Fetch current air + weather ────────────────────────────────────────────
export async function fetchCurrentAir(lat: number, lng: number): Promise<CurrentAir> {
  return cached(`current:${lat}:${lng}`, async () => {
    const [aqRes, wxRes] = await Promise.all([
      fetch(
        `${AIR_QUALITY_BASE}?latitude=${lat}&longitude=${lng}&current=pm2_5,pm10,ozone,nitrogen_dioxide,sulphur_dioxide,carbon_monoxide`,
      ),
      fetch(
        `${WEATHER_BASE}?latitude=${lat}&longitude=${lng}&current=temperature_2m,relative_humidity_2m,wind_speed_10m`,
      ),
    ]).catch(() => {
      throw new AirDataError("Network error fetching air data", "NETWORK");
    });

    if (!aqRes.ok) throw new AirDataError(`Air API error: ${aqRes.status}`, "API");
    if (!wxRes.ok) throw new AirDataError(`Weather API error: ${wxRes.status}`, "API");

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
  });
}

// ── Fetch hourly forecast ──────────────────────────────────────────────────
export async function fetchForecast(
  lat: number,
  lng: number,
  hours: number = 24,
): Promise<HourlyForecast> {
  return cached(`forecast:${lat}:${lng}:${hours}`, async () => {
    const res = await fetch(
      `${AIR_QUALITY_BASE}?latitude=${lat}&longitude=${lng}&hourly=pm2_5,pm10,ozone&forecast_hours=${hours}`,
    ).catch(() => {
      throw new AirDataError("Network error fetching forecast", "NETWORK");
    });

    if (!res.ok) throw new AirDataError(`Forecast API error: ${res.status}`, "API");

    const data = await res.json();
    const h = data.hourly;

    return HourlyForecastSchema.parse({
      time: h?.time ?? [],
      pm25: h?.pm2_5 ?? [],
      pm10: h?.pm10 ?? [],
      o3: h?.ozone ?? [],
    });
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
    const res = await fetch(
      `${AIR_QUALITY_BASE}?latitude=${lat}&longitude=${lng}&hourly=pm2_5,pm10,ozone&start_date=${startDate}&end_date=${endDate}`,
    ).catch(() => {
      throw new AirDataError("Network error fetching historical data", "NETWORK");
    });

    if (!res.ok) throw new AirDataError(`Historical API error: ${res.status}`, "API");

    const data = await res.json();
    const h = data.hourly;

    return HourlyForecastSchema.parse({
      time: h?.time ?? [],
      pm25: h?.pm2_5 ?? [],
      pm10: h?.pm10 ?? [],
      o3: h?.ozone ?? [],
    });
  });
}
