import type { Handler } from 'aws-lambda';

// ── Types ────────────────────────────────────────────────────────────────

interface FetchAirInput {
  lat: number;
  lng: number;
  locationId: string;
  countryCode?: string;
}

interface Pollutants {
  pm25: number;
  pm10: number;
  o3: number;
  no2: number;
  so2: number;
  co: number;
}

interface AirReading {
  locationId: string;
  timestamp: string;
  pm25: number;
  pm10: number;
  o3: number;
  no2: number;
  so2: number;
  co: number;
  temperature: number;
  humidity: number;
  windSpeed: number;
  aqiUsEpa: number;
  aqiLocal: number;
  aqiStandard: string;
  dominantPollutant: string;
  source: string;
}

interface HourlyForecast {
  time: string;
  pm25: number;
  pm10: number;
  o3: number;
}

interface FetchAirResult {
  reading: AirReading;
  hourly: HourlyForecast[];
  cached: boolean;
}

// ── AQI Breakpoint Interpolation ─────────────────────────────────────────

function interpolateAqi(
  concentration: number,
  cBreakpoints: readonly number[],
  aqiBreakpoints: readonly number[],
): number {
  if (concentration < 0) return 0;
  for (let i = 0; i < cBreakpoints.length - 1; i++) {
    const cLow = cBreakpoints[i];
    const cHigh = cBreakpoints[i + 1];
    if (concentration <= cHigh) {
      const aqiLow = aqiBreakpoints[i];
      const aqiHigh = aqiBreakpoints[i + 1];
      return Math.round(
        ((aqiHigh - aqiLow) / (cHigh - cLow)) * (concentration - cLow) + aqiLow,
      );
    }
  }
  return aqiBreakpoints[aqiBreakpoints.length - 1];
}

// US EPA AQI from PM2.5 (24h)
const US_EPA_PM25_C = [0, 12.0, 35.4, 55.4, 150.4, 250.4, 350.4, 500.4] as const;
const US_EPA_PM25_A = [0, 50, 100, 150, 200, 300, 400, 500] as const;

// US EPA AQI from PM10 (24h)
const US_EPA_PM10_C = [0, 54, 154, 254, 354, 424, 504, 604] as const;
const US_EPA_PM10_A = [0, 50, 100, 150, 200, 300, 400, 500] as const;

// US EPA AQI from O3 (8h, ppm)
const US_EPA_O3_C = [0, 54, 70, 85, 105, 200] as const;
const US_EPA_O3_A = [0, 50, 100, 150, 200, 300] as const;

// India CPCB AQI from PM2.5 (24h)
const INDIA_PM25_C = [0, 30, 60, 90, 120, 250, 380] as const;
const INDIA_PM25_A = [0, 50, 100, 200, 300, 400, 500] as const;

// India CPCB AQI from PM10 (24h)
const INDIA_PM10_C = [0, 50, 100, 250, 350, 430, 510] as const;
const INDIA_PM10_A = [0, 50, 100, 200, 300, 400, 500] as const;

// Europe EEA — simple band mapping for PM2.5
const EUROPE_PM25_BANDS = [10, 20, 25, 50, 75] as const;

// China MEE AQI from PM2.5 (24h)
const CHINA_PM25_C = [0, 35, 75, 115, 150, 250, 350, 500] as const;
const CHINA_PM25_A = [0, 50, 100, 150, 200, 300, 400, 500] as const;

function computeUsEpaAqi(p: Pollutants): { aqi: number; dominant: string } {
  const pm25Aqi = interpolateAqi(p.pm25, US_EPA_PM25_C, US_EPA_PM25_A);
  const pm10Aqi = interpolateAqi(p.pm10, US_EPA_PM10_C, US_EPA_PM10_A);
  const o3Ppb = p.o3; // Open-Meteo gives µg/m³; rough conversion: ppb ≈ µg/m³ * 0.5 for O3
  const o3Aqi = interpolateAqi(o3Ppb * 0.5, US_EPA_O3_C, US_EPA_O3_A);
  const scores = [
    { name: 'PM2.5', aqi: pm25Aqi },
    { name: 'PM10', aqi: pm10Aqi },
    { name: 'O3', aqi: o3Aqi },
  ];
  scores.sort((a, b) => b.aqi - a.aqi);
  return { aqi: scores[0].aqi, dominant: scores[0].name };
}

