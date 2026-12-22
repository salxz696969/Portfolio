"use client";

import { type CSSProperties, useEffect, useRef, useState } from "react";

/** How long each photo shows before the next slides in. */
const STEP_MS = 3500;

/**
 * The photos at the top of an experience card. With more than one, they slide
 * on by themselves (not with reduced motion, nor while the map hides the card)
 * and the dots pick one. Unlike the
 * project galleries, they send no `tour:gallery-step`: the robot is driving.
 *
 * They run edge to edge across the top of the card (a 16:9 tile beside the
 * text in the map's arrival banner, a smaller one beside its dates on
 * phones), always the photos' own 16:9, on a strip that slides to --slot.
 */
export function ExperiencePhotos({
  images,
  name,
  photoLabel,
}: {
  images: string[];
  name: string;
  photoLabel: string;
}) {
  const [slot, setSlot] = useState(0);
  const many = images.length > 1;
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!many || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => {
      // The tour hides the cards except at their stops: sliding them all the
      // time kept the page laying out and painting wherever you were.
      const root = rootRef.current;
      if (root && getComputedStyle(root).visibility !== "hidden") setSlot((s) => (s + 1) % images.length);
    }, STEP_MS);
    return () => clearInterval(timer);
  }, [many, images.length, slot]);

  return (
    <div ref={rootRef} className="relative aspect-video overflow-hidden rounded-t-[20px] bg-surface-sunk tour:self-center tour:rounded-xl max-sm:tour:rounded-[10px]">
      <div
        className="flex h-full [transform:translate3d(calc(var(--slot,0)*-100%),0,0)] transition-transform duration-600 ease-[cubic-bezier(0.65,0,0.35,1)] motion-reduce:transition-none"
        style={{ "--slot": slot } as CSSProperties}
      >
        {images.map((src, i) => (
          // eslint-disable-next-line @next/next/no-img-element -- static export, no image optimisation
          <img
            key={src}
            src={src}
            alt={i === 0 ? name : ""}
            width={960}
            height={540}
            loading="lazy"
            decoding="async"
            aria-hidden={i !== slot || undefined}
            className="block size-full flex-[0_0_100%] object-cover select-none"
          />
        ))}
      </div>
      {many && (
        // The project galleries' dots: dark glass, so they show on light photos too.
        <div className="absolute bottom-2.5 left-1/2 flex -translate-x-1/2 gap-1.5 rounded-full bg-[rgb(3_10_23/0.42)] px-[9px] py-[7px] shadow-[inset_0_0_0_1px_rgb(255_255_255/0.1)] backdrop-blur-[20px] backdrop-saturate-180 max-sm:tour:bottom-1.5 max-sm:tour:gap-1 max-sm:tour:px-1.5 max-sm:tour:py-1">
          {images.map((src, i) => (
            <button
              key={src}
              type="button"
              aria-label={photoLabel.replace("{n}", String(i + 1)).replace("{total}", String(images.length))}
              aria-current={i === slot || undefined}
              className="relative size-[7px] cursor-pointer rounded-full border-0 bg-white/45 p-0 transition-[width,background-color] duration-300 after:absolute after:-inset-x-[3px] after:-inset-y-2 hover:bg-white/75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent [&[aria-current]]:w-5 [&[aria-current]]:bg-accent max-sm:tour:size-[5px] max-sm:tour:[&[aria-current]]:w-3"
              data-tooltip=""
              onClick={() => setSlot(i)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
