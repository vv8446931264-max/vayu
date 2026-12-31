import { z } from "zod";
import { cigaretteEquivalent } from "./cigarette.js";

export const CookingFuel = z.enum(["lpg", "biomass", "kerosene", "electric", "none"]);
export type CookingFuel = z.infer<typeof CookingFuel>;

export const IndoorParamsSchema = z.object({
  outdoorPm25: z.number().min(0),
  roomSizeSqm: z.number().min(1),
  ceilingHeightM: z.number().min(1).default(2.7),
  purifierCadr: z.number().min(0).default(0),
  windowsOpen: z.boolean().default(false),
  cookingFuel: CookingFuel.default("none"),
  isCookingNow: z.boolean().default(false),
});
export type IndoorParams = z.input<typeof IndoorParamsSchema>;

export interface IndoorResult {
  indoorPm25: number;
  reductionPercent: number;
  cigaretteEquiv: number;
  cookingContribution: number;
  recommendations: string[];
}

const round1 = (n: number): number => Math.round(n * 10) / 10;

const COOKING_PM25: Record<CookingFuel, number> = {
  lpg: 15,
  biomass: 200,
  kerosene: 50,
  electric: 0,
  none: 0,
};

export function computeIndoorPm25(params: IndoorParams): IndoorResult {
  const p = IndoorParamsSchema.parse(params);

  const P = p.windowsOpen ? 1.0 : 0.5;
  const a = p.windowsOpen ? 5.0 : 0.5;
  const k = 0.1;
  const V = p.roomSizeSqm * p.ceilingHeightM;
  const CADR = p.purifierCadr;

  const basePm25 = (P * a * p.outdoorPm25) / (a + k + CADR / V);
  const cookingAdd = p.isCookingNow ? COOKING_PM25[p.cookingFuel] : 0;
  const indoorPm25 = round1(Math.max(0, basePm25 + cookingAdd));

  const reductionPercent =
    p.outdoorPm25 > 0
      ? round1(((p.outdoorPm25 - indoorPm25) / p.outdoorPm25) * 100)
      : 0;

  const cig = cigaretteEquivalent(indoorPm25);

  const recommendations: string[] = [];

  if (p.windowsOpen && p.outdoorPm25 > 50) {
    recommendations.push("Close windows — outdoor PM2.5 is elevated.");
  }
  if (CADR === 0 && indoorPm25 > 35) {
    recommendations.push("Consider an air purifier to reduce indoor PM2.5.");
  }
  if (p.cookingFuel === "biomass") {
    recommendations.push("Switch from biomass to LPG or electric to cut cooking emissions by 90%+.");
  }
  if (p.cookingFuel === "kerosene") {
    recommendations.push("Switch from kerosene to LPG or electric to cut cooking emissions.");
  }
  if (CADR > 0 && indoorPm25 > 50) {
    recommendations.push("Your purifier helps, but a higher-CADR model would reduce PM2.5 further.");
  }

  return {
    indoorPm25,
    reductionPercent,
    cigaretteEquiv: cig.cigarettes,
    cookingContribution: round1(cookingAdd),
    recommendations,
  };
}
