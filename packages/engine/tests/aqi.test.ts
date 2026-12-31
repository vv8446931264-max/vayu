import { describe, it, expect } from "vitest";
import { computeAqi, detectAqiStandard } from "../src/aqi.js";

describe("computeAqi", () => {
  describe("US EPA", () => {
    it("returns Good for clean air", () => {
      const r = computeAqi({ pm25: 5 }, "us-epa");
      expect(r.aqi).toBeLessThanOrEqual(50);
      expect(r.category).toBe("Good");
      expect(r.dominantPollutant).toBe("pm25");
      expect(r.standard).toBe("us-epa");
    });

    it("returns Moderate for pm25=25", () => {
      const r = computeAqi({ pm25: 25 }, "us-epa");
      expect(r.aqi).toBeGreaterThan(50);
      expect(r.aqi).toBeLessThanOrEqual(100);
      expect(r.category).toBe("Moderate");
    });

    it("returns Unhealthy for pm25=100", () => {
      const r = computeAqi({ pm25: 100 }, "us-epa");
      expect(r.aqi).toBeGreaterThan(150);
      expect(r.category).toBe("Unhealthy");
    });

    it("returns Hazardous for pm25=400", () => {
      const r = computeAqi({ pm25: 400 }, "us-epa");
      expect(r.aqi).toBeGreaterThan(400);
      expect(r.category).toBe("Hazardous");
    });

    it("clamps at 0 for zero concentration", () => {
      const r = computeAqi({ pm25: 0 }, "us-epa");
      expect(r.aqi).toBe(0);
    });

    it("caps at 500 for extreme values", () => {
      const r = computeAqi({ pm25: 999 }, "us-epa");
      expect(r.aqi).toBe(500);
    });

    it("picks dominant pollutant correctly", () => {
      const r = computeAqi({ pm25: 5, pm10: 300 }, "us-epa");
      expect(r.dominantPollutant).toBe("pm10");
    });

    it("handles O3", () => {
      const r = computeAqi({ o3: 0.09 }, "us-epa");
      expect(r.aqi).toBeGreaterThan(100);
    });
  });

  describe("India CPCB", () => {
    it("returns Good for pm25=10", () => {
      const r = computeAqi({ pm25: 10 }, "india-cpcb");
      expect(r.aqi).toBeLessThanOrEqual(50);
      expect(r.category).toBe("Good");
    });

    it("returns Severe for pm25=350", () => {
      const r = computeAqi({ pm25: 350 }, "india-cpcb");
      expect(r.aqi).toBeGreaterThan(400);
    });

    it("returns Poor for pm25=100", () => {
      const r = computeAqi({ pm25: 100 }, "india-cpcb");
      expect(r.aqi).toBeGreaterThan(200);
      expect(r.aqi).toBeLessThanOrEqual(300);
      expect(r.category).toBe("Poor");
    });
  });

  describe("Europe EEA", () => {
    it("returns Good for pm25=5", () => {
      const r = computeAqi({ pm25: 5 }, "europe-eea");
      expect(r.aqi).toBe(1);
      expect(r.category).toBe("Good");
    });

    it("returns Poor for pm25=40", () => {
      const r = computeAqi({ pm25: 40 }, "europe-eea");
      expect(r.aqi).toBeGreaterThanOrEqual(3);
      expect(r.aqi).toBeLessThanOrEqual(4);
    });

    it("returns Very Poor for pm25=60", () => {
      const r = computeAqi({ pm25: 60 }, "europe-eea");
      expect(r.aqi).toBeGreaterThanOrEqual(4);
    });
  });

  describe("China MEE", () => {
    it("returns Excellent for pm25=10", () => {
      const r = computeAqi({ pm25: 10 }, "china-mee");
      expect(r.aqi).toBeLessThanOrEqual(50);
      expect(r.category).toBe("Excellent");
    });

    it("returns Heavily Polluted for pm25=200", () => {
      const r = computeAqi({ pm25: 200 }, "china-mee");
      expect(r.aqi).toBeGreaterThan(200);
    });
  });

  describe("validation", () => {
    it("rejects negative pm25", () => {
      expect(() => computeAqi({ pm25: -10 }, "us-epa")).toThrow();
    });

    it("rejects invalid standard", () => {
      expect(() => computeAqi({ pm25: 10 }, "invalid" as any)).toThrow();
    });

    it("handles all undefined pollutants", () => {
      const r = computeAqi({}, "us-epa");
      expect(r.aqi).toBe(0);
    });
  });
});

describe("detectAqiStandard", () => {
  it("returns india-cpcb for IN", () => {
    expect(detectAqiStandard("IN")).toBe("india-cpcb");
  });

  it("returns us-epa for US", () => {
    expect(detectAqiStandard("US")).toBe("us-epa");
  });

  it("returns europe-eea for DE", () => {
    expect(detectAqiStandard("DE")).toBe("europe-eea");
  });

  it("returns europe-eea for GB", () => {
    expect(detectAqiStandard("GB")).toBe("europe-eea");
  });

  it("returns china-mee for CN", () => {
    expect(detectAqiStandard("CN")).toBe("china-mee");
  });

  it("defaults to us-epa for unknown", () => {
    expect(detectAqiStandard("ZZ")).toBe("us-epa");
  });

  it("is case insensitive", () => {
    expect(detectAqiStandard("in")).toBe("india-cpcb");
  });
});
