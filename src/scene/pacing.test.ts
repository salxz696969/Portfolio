import { describe, expect, it } from "vitest";
import { capTarget, leadAt, leadForSpeed, limitAt, soften } from "./pacing";

const zones = [
  { stops: [1000, 2000, 3000], from: 800, to: 3200, lead: 200, slowWidth: 0, stopLead: 200, pinned: null },
  { stops: [5000, 5500, 7000], from: 4500, to: 7000, lead: 100, slowWidth: 0, stopLead: 100, pinned: null },
];
const slowZone = { stops: [1000, 2000], from: 800, to: 2200, lead: 200, slowWidth: 300, stopLead: 50, pinned: null };

describe("limitAt", () => {
  it("covers the stretch before the first stop and after the last", () => {
    expect(limitAt(zones, 850)).toBe(zones[0]);
    expect(limitAt(zones, 3150)).toBe(zones[0]);
    expect(limitAt(zones, 4600)).toBe(zones[1]);
    expect(limitAt(zones, 4000)).toBeNull();
  });
});

describe("leadForSpeed", () => {
  it("is the lead Lenis closes at the given speed", () => {
    // A tenth a frame at 60 fps: six leads a second.
    expect(leadForSpeed(1, 900, 0.1)).toBe(150);
  });
});

describe("leadAt", () => {
  it("tightens the limit near each stop", () => {
    expect(leadAt(slowZone, 1000)).toBe(50);
    expect(leadAt(slowZone, 2000)).toBe(50);
    expect(leadAt(slowZone, 1150)).toBeGreaterThan(50);
    expect(leadAt(slowZone, 1150)).toBeLessThan(200);
    expect(leadAt(slowZone, 1500)).toBe(200);
  });

  it("is the full lead without a slowdown", () => {
    expect(leadAt(zones[0]!, 1000)).toBe(200);
  });
});

describe("soften", () => {
  it("leaves what is within the limit alone", () => {
    expect(soften(80, 100, 0.35)).toBe(80);
    expect(soften(-100, 100, 0.35)).toBe(-100);
  });

  it("counts only part of what is over it, either way, and never stops rising", () => {
    expect(soften(300, 100, 0.5)).toBe(200);
    expect(soften(-300, 100, 0.5)).toBe(-200);
    expect(soften(400, 100, 0.35)).toBeGreaterThan(soften(300, 100, 0.35));
  });

  it("is no limit at all at full give, or with none set", () => {
    expect(soften(300, 100, 1)).toBe(300);
    expect(soften(300, Infinity, 0.35)).toBe(300);
  });
});

describe("capTarget", () => {
  it("keeps the target within the zone's lead of the page", () => {
    expect(capTarget(zones, 1200, 5000)).toBe(1400);
    expect(capTarget(zones, 1200, 0)).toBe(1000);
    expect(capTarget(zones, 1200, 1300)).toBe(1300);
    expect(capTarget(zones, 5100, 9000)).toBe(5200);
  });

  it("holds the target closer on a stop", () => {
    expect(capTarget([slowZone], 1000, 5000)).toBe(1050);
    expect(capTarget([slowZone], 1500, 5000)).toBe(1700);
  });

  it("applies the limit as the section comes into view, before the first stop", () => {
    expect(capTarget(zones, 900, 5000)).toBe(1100);
  });

  it("is free between zones but slows a scroll arriving at one", () => {
    expect(capTarget(zones, 3500, 4200)).toBe(4200);
    expect(capTarget(zones, 4000, 9000)).toBe(4600);
    expect(capTarget(zones, 0, 9000)).toBe(1000);
    expect(capTarget(zones, 4000, 0)).toBe(3000);
  });
});
