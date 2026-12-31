import { describe, it, expect } from "vitest";
import { computeIndoorPm25 } from "../src/indoor.js";

describe("computeIndoorPm25", () => {
  it("reduces PM2.5 with closed windows and no purifier", () => {
    const r = computeIndoorPm25({ outdoorPm25: 200, roomSizeSqm: 20 });
    expect(r.indoorPm25).toBeLessThan(200);
    expect(r.reductionPercent).toBeGreaterThan(0);
  });

  it("indoor ≈ outdoor with open windows", () => {
    const r = computeIndoorPm25({
      outdoorPm25: 100,
      roomSizeSqm: 20,
      windowsOpen: true,
    });
    // Open windows: P=1, a=5, so C_in = (1*5*100)/(5+0.1+0) ≈ 98
    expect(r.indoorPm25).toBeGreaterThan(90);
  });

  it("purifier reduces indoor PM2.5 significantly", () => {
    const noPurifier = computeIndoorPm25({ outdoorPm25: 200, roomSizeSqm: 20 });
    const withPurifier = computeIndoorPm25({
      outdoorPm25: 200,
      roomSizeSqm: 20,
      purifierCadr: 300,
    });
    expect(withPurifier.indoorPm25).toBeLessThan(noPurifier.indoorPm25);
  });

  it("high CADR purifier dramatically reduces PM2.5", () => {
    const r = computeIndoorPm25({
      outdoorPm25: 300,
      roomSizeSqm: 20,
      purifierCadr: 500,
    });
    expect(r.reductionPercent).toBeGreaterThan(70);
  });

  it("adds biomass cooking contribution", () => {
    const base = computeIndoorPm25({ outdoorPm25: 50, roomSizeSqm: 20 });
    const cooking = computeIndoorPm25({
      outdoorPm25: 50,
      roomSizeSqm: 20,
      cookingFuel: "biomass",
      isCookingNow: true,
    });
    expect(cooking.indoorPm25).toBe(base.indoorPm25 + 200);
    expect(cooking.cookingContribution).toBe(200);
  });

  it("adds LPG cooking contribution", () => {
    const base = computeIndoorPm25({ outdoorPm25: 50, roomSizeSqm: 20 });
    const cooking = computeIndoorPm25({
      outdoorPm25: 50,
      roomSizeSqm: 20,
      cookingFuel: "lpg",
      isCookingNow: true,
    });
    expect(cooking.cookingContribution).toBe(15);
    expect(cooking.indoorPm25).toBe(base.indoorPm25 + 15);
  });

  it("electric adds no contribution", () => {
    const cooking = computeIndoorPm25({
      outdoorPm25: 50,
      roomSizeSqm: 20,
      cookingFuel: "electric",
      isCookingNow: true,
    });
    expect(cooking.cookingContribution).toBe(0);
  });

  it("no contribution when not cooking", () => {
    const r = computeIndoorPm25({
      outdoorPm25: 50,
      roomSizeSqm: 20,
      cookingFuel: "biomass",
      isCookingNow: false,
    });
    expect(r.cookingContribution).toBe(0);
  });

  it("gives cigarette equivalence", () => {
    const r = computeIndoorPm25({ outdoorPm25: 200, roomSizeSqm: 20 });
    expect(r.cigaretteEquiv).toBeGreaterThan(0);
  });

  it("recommends closing windows when outdoor is bad", () => {
    const r = computeIndoorPm25({
      outdoorPm25: 200,
      roomSizeSqm: 20,
      windowsOpen: true,
    });
    expect(r.recommendations).toContain(
      "Close windows — outdoor PM2.5 is elevated.",
    );
  });

  it("recommends purifier when indoor is high", () => {
    const r = computeIndoorPm25({ outdoorPm25: 300, roomSizeSqm: 20 });
    expect(r.recommendations.some((rec) => rec.includes("air purifier"))).toBe(true);
  });

  it("recommends switching from biomass", () => {
    const r = computeIndoorPm25({
      outdoorPm25: 50,
      roomSizeSqm: 20,
      cookingFuel: "biomass",
      isCookingNow: true,
    });
    expect(r.recommendations.some((rec) => rec.includes("biomass"))).toBe(true);
  });

  it("never returns negative", () => {
    const r = computeIndoorPm25({ outdoorPm25: 0, roomSizeSqm: 20 });
    expect(r.indoorPm25).toBe(0);
    expect(r.reductionPercent).toBe(0);
  });

  it("rejects negative outdoor PM2.5", () => {
    expect(() =>
      computeIndoorPm25({ outdoorPm25: -1, roomSizeSqm: 20 }),
    ).toThrow();
  });

  it("rejects room size < 1", () => {
    expect(() =>
      computeIndoorPm25({ outdoorPm25: 50, roomSizeSqm: 0 }),
    ).toThrow();
  });
});
