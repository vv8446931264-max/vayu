import type { ScheduledHandler } from 'aws-lambda';

// ── Types ────────────────────────────────────────────────────────────────

interface Location {
  id: string;
  householdId: string;
  lat: number;
  lng: number;
  city: string;
  country: string;
  countryCode: string;
}

interface Household {
  id: string;
  name: string;
  quietHoursStart: string | null;
  quietHoursEnd: string | null;
  timezone: string | null;
  members: { items: Member[] };
}

interface Member {
  id: string;
  name: string;
  age: number | null;
  conditions: string | null; // JSON array
}

interface AirReading {
  pm25: number;
  pm10: number;
  aqiUsEpa: number;
  aqiLocal: number;
}

type AlertSeverity = 'WARNING' | 'DANGER' | 'EMERGENCY';
type AlertType = 'THRESHOLD' | 'MEMBER_RISK' | 'SMOG_TRAP' | 'FORECAST_SPIKE';

interface AlertInput {
  householdId: string;
  locationId: string;
  type: AlertType;
  severity: AlertSeverity;
  message: string;
  channel: string;
  delivered: boolean;
}

// ── GraphQL helpers ──────────────────────────────────────────────────────

const APPSYNC_URL = process.env.AMPLIFY_DATA_GRAPHQL_ENDPOINT ?? '';
const API_KEY = process.env.AMPLIFY_DATA_API_KEY ?? '';

async function graphql<T>(query: string, variables: Record<string, unknown> = {}): Promise<T> {
  const res = await fetch(APPSYNC_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': API_KEY,
    },
    body: JSON.stringify({ query, variables }),
  });
  if (!res.ok) throw new Error(`AppSync ${res.status}`);
  const body = await res.json() as { data: T; errors?: unknown[] };
  if (body.errors?.length) console.error('AppSync errors:', JSON.stringify(body.errors));
  return body.data;
}

// ── Queries ──────────────────────────────────────────────────────────────

const LIST_LOCATIONS = `
  query ListLocations($limit: Int) {
    listLocations(limit: $limit) {
      items { id householdId lat lng city country countryCode }
      nextToken
    }
  }
`;

const GET_HOUSEHOLD = `
  query GetHousehold($id: ID!) {
    getHousehold(id: $id) {
      id name quietHoursStart quietHoursEnd timezone
      members { items { id name age conditions } }
    }
  }
`;

const CREATE_ALERT = `
  mutation CreateAlert($input: CreateAlertInput!) {
    createAlert(input: $input) { id }
  }
`;

// ── Open-Meteo fetch (inlined, same as fetchAir) ────────────────────────

async function fetchAirForLocation(
  lat: number,
  lng: number,
): Promise<AirReading | null> {
  try {
    const url =
      `https://air-quality-api.open-meteo.com/v1/air-quality` +
      `?latitude=${lat}&longitude=${lng}` +
      `&current=pm2_5,pm10,ozone,nitrogen_dioxide,sulphur_dioxide,carbon_monoxide,us_aqi,european_aqi` +
      `&timezone=auto`;
    const res = await fetch(url);
    if (!res.ok) return null;
    const data = await res.json() as {
      current: {
        pm2_5: number; pm10: number; us_aqi: number; european_aqi: number;
      };
    };
    return {
      pm25: data.current.pm2_5 ?? 0,
      pm10: data.current.pm10 ?? 0,
      aqiUsEpa: data.current.us_aqi ?? 0,
      aqiLocal: data.current.european_aqi ?? 0,
    };
  } catch (err) {
    console.error('Open-Meteo fetch failed:', err);
    return null;
  }
}

// ── Write AirReading to DB ──────────────────────────────────────────────

const CREATE_READING = `
  mutation CreateAirReading($input: CreateAirReadingInput!) {
    createAirReading(input: $input) { id }
  }
`;

async function writeReading(locationId: string, reading: AirReading): Promise<void> {
  await graphql(CREATE_READING, {
    input: {
      locationId,
      timestamp: new Date().toISOString(),
      pm25: reading.pm25,
      pm10: reading.pm10,
      aqiUsEpa: reading.aqiUsEpa,
      aqiLocal: reading.aqiLocal,
      aqiStandard: 'us-epa',
      dominantPollutant: 'PM2.5',
      source: 'OPEN_METEO',
    },
  });
}

// ── Alert evaluation ────────────────────────────────────────────────────

