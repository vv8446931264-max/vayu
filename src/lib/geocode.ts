"use client";

import { z } from "zod";

const GEOCODE_BASE = "https://geocoding-api.open-meteo.com/v1/search";

export const CityResultSchema = z.object({
  name: z.string(),
  country: z.string(),
  countryCode: z.string(),
  lat: z.number(),
  lng: z.number(),
  timezone: z.string().optional(),
  population: z.number().optional(),
  admin1: z.string().optional(),
});
export type CityResult = z.infer<typeof CityResultSchema>;

export async function searchCity(query: string): Promise<CityResult[]> {
  if (!query || query.length < 2) return [];

  const res = await fetch(
    `${GEOCODE_BASE}?name=${encodeURIComponent(query)}&count=8&language=en`,
  );
  if (!res.ok) return [];

  const data = await res.json();
  if (!data.results) return [];

  return data.results.map(
    (r: Record<string, unknown>): CityResult => ({
      name: String(r.name ?? ""),
      country: String(r.country ?? ""),
      countryCode: String(r.country_code ?? "").toUpperCase(),
      lat: Number(r.latitude ?? 0),
      lng: Number(r.longitude ?? 0),
      timezone: r.timezone ? String(r.timezone) : undefined,
      population: typeof r.population === "number" ? r.population : undefined,
      admin1: r.admin1 ? String(r.admin1) : undefined,
    }),
  );
}

const COUNTRY_FLAG = (code: string): string => {
  if (!code || code.length !== 2) return "";
  return String.fromCodePoint(
    ...code
      .toUpperCase()
      .split("")
      .map((c) => 0x1f1e6 + c.charCodeAt(0) - 65),
  );
};

export { COUNTRY_FLAG as countryFlag };
