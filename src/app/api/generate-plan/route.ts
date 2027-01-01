import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  computeAqi,
  detectAqiStandard,
  computeIndoorPm25,
  assessRisk,
  findBestWindow,
  findWorstWindow,
} from '@vayu/engine';

// TODO: Replace with Bedrock generatePlan for personalized narration

const PlanRequestSchema = z.object({
  pm25: z.number().min(0).max(2000).default(150),
  pm10: z.number().min(0).max(2000).default(80),
  temperature: z.number().min(-60).max(60).default(15),
  humidity: z.number().min(0).max(100).default(60),
  windSpeed: z.number().min(0).max(200).default(2),
  countryCode: z.string().min(2).max(3).default('US'),
  memberConditions: z.array(
    z.enum(['ASTHMA', 'HEART', 'PREGNANCY', 'CHILD', 'ELDERLY', 'NONE']),
  ).default([]),
  hasPurifier: z.boolean().default(false),
  purifierCadr: z.number().min(0).max(1500).optional(),
  cookingFuel: z.enum(['lpg', 'biomass', 'kerosene', 'electric']).default('lpg'),
  roomSizeSqm: z.number().min(1).max(500).default(20),
  hourlyPm25: z.array(z.number().min(0).max(2000)).max(168).optional(),
});

export async function POST(request: Request) {
  try {
    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
    }

    const parsed = PlanRequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.flatten().fieldErrors },
        { status: 400 },
      );
    }

    const {
      pm25,
      pm10,
      temperature,
      humidity,
      windSpeed,
      countryCode,
      memberConditions,
      hasPurifier,
      purifierCadr,
      cookingFuel,
      roomSizeSqm,
      hourlyPm25,
    } = parsed.data;

    const standard = detectAqiStandard(countryCode);
    const aqi = computeAqi({ pm25, pm10 }, standard);

    const indoor = computeIndoorPm25({
      outdoorPm25: pm25,
      roomSizeSqm,
      windowsOpen: false,
      purifierCadr: hasPurifier ? (purifierCadr ?? 300) : undefined,
      cookingFuel,
      isCookingNow: false,
    });

    const risk = assessRisk(aqi.aqi, memberConditions as Parameters<typeof assessRisk>[1]);

    const hours =
      hourlyPm25 ??
      Array.from({ length: 24 }, (_, i) =>
        Math.max(5, pm25 + Math.sin(((i - 14) * Math.PI) / 12) * pm25 * 0.3),
      );
    const bestWindow = findBestWindow(hours, 2);
    const worstWindow = findWorstWindow(hours, 2);

    const indoorTips: string[] = [];
    if (!hasPurifier) {
      indoorTips.push(
        'Install a HEPA air purifier (CADR 300+) — this is the single most effective indoor measure',
      );
    }
    if (cookingFuel === 'biomass' || cookingFuel === 'kerosene') {
      indoorTips.push(`Switch from ${cookingFuel} to LPG or electric cooking to reduce indoor PM2.5 by 40-60%`);
    }
    indoorTips.push('Keep windows closed during peak pollution hours (6-10 AM, 7-10 PM)');
    indoorTips.push('Run kitchen exhaust fan while cooking and for 15 minutes after');
    indoorTips.push('Use damp mopping instead of dry sweeping to avoid resuspending particles');
    if (humidity > 70) {
      indoorTips.push('High humidity traps pollutants — a dehumidifier can help if available');
    }
    if (temperature < 10) {
      indoorTips.push('Cold weather causes temperature inversion — seal door/window gaps with weather stripping');
    }

    const recommendations: string[] = [];
    if (risk.shouldStayIndoor) {
      recommendations.push('Stay indoors as much as possible today');
    }
    if (bestWindow) {
      recommendations.push(
        `If you must go out, the best window is ${bestWindow.startHour}:00–${bestWindow.endHour + 1}:00`,
      );
    }
    if (memberConditions.some((c) => ['ASTHMA', 'COPD', 'HEART_DISEASE'].includes(c))) {
      recommendations.push('Keep emergency medications accessible and monitor symptoms closely');
    }
    recommendations.push(
      aqi.aqi > 200
        ? 'Wear an N95 mask for any outdoor exposure'
        : aqi.aqi > 100
          ? 'Consider wearing an N95 mask during outdoor activities'
          : 'Air quality is manageable — normal outdoor activities are fine',
    );

    return NextResponse.json({
      aqi,
      indoor,
      risk,
      outdoorSchedule: {
        bestWindow: bestWindow
          ? `${bestWindow.startHour}:00–${bestWindow.endHour + 1}:00`
          : 'No safe window today',
        worstWindow: worstWindow
          ? `${worstWindow.startHour}:00–${worstWindow.endHour + 1}:00`
          : null,
        bestPm25: bestWindow?.avgPm25 ?? null,
        worstPm25: worstWindow?.avgPm25 ?? null,
      },
      indoorTips,
      recommendations,
      weather: { temperature, humidity, windSpeed },
      generatedAt: new Date().toISOString(),
    });
  } catch {
    return NextResponse.json({ error: 'Failed to generate plan' }, { status: 500 });
  }
}
