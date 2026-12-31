import { describe, it, expect } from "vitest";
import { assessRisk } from "../src/risk.js";

describe("assessRisk", () => {
  describe("no conditions", () => {
    it("LOW at AQI 30", () => {
      expect(assessRisk(30, ["NONE"]).level).toBe("LOW");
    });

    it("LOW at AQI 80", () => {
      expect(assessRisk(80, ["NONE"]).level).toBe("LOW");
    });

    it("MODERATE at AQI 120", () => {
      expect(assessRisk(120, ["NONE"]).level).toBe("MODERATE");
    });

    it("HIGH at AQI 180", () => {
      expect(assessRisk(180, ["NONE"]).level).toBe("HIGH");
    });

    it("VERY_HIGH at AQI 250", () => {
      expect(assessRisk(250, ["NONE"]).level).toBe("VERY_HIGH");
    });

    it("SEVERE at AQI 350", () => {
      expect(assessRisk(350, ["NONE"]).level).toBe("SEVERE");
    });
  });

  describe("asthma", () => {
    it("MODERATE at AQI 80", () => {
      expect(assessRisk(80, ["ASTHMA"]).level).toBe("MODERATE");
    });

    it("HIGH at AQI 120", () => {
      expect(assessRisk(120, ["ASTHMA"]).level).toBe("HIGH");
    });

    it("VERY_HIGH at AQI 180", () => {
      expect(assessRisk(180, ["ASTHMA"]).level).toBe("VERY_HIGH");
    });

    it("SEVERE at AQI 250", () => {
      expect(assessRisk(250, ["ASTHMA"]).level).toBe("SEVERE");
    });
  });

  describe("child", () => {
    it("MODERATE at AQI 80", () => {
      expect(assessRisk(80, ["CHILD"]).level).toBe("MODERATE");
    });

    it("HIGH at AQI 130", () => {
      expect(assessRisk(130, ["CHILD"]).level).toBe("HIGH");
    });
  });

  describe("multiple conditions (worst wins)", () => {
    it("ASTHMA + CHILD at AQI 80 → MODERATE", () => {
      expect(assessRisk(80, ["ASTHMA", "CHILD"]).level).toBe("MODERATE");
    });

    it("HEART + ASTHMA at AQI 120 → HIGH (asthma worse)", () => {
      const r = assessRisk(120, ["HEART", "ASTHMA"]);
      expect(r.level).toBe("HIGH");
    });
  });

  describe("empty conditions treated as NONE", () => {
    it("empty array at AQI 50 → LOW", () => {
      expect(assessRisk(50, []).level).toBe("LOW");
    });
  });

  describe("shouldStayIndoor", () => {
    it("false at LOW", () => {
      expect(assessRisk(30, []).shouldStayIndoor).toBe(false);
    });

    it("false at MODERATE", () => {
      expect(assessRisk(80, ["ASTHMA"]).shouldStayIndoor).toBe(false);
    });

    it("true at HIGH", () => {
      expect(assessRisk(130, ["ASTHMA"]).shouldStayIndoor).toBe(true);
    });

    it("true at SEVERE", () => {
      expect(assessRisk(350, []).shouldStayIndoor).toBe(true);
    });
  });

  describe("maxOutdoorMinutes", () => {
    it("480 at LOW", () => {
      expect(assessRisk(30, []).maxOutdoorMinutes).toBe(480);
    });

    it("0 at SEVERE", () => {
      expect(assessRisk(350, []).maxOutdoorMinutes).toBe(0);
    });

    it("15 at VERY_HIGH", () => {
      expect(assessRisk(180, ["ASTHMA"]).maxOutdoorMinutes).toBe(15);
    });
  });

  describe("validation", () => {
    it("rejects negative AQI", () => {
      expect(() => assessRisk(-1, [])).toThrow();
    });

    it("rejects invalid condition", () => {
      expect(() => assessRisk(50, ["INVALID" as any])).toThrow();
    });
  });

  describe("boundary AQI values", () => {
    it("AQI 0 → LOW", () => {
      expect(assessRisk(0, []).level).toBe("LOW");
    });

    it("AQI 50 → LOW (top of band)", () => {
      expect(assessRisk(50, []).level).toBe("LOW");
    });

    it("AQI 51 → LOW for NONE (next band)", () => {
      expect(assessRisk(51, []).level).toBe("LOW");
    });

    it("AQI 100 → LOW for NONE", () => {
      expect(assessRisk(100, []).level).toBe("LOW");
    });

    it("AQI 101 → MODERATE for NONE", () => {
      expect(assessRisk(101, []).level).toBe("MODERATE");
    });

    it("AQI 300 → VERY_HIGH for NONE", () => {
      expect(assessRisk(300, []).level).toBe("VERY_HIGH");
    });

    it("AQI 301 → SEVERE for NONE", () => {
      expect(assessRisk(301, []).level).toBe("SEVERE");
    });
  });

  describe("pregnancy", () => {
    it("MODERATE at AQI 80", () => {
      expect(assessRisk(80, ["PREGNANCY"]).level).toBe("MODERATE");
    });

    it("SEVERE at AQI 250", () => {
      expect(assessRisk(250, ["PREGNANCY"]).level).toBe("SEVERE");
    });
  });

  describe("elderly", () => {
    it("MODERATE at AQI 80", () => {
      expect(assessRisk(80, ["ELDERLY"]).level).toBe("MODERATE");
    });

    it("HIGH at AQI 130", () => {
      expect(assessRisk(130, ["ELDERLY"]).level).toBe("HIGH");
    });
  });
});
