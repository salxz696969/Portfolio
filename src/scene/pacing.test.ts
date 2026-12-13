import { describe, expect, it } from "vitest";
import { capTarget, entryStop, flingTarget, leadAt, leadForSpeed, limitAt, stepTarget, zoneAt } from "./pacing";

const zones = [
  { stops: [1000, 2000, 3000], from: 800, to: 3200, lead: 200, slowWidth: 0, stopLead: 200 },
  { stops: [5000, 5500, 7000], from: 4500, to: 7000, lead: 100, slowWidth: 0, stopLead: 100 },
];
const slowZone = { stops: [1000, 2000], from: 800, to: 2200, lead: 200, slowWidth: 300, stopLead: 50 };

describe("zoneAt", () => {
  it("finds the zone round a scroll offset, edges included", () => {
    expect(zoneAt(zones, 1000)).toBe(zones[0]);
    expect(zoneAt(zones, 2500)).toBe(zones[0]);
    expect(zoneAt(zones, 7000)).toBe(zones[1]);
  });

  it("is null between and outside zones", () => {
    expect(zoneAt(zones, 4000)).toBeNull();
    expect(zoneAt(zones, 0)).toBeNull();
    expect(zoneAt(zones, 8000)).toBeNull();
  });
});

describe("limitAt", () => {
  it("covers the stretch before the first stop and after the last", () => {
    expect(limitAt(zones, 850)).toBe(zones[0]);
    expect(limitAt(zones, 3150)).toBe(zones[0]);
    expect(limitAt(zones, 4600)).toBe(zones[1]);
    expect(limitAt(zones, 4000)).toBeNull();
  });
});

describe("stepTarget", () => {
  it("finds the next stop either way", () => {
    expect(stepTarget(zones, 1000, 1)).toBe(2000);
    expect(stepTarget(zones, 2500, 1)).toBe(3000);
    expect(stepTarget(zones, 2500, -1)).toBe(2000);
    expect(stepTarget(zones, 2000, -1)).toBe(1000);
  });

  it("is null at a zone's end and between zones", () => {
    expect(stepTarget(zones, 3000, 1)).toBeNull();
    expect(stepTarget(zones, 1000, -1)).toBeNull();
    expect(stepTarget(zones, 4000, 1)).toBeNull();
  });
});

describe("entryStop", () => {
  it("finds the edge of the zone a move enters", () => {
    expect(entryStop(zones, 4000, 6000)).toBe(5000);
    expect(entryStop(zones, 4000, 2500)).toBe(3000);
    expect(entryStop(zones, 0, 9000)).toBe(1000);
  });

  it("is null when no zone is entered or the move starts inside one", () => {
    expect(entryStop(zones, 3500, 4500)).toBeNull();
    expect(entryStop(zones, 2500, 6000)).toBeNull();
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

describe("flingTarget", () => {
  it("carries a flick at most to the next stop", () => {
    expect(flingTarget(zones, 1200, 2800)).toBe(2000);
    expect(flingTarget(zones, 1200, 1500)).toBe(1500);
    expect(flingTarget(zones, 2800, 500)).toBe(2000);
  });

  it("stops a flick from between zones at the zone's edge", () => {
    expect(flingTarget(zones, 4000, 6500)).toBe(5000);
  });
});
