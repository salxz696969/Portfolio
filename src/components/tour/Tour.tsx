"use client";

import { useEffect, useRef } from "react";
import type { TourCopy, TourHandle } from "@/scene";
import styles from "./Tour.module.css";

interface TourProps {
  copy: TourCopy;
  faceUrl: string;
}

/**
 * Mounts the 3D robot tour after hydration. The scene code (three.js, GSAP,
 * Lenis) is loaded lazily, so the page's HTML and text never wait for it. If
 * the scene can't start, the page switches to its plain layout. A language
 * change updates the running tour instead of restarting it.
 */
export function Tour({ copy, faceUrl }: TourProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const bubbleRef = useRef<HTMLDivElement>(null);
  const spaceRef = useRef<HTMLDivElement>(null);
  const handleRef = useRef<TourHandle | null>(null);
  const copyRef = useRef(copy);

  useEffect(() => {
    copyRef.current = copy;
    handleRef.current?.setCopy(copy);
  }, [copy]);

  useEffect(() => {
    const container = stageRef.current;
    const bubble = bubbleRef.current;
    const space = spaceRef.current;
    if (!container || !bubble || !space) return;
    if (document.documentElement.dataset.tour !== "on") return;

    let cancelled = false;
    import("@/scene")
      .then(({ createTour }) => {
        if (cancelled) return;
        handleRef.current = createTour({
          container,
          bubble,
          space,
          copy: copyRef.current,
          faceUrl,
        });
      })
      .catch((error: unknown) => {
        console.error("Robot tour could not start; showing the plain page.", error);
        document.documentElement.dataset.tour = "off";
      });

    return () => {
      cancelled = true;
      handleRef.current?.destroy();
      handleRef.current = null;
    };
  }, [faceUrl]);

  return (
    <>
      <div ref={spaceRef} className={styles.space} aria-hidden="true" />
      <div ref={stageRef} className={styles.stage} aria-hidden="true" />
      <div className={styles.overlay} aria-hidden="true">
        <div ref={bubbleRef} className={styles.bubble}>
          <span data-tour-bubble-text />
        </div>
      </div>
    </>
  );
}