function computeIndiaCpcbAqi(p: Pollutants): number {
  const pm25Aqi = interpolateAqi(p.pm25, INDIA_PM25_C, INDIA_PM25_A);
  const pm10Aqi = interpolateAqi(p.pm10, INDIA_PM10_C, INDIA_PM10_A);
  return Math.max(pm25Aqi, pm10Aqi);
}

function computeEuropeEeaIndex(pm25: number): number {
  for (let i = 0; i < EUROPE_PM25_BANDS.length; i++) {
    if (pm25 <= EUROPE_PM25_BANDS[i]) return i + 1;
  }
  return 6; // extremely poor
}

function computeChinaMeeAqi(p: Pollutants): number {
  return interpolateAqi(p.pm25, CHINA_PM25_C, CHINA_PM25_A);
}

function detectLocalStandard(countryCode?: string): string {
  if (!countryCode) return 'us-epa';
  const cc = countryCode.toUpperCase();
  if (cc === 'IN') return 'india-cpcb';
  if (cc === 'CN') return 'china-mee';
  const euCountries = new Set([
    'AT','BE','BG','HR','CY','CZ','DK','EE','FI','FR','DE','GR','HU',
    'IE','IT','LV','LT','LU','MT','NL','PL','PT','RO','SK','SI','ES','SE',
    'NO','IS','LI','CH','GB','UK',
  ]);
  if (euCountries.has(cc)) return 'europe-eea';
  return 'us-epa';
}

function computeLocalAqi(p: Pollutants, standard: string): number {
  switch (standard) {
    case 'india-cpcb': return computeIndiaCpcbAqi(p);
    case 'europe-eea': return computeEuropeEeaIndex(p.pm25);
    case 'china-mee': return computeChinaMeeAqi(p);
    default: return computeUsEpaAqi(p).aqi;
  }
}

// ── Open-Meteo API Calls ─────────────────────────────────────────────────

const AIR_QUALITY_BASE = 'https://air-quality-api.open-meteo.com/v1/air-quality';
const WEATHER_BASE = 'https://api.open-meteo.com/v1/forecast';

interface OpenMeteoAirResponse {
  current: {
    pm2_5: number;
    pm10: number;
    ozone: number;
    nitrogen_dioxide: number;
    sulphur_dioxide: number;
    carbon_monoxide: number;
    us_aqi: number;
    european_aqi: number;
  };
  hourly: {
    time: string[];
    pm2_5: number[];
    pm10: number[];
    ozone: number[];
  };
}

interface OpenMeteoWeatherResponse {
  current: {
    temperature_2m: number;
    relative_humidity_2m: number;
    wind_speed_10m: number;
  };
}

async function fetchAirQuality(lat: number, lng: number): Promise<OpenMeteoAirResponse> {
  const url = `${AIR_QUALITY_BASE}?latitude=${lat}&longitude=${lng}` +
    `&current=pm2_5,pm10,ozone,nitrogen_dioxide,sulphur_dioxide,carbon_monoxide,us_aqi,european_aqi` +
    `&hourly=pm2_5,pm10,ozone&forecast_days=2&timezone=auto`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Open-Meteo Air API error: ${res.status} ${res.statusText}`);
  return res.json() as Promise<OpenMeteoAirResponse>;
}

async function fetchWeather(lat: number, lng: number): Promise<OpenMeteoWeatherResponse> {
  const url = `${WEATHER_BASE}?latitude=${lat}&longitude=${lng}` +
    `&current=temperature_2m,relative_humidity_2m,wind_speed_10m&timezone=auto`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Open-Meteo Weather API error: ${res.status} ${res.statusText}`);
  return res.json() as Promise<OpenMeteoWeatherResponse>;
}

// ── GraphQL helpers for DynamoDB via AppSync ──────────────────────────────

const APPSYNC_URL = process.env.AMPLIFY_DATA_GRAPHQL_ENDPOINT ?? '';
const API_KEY = process.env.AMPLIFY_DATA_API_KEY ?? '';

async function graphql<T>(query: string, variables: Record<string, unknown>): Promise<T> {
  const res = await fetch(APPSYNC_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': API_KEY,
    },
    body: JSON.stringify({ query, variables }),
  });
  if (!res.ok) throw new Error(`AppSync error: ${res.status}`);
  const body = await res.json() as { data: T; errors?: unknown[] };
  if (body.errors?.length) {
    console.error('AppSync errors:', JSON.stringify(body.errors));
  }
  return body.data;
}

