import { describe, it, expect } from "vitest";
import { cigaretteEquivalent } from "../src/cigarette.js";

describe("cigaretteEquivalent", () => {
  it("22 µg/m³ ≈ 1 cigarette", () => {
    const r = cigaretteEquivalent(22);
    expect(r.cigarettes).toBe(1);
  });

  it("44 µg/m³ ≈ 2 cigarettes", () => {
    const r = cigaretteEquivalent(44);
    expect(r.cigarettes).toBe(2);
  });

  it("0 µg/m³ ≈ 0 cigarettes", () => {
    const r = cigaretteEquivalent(0);
    expect(r.cigarettes).toBe(0);
    expect(r.description).toContain("Negligible");
  });

  it("1 µg/m³ ≈ < 0.1 cigarette", () => {
    const r = cigaretteEquivalent(1);
    expect(r.cigarettes).toBeLessThan(0.1);
    expect(r.description).toContain("Negligible");
  });

  it("110 µg/m³ ≈ 5 cigarettes", () => {
    const r = cigaretteEquivalent(110);
    expect(r.cigarettes).toBe(5);
    expect(r.description).toContain("Very unhealthy");
  });

  it("220 µg/m³ ≈ 10 cigarettes", () => {
    const r = cigaretteEquivalent(220);
    expect(r.cigarettes).toBe(10);
    expect(r.description).toContain("Severe");
  });

  it("rounds to 1 decimal", () => {
    const r = cigaretteEquivalent(33);
    expect(r.cigarettes).toBe(1.5);
  });

  it("rejects negative", () => {
    expect(() => cigaretteEquivalent(-1)).toThrow();
  });

  it("description mentions cigarettes for 1+ cig", () => {
    const r = cigaretteEquivalent(50);
    expect(r.description).toContain("cigarettes per day");
  });
});
