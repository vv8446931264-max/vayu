import { describe, it, expect } from "vitest";
import { detectSmogTrap } from "../src/smog-trap.js";

describe("detectSmogTrap", () => {
  it("detects trap: calm, humid, cold", () => {
    const r = detectSmogTrap({
      temperatureC: 3,
      windSpeedMs: 0.5,
      humidityPercent: 90,
    });
    expect(r.isTrapped).toBe(true);
    expect(r.confidence).toBeGreaterThanOrEqual(80);
    expect(r.explanation).toContain("Smog trap likely");
  });

  it("no trap: windy and dry", () => {
    const r = detectSmogTrap({
      temperatureC: 25,
      windSpeedMs: 10,
      humidityPercent: 30,
    });
    expect(r.isTrapped).toBe(false);
    expect(r.confidence).toBeLessThan(50);
  });

  it("borderline: calm but warm and dry", () => {
    const r = detectSmogTrap({
      temperatureC: 25,
      windSpeedMs: 1.5,
      humidityPercent: 50,
    });
    expect(r.isTrapped).toBe(false);
  });

  it("high pressure adds confidence", () => {
    const without = detectSmogTrap({
      temperatureC: 10,
      windSpeedMs: 1.5,
      humidityPercent: 75,
    });
    const withPressure = detectSmogTrap({
      temperatureC: 10,
      windSpeedMs: 1.5,
      humidityPercent: 75,
      pressureHpa: 1030,
    });
    expect(withPressure.confidence).toBeGreaterThan(without.confidence);
  });

  it("confidence never exceeds 100", () => {
    const r = detectSmogTrap({
      temperatureC: 0,
      windSpeedMs: 0,
      humidityPercent: 100,
      pressureHpa: 1040,
    });
    expect(r.confidence).toBeLessThanOrEqual(100);
  });

  it("very cold + very calm → trapped", () => {
    const r = detectSmogTrap({
      temperatureC: 2,
      windSpeedMs: 0.3,
      humidityPercent: 80,
    });
    expect(r.isTrapped).toBe(true);
  });

  it("validates input with Zod", () => {
    expect(() =>
      detectSmogTrap({
        temperatureC: 10,
        windSpeedMs: -1,
        humidityPercent: 50,
      }),
    ).toThrow();
  });

  it("rejects humidity > 100", () => {
    expect(() =>
      detectSmogTrap({
        temperatureC: 10,
        windSpeedMs: 1,
        humidityPercent: 150,
      }),
    ).toThrow();
  });
});
