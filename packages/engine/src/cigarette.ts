import { z } from "zod";

const round1 = (n: number): number => Math.round(n * 10) / 10;

const PM25_PER_CIGARETTE = 22;

export interface CigaretteResult {
  cigarettes: number;
  description: string;
}

export function cigaretteEquivalent(pm25_24h_avg: number): CigaretteResult {
  z.number().min(0).parse(pm25_24h_avg);

  const cigarettes = round1(pm25_24h_avg / PM25_PER_CIGARETTE);

  let description: string;
  if (cigarettes < 0.1) {
    description = "Negligible — equivalent to less than a puff.";
  } else if (cigarettes < 1) {
    description = `Breathing this air is like smoking ${cigarettes} cigarettes per day.`;
  } else if (cigarettes < 5) {
    description = `Breathing this air is like smoking ${cigarettes} cigarettes per day. Unhealthy.`;
  } else if (cigarettes < 10) {
    description = `Breathing this air is like smoking ${cigarettes} cigarettes per day. Very unhealthy.`;
  } else {
    description = `Breathing this air is like smoking ${cigarettes} cigarettes per day. Severe health risk.`;
  }

  return { cigarettes, description };
}
