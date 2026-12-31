import { NextResponse } from 'next/server';
import {
  computeAqi,
  detectAqiStandard,
  computeIndoorPm25,
  assessRisk,
  findBestWindow,
  findWorstWindow,
} from '@vayu/engine';

// TODO: Replace with Bedrock generatePlan for personalized narration

interface PlanRequest {
  pm25: number;
  pm10: number;
  temperature: number;
  humidity: number;
  windSpeed: number;
  countryCode: string;
  memberConditions: Array<"ASTHMA" | "HEART" | "PREGNANCY" | "CHILD" | "ELDERLY" | "NONE">;
  hasPurifier: boolean;
  purifierCadr?: number;
  cookingFuel: 'lpg' | 'biomass' | 'kerosene' | 'electric';
  roomSizeSqm: number;
  hourlyPm25?: number[];
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as PlanRequest;
    const {
      pm25 = 150,
      pm10 = 80,
      temperature = 15,
      humidity = 60,
      windSpeed = 2,
      countryCode = 'US',
      memberConditions = [],
      hasPurifier = false,
      purifierCadr,
      cookingFuel = 'lpg',
      roomSizeSqm = 20,
      hourlyPm25,
    } = body;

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
