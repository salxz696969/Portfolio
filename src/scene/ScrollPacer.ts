import type Lenis from "lenis";
import type { VirtualScrollData } from "lenis";
import { capTarget, type PaceZone } from "./pacing";

/** The speed limit keeps holding a wheel scroll's target back this long after the last wheel event (ms). */
const WHEEL_HOLD_MS = 3000;

/**
 * Holds the wheel's scroll to the speed limit through the tour's stops
 * (`pacing.ts`). Lenis hands it each wheel and touch event first (`onInput`,
 * its `virtualScroll` option), and `update` runs after Lenis each frame.
 * Touch is never limited: a page that lags behind the finger, or brakes a
 * flick, feels broken.
 */
export class ScrollPacer {
  private lenis: Lenis | null = null;
  private zones: PaceZone[] = [];
  /** When the wheel last moved the page (ms). */
  private lastWheel = Number.NEGATIVE_INFINITY;

  attach(lenis: Lenis) {
    this.lenis = lenis;
  }

  /** New stops (re-measured on every layout change): the scroll in progress carries on. */
  setZones(zones: PaceZone[]) {
    this.zones = zones;
  }

  /** A link's scroll goes where it was sent, and a swipe follows the finger: drop the wheel's hold. */
  release() {
    this.lastWheel = Number.NEGATIVE_INFINITY;
  }

  /** Lenis's `virtualScroll` hook: limits a wheel event's delta, or cancels the event (returns false). */
  readonly onInput = (data: VirtualScrollData): boolean => {
    const lenis = this.lenis;
    const event = data.event;
    if (!lenis || event.ctrlKey || lenis.isStopped || lenis.isLocked || blocked(event)) return true;
    if (event.type.startsWith("touch")) {
      this.release();
      return true;
    }
    const delta = data.deltaY;
    if (delta === 0) return true;
    this.lastWheel = performance.now();
    const target = lenis.targetScroll;
    data.deltaY = capTarget(this.zones, lenis.animatedScroll, target + delta) - target;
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

  /** After Lenis's frame: holds a wheel scroll to the limit. */
  update() {
    const lenis = this.lenis;
    if (!lenis || lenis.isStopped || lenis.isLocked) return;
    this.holdWheel(performance.now());
  }
}

/** Events over something that scrolls by itself (a dialog, the gallery viewer) are none of the pacer's business. */
function blocked(event: Event): boolean {
  return event.composedPath().some((node) => node instanceof HTMLElement && node.hasAttribute("data-lenis-prevent"));
}
