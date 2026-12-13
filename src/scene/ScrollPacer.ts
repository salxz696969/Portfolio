import type Lenis from "lenis";
import type { VirtualScrollData } from "lenis";
import { clamp } from "./math";
import { capTarget, flingTarget, leadAt, limitAt, type PaceZone } from "./pacing";

/** A drag's step is limited by the time since the finger last moved, counted up to this (ms). */
const MAX_DRAG_GAP = 50;
/** The speed limit keeps holding a wheel scroll's target back this long after the last wheel event (ms). */
const WHEEL_HOLD_MS = 3000;

/**
 * Holds Lenis's scroll to the speed limit through the tour's stops
 * (`pacing.ts`). Lenis hands it each wheel and touch event first (`onInput`,
 * its `virtualScroll` option; Lenis handles touch too, `syncTouch`, so a
 * phone's swipes can be limited), and `update` runs after Lenis each frame.
 */
export class ScrollPacer {
  private lenis: Lenis | null = null;
  private zones: PaceZone[] = [];
  /** On a phone: where the last flick is heading, reached no faster than the limit. */
  private flingGoal: number | null = null;
  /** When the finger last moved (ms), to hold a drag to the limit. */
  private lastDrag = 0;
  /** When the wheel last moved the page (ms). */
  private lastWheel = Number.NEGATIVE_INFINITY;

  attach(lenis: Lenis) {
    this.lenis = lenis;
  }

  /** New stops (re-measured on every layout change): the scroll in progress carries on. */
  setZones(zones: PaceZone[]) {
    this.zones = zones;
  }

  /** A link's scroll goes where it was sent: drop a flick and the wheel's hold. */
  release() {
    this.flingGoal = null;
    this.lastWheel = Number.NEGATIVE_INFINITY;
  }

  /** Lenis's `virtualScroll` hook: limits the event's delta, or cancels the event (returns false). */
  readonly onInput = (data: VirtualScrollData): boolean => {
    const lenis = this.lenis;
    const event = data.event;
    if (!lenis || event.ctrlKey || lenis.isStopped || lenis.isLocked || blocked(event)) return true;
    const now = performance.now();
    if (event.type === "touchstart") {
      // A finger on the page stops a flick where it is.
      this.flingGoal = null;
      this.lastDrag = now;
      return true;
    }
    if (event.type === "touchend") {
      queueMicrotask(this.limitFling);
      return true;
    }
    const delta = data.deltaY;
    if (delta === 0) return true;
    this.flingGoal = null;
    const target = lenis.targetScroll;
    if (event.type.startsWith("touch")) {
      data.deltaY = this.limitDrag(delta, now);
    } else {
      this.lastWheel = now;
      data.deltaY = capTarget(this.zones, lenis.animatedScroll, target + delta) - target;
    }
    // Lenis ignores an event with no movement left, and does not cancel it:
    // the browser would then scroll the page itself, at full speed, and fight
    // Lenis for it. Cancel it here instead.
    if (Math.abs(data.deltaY) < 0.01) {
      if (event.cancelable) event.preventDefault();
      return false;
    }
    return true;
  };

  /**
   * Once Lenis has started a swipe's flick: it carries on at most to the next
   * stop, no faster than the limit (`update` holds it back).
   */
  private readonly limitFling = () => {
    const lenis = this.lenis;
    if (!lenis) return;
    this.flingGoal = flingTarget(this.zones, lenis.animatedScroll, lenis.targetScroll);
    this.holdFling();
  };

  /** A finger dragging the page follows it, but no faster than the limit (the page lags behind a fast drag). */
  private limitDrag(delta: number, now: number): number {
    const lenis = this.lenis!;
    const since = Math.min(now - this.lastDrag, MAX_DRAG_GAP);
    this.lastDrag = now;
    const zone = limitAt(this.zones, lenis.animatedScroll);
    if (!zone) return delta;
    // The zone's top speed: Lenis closes lerp × 60 of the lead a second.
    const step = leadAt(zone, lenis.animatedScroll) * lenis.options.lerp * 60 * (since / 1000);
    return clamp(delta, -step, step);
  }

  /**
   * The limit between wheel events: a fast scroll set its target far ahead
   * where the limit was loose, so reaching a stop, where it tightens, it pulls
   * the target in and the page slows down there. Only shortly after wheel
   * input, so a link's programmatic scroll goes where it was sent.
   */
  private holdWheel(now: number) {
    const lenis = this.lenis!;
    if (lenis.isScrolling !== "smooth" || lenis.isTouching || now - this.lastWheel > WHEEL_HOLD_MS) return;
    const allowed = capTarget(this.zones, lenis.animatedScroll, lenis.targetScroll);
    if (Math.abs(allowed - lenis.targetScroll) > 0.5) {
      lenis.scrollTo(allowed, { programmatic: false, lerp: lenis.options.lerp });
    }
  }

  /** Moves the flick's target on towards its goal, at most the limit's lead ahead of the page. */
  private holdFling() {
    const lenis = this.lenis;
    const goal = this.flingGoal;
    if (!lenis || goal === null) return;
    const at = lenis.animatedScroll;
    if (Math.abs(goal - at) < 1) {
      this.flingGoal = null;
      return;
    }
    const target = capTarget(this.zones, at, goal);
    if (Math.abs(target - lenis.targetScroll) > 0.5) {
      lenis.scrollTo(target, { programmatic: false, lerp: lenis.options.lerp });
    }
  }

  /** After Lenis's frame: holds a flick or a wheel scroll to the limit. */
  update() {
    const lenis = this.lenis;
    if (!lenis || lenis.isStopped || lenis.isLocked) return;
    if (this.flingGoal !== null) this.holdFling();
    else this.holdWheel(performance.now());
  }
}

/** Events over something that scrolls by itself (a dialog, the gallery viewer) are none of the pacer's business. */
function blocked(event: Event): boolean {
  return event.composedPath().some((node) => node instanceof HTMLElement && node.hasAttribute("data-lenis-prevent"));
}