function parseConditions(conditionsJson: string | null): string[] {
  if (!conditionsJson) return [];
  try {
    const parsed = JSON.parse(conditionsJson);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function evaluateAlerts(
  reading: AirReading,
  household: Household,
  locationId: string,
  city: string,
): AlertInput[] {
  const alerts: AlertInput[] = [];
  const pm25 = reading.pm25;

  // Threshold alerts
  if (pm25 > 300) {
    alerts.push({
      householdId: household.id,
      locationId,
      type: 'THRESHOLD',
      severity: 'EMERGENCY',
      message: `HAZARDOUS air in ${city}: PM2.5 is ${pm25} µg/m³. Stay indoors, close all windows, run air purifiers.`,
      channel: 'EMAIL',
      delivered: false,
    });
  } else if (pm25 > 200) {
    alerts.push({
      householdId: household.id,
      locationId,
      type: 'THRESHOLD',
      severity: 'DANGER',
      message: `Very Unhealthy air in ${city}: PM2.5 is ${pm25} µg/m³. Avoid outdoor activity.`,
      channel: 'EMAIL',
      delivered: false,
    });
  } else if (pm25 > 150) {
    alerts.push({
      householdId: household.id,
      locationId,
      type: 'THRESHOLD',
      severity: 'WARNING',
      message: `Unhealthy air in ${city}: PM2.5 is ${pm25} µg/m³. Sensitive groups should stay indoors.`,
      channel: 'EMAIL',
      delivered: false,
    });
  }

  // Member-specific risk alerts
  for (const member of household.members.items) {
    const conditions = parseConditions(member.conditions);
    const isChild = (member.age ?? 99) < 12;
    const isElderly = (member.age ?? 0) > 65;

    const sensitiveThreshold = 100;
    const vulnerableThreshold = 150;

    const hasSensitive = conditions.includes('ASTHMA') || conditions.includes('COPD');
    const hasVulnerable =
      conditions.includes('HEART_DISEASE') || conditions.includes('PREGNANCY') || isElderly;

    if (hasSensitive && pm25 > sensitiveThreshold) {
      alerts.push({
        householdId: household.id,
        locationId,
        type: 'MEMBER_RISK',
        severity: pm25 > 200 ? 'DANGER' : 'WARNING',
        message: `${member.name} (${conditions.join(', ')}) is at risk: PM2.5 is ${pm25} µg/m³ in ${city}. Keep them indoors.`,
        channel: 'EMAIL',
        delivered: false,
      });
    }

    if ((hasVulnerable || isChild) && pm25 > vulnerableThreshold) {
      alerts.push({
        householdId: household.id,
        locationId,
        type: 'MEMBER_RISK',
        severity: pm25 > 250 ? 'DANGER' : 'WARNING',
        message: `${member.name} needs protection: PM2.5 is ${pm25} µg/m³ in ${city}.`,
        channel: 'EMAIL',
        delivered: false,
      });
    }
  }

  return alerts;
}

// ── Quiet hours check ───────────────────────────────────────────────────

function isInQuietHours(household: Household): boolean {
  const { quietHoursStart, quietHoursEnd, timezone } = household;
  if (!quietHoursStart || !quietHoursEnd) return false;

  const tz = timezone ?? 'UTC';
  let nowHour: number;
  try {
    const formatter = new Intl.DateTimeFormat('en-US', { hour: 'numeric', hour12: false, timeZone: tz });
    nowHour = parseInt(formatter.format(new Date()), 10);
  } catch {
    nowHour = new Date().getUTCHours();
  }

  const startHour = parseInt(quietHoursStart.split(':')[0], 10);
  const endHour = parseInt(quietHoursEnd.split(':')[0], 10);

  if (startHour <= endHour) {
    return nowHour >= startHour && nowHour < endHour;
  }
  // Wraps midnight (e.g. 22:00 → 07:00)
  return nowHour >= startHour || nowHour < endHour;
}

// ── Invoke sendAlert Lambda ─────────────────────────────────────────────

import { LambdaClient, InvokeCommand } from '@aws-sdk/client-lambda';

const lambda = new LambdaClient({});
const SEND_ALERT_FN = process.env.SEND_ALERT_FUNCTION_NAME ?? 'sendAlert';

async function invokeSendAlert(alert: AlertInput): Promise<void> {
  try {
    await lambda.send(
      new InvokeCommand({
        FunctionName: SEND_ALERT_FN,
        InvocationType: 'Event', // async
        Payload: Buffer.from(JSON.stringify(alert)),
      }),
    );
    console.log('Invoked sendAlert for', alert.householdId, alert.type);
  } catch (err) {
    console.error('Failed to invoke sendAlert:', err);
  }
}

// ── Handler ──────────────────────────────────────────────────────────────

export const handler: ScheduledHandler = async () => {
  console.log('pollLocations: starting hourly poll');

  // 1. Fetch all locations
  let locations: Location[] = [];
  try {
    const result = await graphql<{
      listLocations: { items: Location[] };
    }>(LIST_LOCATIONS, { limit: 1000 });
    locations = result.listLocations.items;
  } catch (err) {
    console.error('Failed to list locations:', err);
    return;
  }

  console.log(`pollLocations: processing ${locations.length} locations`);

  // 2. Group locations by household
  const householdLocations = new Map<string, Location[]>();
  for (const loc of locations) {
    const existing = householdLocations.get(loc.householdId) ?? [];
    existing.push(loc);
    householdLocations.set(loc.householdId, existing);
  }

  // 3. Process each location
  const householdCache = new Map<string, Household>();

  for (const loc of locations) {
    try {
      // Fetch air quality
      const reading = await fetchAirForLocation(loc.lat, loc.lng);
      if (!reading) {
        console.warn(`No data for location ${loc.id} (${loc.city})`);
        continue;
      }

      // Write reading
      await writeReading(loc.id, reading);

      // Get household (cached)
      let household = householdCache.get(loc.householdId);
      if (!household) {
        const result = await graphql<{ getHousehold: Household }>(
          GET_HOUSEHOLD,
          { id: loc.householdId },
        );
        household = result.getHousehold;
        if (household) householdCache.set(loc.householdId, household);
      }
      if (!household) continue;

      // Evaluate alerts
      const alerts = evaluateAlerts(reading, household, loc.id, loc.city ?? 'Unknown');
      if (alerts.length === 0) continue;

      // Check quiet hours
      if (isInQuietHours(household)) {
        console.log(`Skipping alerts for ${household.name} (quiet hours)`);
        // Still write alerts to DB, just don't deliver
        for (const alert of alerts) {
          await graphql(CREATE_ALERT, { input: alert });
        }
        continue;
      }

      // Create alerts and invoke sendAlert
      for (const alert of alerts) {
        await graphql(CREATE_ALERT, { input: { ...alert, delivered: true } });
        await invokeSendAlert(alert);
      }
    } catch (err) {
      console.error(`Error processing location ${loc.id}:`, err);
    }
  }

  console.log('pollLocations: done');
};
