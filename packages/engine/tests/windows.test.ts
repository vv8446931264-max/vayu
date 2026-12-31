import { describe, it, expect } from "vitest";
import { findBestWindow, findWorstWindow } from "../src/windows.js";

describe("findBestWindow", () => {
  const hourly = [
    100, 90, 80, 70, 60, 50, 40, 30, 20, 10, 15, 25,
    35, 45, 55, 65, 75, 85, 95, 105, 110, 120, 130, 140,
  ];

  it("finds the 2h window with lowest avg", () => {
    const w = findBestWindow(hourly, 2);
    // hourly[9]=10, hourly[10]=15 → avg 12.5 (best 2h)
    expect(w.startHour).toBe(9);
    expect(w.endHour).toBe(10);
    expect(w.avgPm25).toBe(12.5);
  });

  it("finds the best 4h window", () => {
    const w = findBestWindow(hourly, 4);
    expect(w.avgPm25).toBeLessThanOrEqual(20);
  });

  it("percentBetterThanDay is positive for best window", () => {
    const w = findBestWindow(hourly, 2);
    expect(w.percentBetterThanDay).toBeGreaterThan(0);
  });

  it("handles all-same values", () => {
    const flat = Array(24).fill(50);
    const w = findBestWindow(flat, 2);
    expect(w.avgPm25).toBe(50);
    expect(w.percentBetterThanDay).toBe(0);
  });

  it("handles single-element array", () => {
    const w = findBestWindow([42], 1);
    expect(w.avgPm25).toBe(42);
    expect(w.startHour).toBe(0);
    expect(w.endHour).toBe(0);
  });

  it("window larger than array uses full array", () => {
    const w = findBestWindow([10, 20, 30], 10);
    expect(w.avgPm25).toBe(20);
  });

  it("rejects empty array", () => {
    expect(() => findBestWindow([], 2)).toThrow();
  });

  it("rejects window hours < 1", () => {
    expect(() => findBestWindow([10, 20], 0)).toThrow();
  });
});

describe("findWorstWindow", () => {
  const hourly = [
    100, 90, 80, 70, 60, 50, 40, 30, 20, 10, 15, 25,
    35, 45, 55, 65, 75, 85, 95, 105, 110, 120, 130, 140,
  ];

  it("finds the 2h window with highest avg", () => {
    const w = findWorstWindow(hourly, 2);
    expect(w.startHour).toBe(22);
    expect(w.endHour).toBe(23);
    expect(w.avgPm25).toBe(135);
  });

  it("percentBetterThanDay is negative for worst window", () => {
    const w = findWorstWindow(hourly, 2);
    expect(w.percentBetterThanDay).toBeLessThan(0);
  });

  it("handles spiky data", () => {
    const spike = Array(24).fill(10);
    spike[12] = 500;
    spike[13] = 400;
    const w = findWorstWindow(spike, 2);
    expect(w.startHour).toBe(12);
    expect(w.avgPm25).toBe(450);
  });
});
