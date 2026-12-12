"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type TransitionEvent,
} from "react";
import { ArrowsOutSimple, CaretLeft, CaretRight, X } from "@/components/ui/icons";
import styles from "./ProjectGallery.module.css";

/** Seconds each screenshot stays up before the inline gallery moves on. */
const AUTO_ADVANCE = 3;
/** How far (px) a press may move and still count as a tap, and how far makes a swipe. */
const TAP_SLOP = 8;
const SWIPE = 40;
/**
 * Fired (bubbling, from the inline gallery) each time the gallery moves on,
 * with `detail.step` 1 (next) or -1 (previous) and `detail.index`, the
 * screenshot now showing: the 3D tour has the robot swipe its tablet the same
 * way, and shows the screenshots on it (from the `data-tour-gallery` strip).
 */
export const GALLERY_STEP = "tour:gallery-step";

interface Labels {
  expand: string;
  close: string;
  previous: string;
  next: string;
  shot: string;
}

/**
 * The screenshots sit side by side on a strip that slides left or right to
 * the one showing (--slot). A transform, not `translate`: `settle` waits for
 * its `transform` transition. Looping round from a copy at either end jumps
 * without the animation.
 */
const STRIP = "flex size-full [transform:translate3d(calc(var(--slot,0)*-100%),0,0)]";
const SLIDE = "transition-transform duration-600 ease-[cubic-bezier(0.65,0,0.35,1)] motion-reduce:duration-[0.01s]";
const SHOT = "block size-full flex-[0_0_100%] object-cover select-none";
/** The screenshot's 800px copy (`pnpm make:thumbs`). */
const small = (src: string) => src.replace(/\.webp$/, "-800w.webp");

const fill = (template: string, values: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ""));

/**
 * Which screenshot is showing, as a place on a strip that has a copy of the
 * last one before the first and of the first after the last: stepping past
 * either end slides onto the copy, then jumps (unanimated) to the real one,
 * so it loops round without sliding back through them all.
 */
function useLoop(count: number) {
  const [slot, setSlot] = useState(1);
  const [animate, setAnimate] = useState(true);
  const index = (((slot - 1) % count) + count) % count;

  const go = useCallback(
    (step: number) => {
      if (count < 2) return;
      setAnimate(true);
      // Ignore steps while parked on a copy, until the jump has happened.
      setSlot((s) => (s === 0 || s === count + 1 ? s : s + step));
    },
    [count],
  );
  const show = useCallback((i: number) => {
    setAnimate(true);
    setSlot(i + 1);
  }, []);
  const settle = useCallback(
    (event: TransitionEvent) => {
      if (event.target !== event.currentTarget || event.propertyName !== "transform") return;
      setSlot((s) => {
        if (s !== 0 && s !== count + 1) return s;
        setAnimate(false);
        return s === 0 ? count : 1;
      });
    },
    [count],
  );
  // Turn the animation back on once the jump has been painted.
  useEffect(() => {
    if (animate) return;
    const frame = requestAnimationFrame(() => requestAnimationFrame(() => setAnimate(true)));
    return () => cancelAnimationFrame(frame);
  }, [animate]);

  return { index, slot: count < 2 ? 0 : slot, animate, go, show, settle };
}

/**
 * A project's screenshots. Inline they slide on to the next one on their own
 * (not while hovered, focused, off screen, or with reduced motion); tapping
 * the picture or the button at the top right opens them full size, to browse
 * with the arrows, the keys or a swipe.
 */
