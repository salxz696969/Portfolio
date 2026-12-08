"use client";

import { type CSSProperties, useEffect, useState } from "react";
import styles from "./Experience.module.css";

/** How long each photo shows before the next slides in. */
const STEP_MS = 3500;

/**
 * The photos at the top of an experience card. With more than one, they slide
 * on by themselves (not with reduced motion) and the dots pick one. Unlike the
 * project galleries, they send no `tour:gallery-step`: the robot is driving.
 */
export function ExperiencePhotos({
  images,
  name,
  photoLabel,
  badge,
}: {
  images: string[];
  name: string;
  photoLabel: string;
  /** The "now" tag, for a stop that is still going on. */
  badge?: string;
}) {
  const [slot, setSlot] = useState(0);
  const many = images.length > 1;

  useEffect(() => {
    if (!many || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => setSlot((s) => (s + 1) % images.length), STEP_MS);
    return () => clearInterval(timer);
  }, [many, images.length, slot]);

  return (
    <div className={styles.photo}>
      <div className={styles.strip} style={{ "--slot": slot } as CSSProperties}>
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
          />
        ))}
      </div>
      {badge && <span className={styles.now}>{badge}</span>}
      {many && (
        <div className={styles.dots}>
          {images.map((src, i) => (
            <button
              key={src}
              type="button"
              aria-label={photoLabel.replace("{n}", String(i + 1)).replace("{total}", String(images.length))}
              aria-current={i === slot || undefined}
              data-tooltip=""
              onClick={() => setSlot(i)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
