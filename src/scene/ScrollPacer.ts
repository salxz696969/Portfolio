import type Lenis from "lenis";
import type { VirtualScrollData } from "lenis";
import { capTarget, leadAt, limitAt, PACE_EPSILON, soften, type PaceZone } from "./pacing";

/** The speed limit keeps holding a wheel scroll's target back this long after the last wheel event (ms). */
const WHEEL_HOLD_MS = 3000;
/** Touch: how much of the speed over the limit still counts (`soften`). 0 is a hard limit, 1 none. */
const TOUCH_GIVE = 0.35;
/** The finger's speed and its resistance are smoothed over the drag's events: how far each one moves them. */
const DRAG_EASE = 0.3;
/** A drag's speed is worked out over at most this long since its last event (ms). */
const MAX_DRAG_GAP = 50;
/** A flick is let go at the finger's speed, and eases to the limit over this long (ms). */
const GLIDE_EASE_MS = 200;

/**
 * Holds the scroll to the speed limit through the tour's stops
 * (`pacing.ts`). Lenis hands it each wheel and touch event first (`onInput`,
 * its `virtualScroll` option), and `update` runs after Lenis each frame.
 *
 * The wheel's limit is hard. Touch gets the same limit softly (`soften`), as a
 * page that lags behind the finger or brakes a flick feels broken: a drag
 * meets resistance only where the section is pinned (elsewhere the page stays
 * under the finger), and a flick's glide slows down past each stop.
 */
export class ScrollPacer {
  private lenis: Lenis | null = null;
  private zones: PaceZone[] = [];
  /** When the wheel last moved the page (ms). */
  private lastWheel = Number.NEGATIVE_INFINITY;
  /** The drag in progress: when its last event was (ms), the finger's speed (px/ms) and how much of it counts. */
  private readonly drag = { at: 0, speed: 0, gain: 1 };
  /** Where a flick is heading, and when it was let go (ms). */
  private glide: { goal: number; since: number } | null = null;

  attach(lenis: Lenis) {
    this.lenis = lenis;
  }

  /** New stops (re-measured on every layout change): the scroll in progress carries on. */
  setZones(zones: PaceZone[]) {
    this.zones = zones;
  }

  /** A link's scroll goes where it was sent: drop the wheel's hold and a flick. */
  release() {
    this.glide = null;
    this.lastWheel = Number.NEGATIVE_INFINITY;
  }

  /** Lenis's `virtualScroll` hook: limits the event's delta, or cancels the event (returns false). */
  readonly onInput = (data: VirtualScrollData): boolean => {
    const lenis = this.lenis;
    const event = data.event;
    if (!lenis || event.ctrlKey || lenis.isStopped || lenis.isLocked || blocked(event)) return true;
    if (event.type.startsWith("touch")) {
      this.release();
      if (event.type === "touchstart") Object.assign(this.drag, { at: event.timeStamp, speed: 0, gain: 1 });
      else if (event.type === "touchmove") data.deltaY *= this.dragGain(data.deltaY, event.timeStamp);
      // Lenis starts the flick right after this.
      else if (event.type === "touchend" && data.deltaY !== 0) queueMicrotask(this.startGlide);
      return true;
    }
    const delta = data.deltaY;
    if (delta === 0) return true;
    this.glide = null;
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

  /** How much of the finger's movement counts: all of it up to the limit's speed, less the further it is over. */
  private dragGain(delta: number, now: number): number {
    const lenis = this.lenis!;
    const { drag } = this;
    const since = Math.min(Math.max(now - drag.at, 1), MAX_DRAG_GAP);
    drag.at = now;
    const speed = Math.abs(delta) / since;
    drag.speed = drag.speed === 0 ? speed : drag.speed + (speed - drag.speed) * DRAG_EASE;
    const y = lenis.animatedScroll;
    const zone = limitAt(this.zones, y);
    let gain = 1;
    if (zone?.pinned && y >= zone.pinned.from - PACE_EPSILON && y <= zone.pinned.to + PACE_EPSILON && drag.speed > 0) {
      // The zone's top speed: Lenis closes lerp × 60 of the lead a second.
      const limit = (leadAt(zone, y) * lenis.options.lerp * 60) / 1000;
      gain = soften(drag.speed, limit, TOUCH_GIVE) / drag.speed;
    }
    drag.gain += (gain - drag.gain) * DRAG_EASE;
    return drag.gain;
  }

  private readonly startGlide = () => {
    const lenis = this.lenis;
    if (lenis) this.glide = { goal: lenis.targetScroll, since: performance.now() };
  };

  /** A flick goes as far as it was thrown, but slower where the limit is lower, so it lingers at the stops. */
  private holdGlide(glide: { goal: number; since: number }, now: number) {
    const lenis = this.lenis!;
    const at = lenis.animatedScroll;
    const left = glide.goal - at;
    if (Math.abs(left) < 1) {
      this.glide = null;
      return;
    }
    const zone = limitAt(this.zones, at);
    const lerp = lenis.options.syncTouchLerp;
    // The lead that gives the limit's speed at the flick's own, gentler lerp.
    const lead = zone ? (leadAt(zone, at) * lenis.options.lerp) / lerp : Infinity;
    const eased = Math.min((now - glide.since) / GLIDE_EASE_MS, 1);
    const target = at + soften(left, lead, 1 - (1 - TOUCH_GIVE) * eased);
    if (Math.abs(target - lenis.targetScroll) > 0.5) lenis.scrollTo(target, { programmatic: false, lerp });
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

  /** After Lenis's frame: holds a flick or a wheel scroll to the limit. */
  update() {
    const lenis = this.lenis;
    if (!lenis || lenis.isStopped || lenis.isLocked) return;
    if (this.glide) this.holdGlide(this.glide, performance.now());
    else this.holdWheel(performance.now());
  }
}

/** Events over something that scrolls by itself (a dialog, the gallery viewer) are none of the pacer's business. */
function blocked(event: Event): boolean {
  return event.composedPath().some((node) => node instanceof HTMLElement && node.hasAttribute("data-lenis-prevent"));
}