const LIST_READINGS_QUERY = `
  query ListByLocation($locationId: ID!, $after: String!) {
    listAirReadings(
      filter: {
        locationId: { eq: $locationId },
        timestamp: { gt: $after }
      },
      limit: 1
    ) {
      items {
        id locationId timestamp pm25 pm10 o3 no2 so2 co
        temperature humidity windSpeed
        aqiUsEpa aqiLocal aqiStandard dominantPollutant source
      }
    }
  }
`;

const CREATE_READING_MUTATION = `
  mutation CreateAirReading($input: CreateAirReadingInput!) {
    createAirReading(input: $input) {
      id locationId timestamp
    }
  }
`;

// ── Handler ──────────────────────────────────────────────────────────────

export const handler: Handler<FetchAirInput, FetchAirResult> = async (event) => {
  const { lat, lng, locationId, countryCode } = event;
  console.log('fetchAir:', JSON.stringify({ lat, lng, locationId, countryCode }));

  // 1. Check cache (readings < 10 min old)
  const tenMinAgo = new Date(Date.now() - 10 * 60 * 1000).toISOString();

  try {
    if (APPSYNC_URL) {
      const cached = await graphql<{
        listAirReadings: { items: AirReading[] };
      }>(LIST_READINGS_QUERY, { locationId, after: tenMinAgo });

      if (cached.listAirReadings.items.length > 0) {
        console.log('Cache hit for location:', locationId);
        return { reading: cached.listAirReadings.items[0], hourly: [], cached: true };
      }
    }
  } catch (err) {
    console.warn('Cache check failed, fetching fresh:', err);
  }

  // 2. Fetch fresh data from Open-Meteo (parallel)
  const [airData, weatherData] = await Promise.all([
    fetchAirQuality(lat, lng),
    fetchWeather(lat, lng),
  ]);

  const c = airData.current;
  const w = weatherData.current;

  // 3. Compute AQI for all standards
  const pollutants: Pollutants = {
    pm25: c.pm2_5 ?? 0,
    pm10: c.pm10 ?? 0,
    o3: c.ozone ?? 0,
    no2: c.nitrogen_dioxide ?? 0,
    so2: c.sulphur_dioxide ?? 0,
    co: c.carbon_monoxide ?? 0,
  };

  const { aqi: usEpaAqi, dominant } = computeUsEpaAqi(pollutants);
  const localStandard = detectLocalStandard(countryCode);
  const localAqi = computeLocalAqi(pollutants, localStandard);

  const now = new Date().toISOString();
  const reading: AirReading = {
    locationId,
    timestamp: now,
    pm25: Math.round(pollutants.pm25 * 10) / 10,
    pm10: Math.round(pollutants.pm10 * 10) / 10,
    o3: Math.round(pollutants.o3 * 10) / 10,
    no2: Math.round(pollutants.no2 * 10) / 10,
    so2: Math.round(pollutants.so2 * 10) / 10,
    co: Math.round(pollutants.co * 10) / 10,
    temperature: Math.round((w.temperature_2m ?? 0) * 10) / 10,
    humidity: Math.round(w.relative_humidity_2m ?? 0),
    windSpeed: Math.round((w.wind_speed_10m ?? 0) * 10) / 10,
    aqiUsEpa: usEpaAqi,
    aqiLocal: localAqi,
    aqiStandard: localStandard,
    dominantPollutant: dominant,
    source: 'OPEN_METEO',
  };

  // 4. Write to DynamoDB via AppSync
  try {
    if (APPSYNC_URL) {
      await graphql(CREATE_READING_MUTATION, { input: reading });
      console.log('Wrote AirReading for', locationId);
    }
  } catch (err) {
    console.error('Failed to write AirReading:', err);
  }

  // 5. Build hourly forecast
  const hourly: HourlyForecast[] = [];
  const times = airData.hourly?.time ?? [];
  const pm25s = airData.hourly?.pm2_5 ?? [];
  const pm10s = airData.hourly?.pm10 ?? [];
  const o3s = airData.hourly?.ozone ?? [];
  for (let i = 0; i < times.length && i < 48; i++) {
    hourly.push({
      time: times[i],
      pm25: Math.round((pm25s[i] ?? 0) * 10) / 10,
      pm10: Math.round((pm10s[i] ?? 0) * 10) / 10,
      o3: Math.round((o3s[i] ?? 0) * 10) / 10,
    });
  }

  return { reading, hourly, cached: false };
};
