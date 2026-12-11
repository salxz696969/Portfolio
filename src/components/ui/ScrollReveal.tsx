"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * Shows its content with an entrance animation once it scrolls most of the
 * way into view, and hides it again when it scrolls back down out of view
 * (`[data-scroll-reveal]` in globals.css). `shot` animates the box itself;
 * `text` staggers its children. Server-rendered visible: it hides only once
 * this has run, so the page reads without JavaScript.
 */
export function ScrollReveal({
  kind,
  className,
  children,
}: {
  kind: "shot" | "text";
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.dataset.revealState = "wait";
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;
        // Shown in view or once scrolled past above; hidden again below.
        const shown = entry.isIntersecting || entry.boundingClientRect.bottom < 0;
        el.dataset.revealState = shown ? "shown" : "wait";
      },
      // Shown once its top passes 82% of the screen's height.
      { rootMargin: "0px 0px -18% 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className={className} data-scroll-reveal={kind}>
      {children}
    </div>
  );
}