export function ProjectGallery({
  name,
  images,
  captions,
  labels,
}: {
  name: string;
  images: string[];
  /** What each screenshot shows, in the same order: a short title. */
  captions: readonly string[];
  labels: Labels;
}) {
  const count = images.length;
  const { index, slot, animate, go: goLoop, show: showLoop, settle } = useLoop(count);
  // Which way the last move went, for the event the tour listens to.
  const lastStep = useRef(1);
  const lastIndex = useRef(index);
  const go = useCallback(
    (step: number) => {
      lastStep.current = step;
      goLoop(step);
    },
    [goLoop],
  );
  const show = (i: number) => {
    lastStep.current = i < index ? -1 : 1;
    showLoop(i);
  };
  const [open, setOpen] = useState(false);
  const [paused, setPaused] = useState(false);
  const [visible, setVisible] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const pressX = useRef<number | null>(null);
  const moved = useRef(0);

  const shotLabel = (i: number) => fill(labels.shot, { name, n: i + 1, total: count });
  const caption = captions[index];
  const captionBlock = (className: string | undefined) =>
    caption && (
      <p className={className} key={index}>
        {caption}
      </p>
    );
  const arrow = (direction: "previous" | "next", className: string) => {
    const previous = direction === "previous";
    const Icon = previous ? CaretLeft : CaretRight;
    return (
      <button
        type="button"
        className={`${styles.glass} ${className}`}
        onClick={() => go(previous ? -1 : 1)}
        aria-label={labels[direction]}
        data-tooltip=""
      >
        <Icon weight="bold" />
      </button>
    );
  };
  // The strip: a copy of the last screenshot, them all, a copy of the first.
  const strip = count > 1 ? [images[count - 1]!, ...images, images[0]!] : images;
  const stripStyle = { "--slot": slot } as CSSProperties;
  const stripClass = `${STRIP} ${animate ? SLIDE : ""}`;

  useEffect(() => {
    if (index === lastIndex.current) return;
    lastIndex.current = index;
    rootRef.current?.dispatchEvent(
      new CustomEvent(GALLERY_STEP, { bubbles: true, detail: { step: lastStep.current, index } }),
    );
  }, [index]);

  // Only run the slideshow while it is on screen.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const observer = new IntersectionObserver(
      ([entry]) => setVisible(Boolean(entry?.isIntersecting)),
      {
        threshold: 0.35,
      },
    );
    observer.observe(root);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (count < 2 || open || paused || !visible) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setTimeout(() => go(1), AUTO_ADVANCE * 1000);
    return () => window.clearTimeout(timer);
  }, [count, open, paused, visible, index, go]);

  // The full-size view is a modal <dialog>: it traps focus and closes on Escape.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
    document.documentElement.toggleAttribute("data-gallery-open", open);
  }, [open]);

  const onKey = (event: KeyboardEvent) => {
    if (event.key === "ArrowRight") go(1);
    else if (event.key === "ArrowLeft") go(-1);
    else return;
    event.preventDefault();
  };

  const press = (event: PointerEvent) => {
    pressX.current = event.clientX;
    moved.current = 0;
  };
  const release = (event: PointerEvent) => {
    if (pressX.current === null) return;
    const dx = event.clientX - pressX.current;
    pressX.current = null;
    moved.current = Math.abs(dx);
    if (moved.current > SWIPE) go(dx < 0 ? 1 : -1);
  };

  const slides = (sizes: string, lazy: boolean) =>
    strip.map((src, i) => {
      const real = count > 1 ? i - 1 : i;
      const current = real === index && (count < 2 || (i !== 0 && i !== count + 1));
      return (
        // eslint-disable-next-line @next/next/no-img-element -- static export, no image optimisation
        <img
          key={`${i}-${src}`}
          src={src}
          srcSet={`${small(src)} 800w, ${src} 1600w`}
          alt={current ? shotLabel(index) : ""}
          aria-hidden={!current}
          width={1600}
          height={1000}
          sizes={sizes}
          loading={lazy ? "lazy" : undefined}
          decoding="async"
          draggable={false}
          className={SHOT}
        />
      );
    });

  return (
    <>
      <div
        ref={rootRef}
        className={`relative aspect-[16/10] touch-pan-y overflow-hidden rounded-[14px] bg-surface-sunk shadow-[0_0_0_1px_var(--line),0_30px_60px_-40px_rgba(0,0,0,0.9)] select-none ${styles.gallery}`}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocus={() => setPaused(true)}
        onBlur={() => setPaused(false)}
        onPointerDown={press}
        onPointerUp={release}
      >
        {/* Tapping the picture opens it full size, the same as the expand button (which keyboards reach). */}
        <div
          className="absolute inset-0 cursor-pointer overflow-hidden"
          onClick={() => {
            if (moved.current <= TAP_SLOP) setOpen(true);
          }}
        >
          <div className={stripClass} style={stripStyle} onTransitionEnd={settle} data-tour-gallery>
            {/* The inline gallery is 92vw wide on phones; sizes says two thirds of
                that, so a 3x phone takes the 800w file (about 2x, still sharp)
                instead of decoding a 1600px screenshot per slide. */}
            {slides("(max-width: 900px) 61vw, 45vw", true)}
          </div>
        </div>

        <button
          type="button"
          className={`${styles.glass} ${styles.expand}`}
          onClick={() => setOpen(true)}
          aria-label={fill(labels.expand, { name })}
          data-tooltip=""
        >
          <ArrowsOutSimple weight="bold" />
        </button>

        {/* A single control pill with a dot per screenshot between the arrows. */}
        {count > 1 && (
          <div className={styles.nav}>
            {arrow("previous", styles.navArrow ?? "")}
            <div className={styles.dots}>
              {images.map((src, i) => (
                <button
                  key={src}
                  type="button"
                  aria-label={shotLabel(i)}
                  data-tooltip=""
                  aria-current={i === index ? "true" : undefined}
                  onClick={() => show(i)}
                />
              ))}
            </div>
            {arrow("next", styles.navArrow ?? "")}
          </div>
        )}
      </div>

      {/* Outside the inline gallery, so its pointer and hover handlers don't see the viewer's. */}
      <dialog
        ref={dialogRef}
        className={`m-0 h-dvh max-h-none w-screen max-w-none border-0 bg-transparent p-0 text-fg backdrop:bg-[rgb(2_8_20/0.92)] backdrop:backdrop-blur-[4px] ${styles.viewer}`}
        aria-label={name}
        data-lenis-prevent
        onClose={() => setOpen(false)}
        onKeyDown={onKey}
        onClick={(event) => {
          // A click on the backdrop (the dialog itself, outside the stage) closes it.
          if (event.target === event.currentTarget) setOpen(false);
        }}
      >
        {open && (
          <div className="mx-auto grid h-full w-[min(1280px,100%_-_32px)] touch-pan-y grid-rows-[auto_minmax(0,1fr)_auto_auto] gap-3.5 py-4">
            <header className="flex items-center justify-between gap-4">
              <p className="text-[1.1rem] font-bold">{name}</p>
              <button
                type="button"
                className={`${styles.glass} size-11`}
                onClick={() => setOpen(false)}
                aria-label={labels.close}
                data-tooltip=""
                data-tooltip-side="below"
              >
                <X weight="bold" />
              </button>
            </header>

            {/* The picture between the arrows, which stay clear of it; on phones
                the picture takes the full width and the arrows go under it. */}
            <div className="relative grid min-h-0 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 max-[700px]:grid-cols-[1fr_1fr] max-[700px]:grid-rows-[minmax(0,1fr)_auto] max-[700px]:gap-3">
              {/* The tour's robot hovers over this corner while the viewer is open. */}
              <div
                className="relative col-start-2 row-start-1 aspect-[16/10] w-[min(100%,(100dvh_-_270px)*1.6)] touch-pan-y justify-self-center overflow-hidden rounded-xl shadow-[0_30px_80px_-30px_rgba(0,0,0,0.9)] max-[700px]:col-[1/-1]"
                data-tour-viewer
                onPointerDown={press}
                onPointerUp={release}
              >
                <div className={stripClass} style={stripStyle} onTransitionEnd={settle}>
                  {slides("min(1280px, 100vw)", false)}
                </div>
              </div>
              {count > 1 &&
                arrow("previous", "col-start-1 row-start-1 size-12 max-[700px]:row-start-2 max-[700px]:justify-self-end")}
              {count > 1 &&
                arrow(
                  "next",
                  "col-start-3 row-start-1 size-12 max-[700px]:col-start-2 max-[700px]:row-start-2 max-[700px]:justify-self-start",
                )}
            </div>

            {captionBlock("mx-auto max-w-[720px] animate-caption-in text-center text-[1.05rem] leading-[1.45] font-semibold text-fg")}

            {count > 1 && (
              <div className="flex justify-center gap-2 overflow-x-auto p-1">
                {images.map((src, i) => (
                  <button
                    key={src}
                    type="button"
                    aria-label={shotLabel(i)}
                    data-tooltip=""
                    aria-current={i === index ? "true" : undefined}
                    onClick={() => show(i)}
                    className="w-24 flex-none cursor-pointer overflow-hidden rounded-lg border-2 border-transparent bg-transparent p-0 opacity-55 transition-[opacity,border-color] duration-200 hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent [&[aria-current]]:border-accent [&[aria-current]]:opacity-100"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element -- static export, no image optimisation */}
                    <img
                      src={small(src)}
                      alt=""
                      width={160}
                      height={100}
                      loading="lazy"
                      draggable={false}
                      className="block h-auto w-full"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </dialog>
    </>
  );
}
