/**
 * Phone and tablet browsers slide their toolbars in and out as you scroll
 * (Safari's bottom bar, Chrome's top bar on iPad), and every slide changes
 * `window.innerHeight`. The scene measures with the large viewport (100lvh)
 * instead, the height with the toolbars away, which stays put while they
 * move: scroll lengths, the canvases and the camera don't change mid-scroll.
 */
let probe: HTMLElement | null = null;

export function viewportHeight(): number {
  if (typeof CSS === "undefined" || !CSS.supports("height", "100lvh")) return window.innerHeight;
  if (!probe?.isConnected) {
    probe = document.createElement("div");
    probe.setAttribute("aria-hidden", "true");
    Object.assign(probe.style, {
      position: "fixed",
      top: "0",
      left: "0",
      width: "0",
      height: "100lvh",
      visibility: "hidden",
      pointerEvents: "none",
    });
    document.body.appendChild(probe);
  }
  return probe.getBoundingClientRect().height || window.innerHeight;
}

/** Removes the measuring element. */
export function disposeViewport() {
  probe?.remove();
  probe = null;
}
