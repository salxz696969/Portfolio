"use client";

import { useEffect } from "react";

const GAP = 8;

/**
 * NexTask's Material tooltip surface: --tip-bg and --tip-ink (globals.css)
 * follow the theme, and over the experience map are always the light theme's.
 * It shrinks away fast (75ms, accelerating) and grows in slower (150ms).
 */
const TOOLTIP_CLASS = [
  "pointer-events-none invisible fixed z-[calc(var(--z-robot)_+_1)] w-max max-w-[min(360px,calc(100vw_-_16px))]",
  "rounded-sm bg-tip-bg px-2 py-1 font-site text-[12px] leading-[1.6] font-normal text-tip-ink wrap-anywhere",
  "scale-95 opacity-0 transition-[opacity,scale,visibility] duration-75 ease-[cubic-bezier(0.4,0,1,1)]",
  "data-visible:pointer-events-auto data-visible:visible data-visible:scale-100 data-visible:opacity-100",
  "data-visible:transition-[opacity,scale] data-visible:duration-150 data-visible:ease-[cubic-bezier(0,0,0.2,1)]",
].join(" ");

function triggerFor(target: EventTarget | null) {
  return target instanceof Element ? target.closest<HTMLElement>("[data-tooltip]") : null;
}

/** A shared visual label for controls that already have an accessible name. */
export function Tooltips() {
  useEffect(() => {
    const tooltip = document.createElement("div");
    tooltip.className = TOOLTIP_CLASS;
    tooltip.setAttribute("aria-hidden", "true");

    const listeners = new AbortController();
    const { signal } = listeners;
    let active: HTMLElement | null = null;
    let hideTimer = 0;

    const hide = () => {
      window.clearTimeout(hideTimer);
      tooltip.removeAttribute("data-visible");
      active = null;
    };

    const show = (trigger: HTMLElement) => {
      window.clearTimeout(hideTimer);
      if (active === trigger) return;
      const label = trigger.dataset.tooltip || trigger.getAttribute("aria-label");
      if (!label) return;

      // Mount inside the top-layer dialog when its buttons open a tooltip.
      const host = trigger.closest("dialog[open]") ?? document.body;
      if (tooltip.parentElement !== host) host.append(tooltip);
      active = trigger;
      tooltip.textContent = label;

      const rect = trigger.getBoundingClientRect();
      const { offsetWidth: width, offsetHeight: height } = tooltip;
      const { clientWidth, clientHeight } = document.documentElement;
      let left = rect.left + (rect.width - width) / 2;
      let top = rect.top - height - GAP;
      let origin = "center bottom";
      if (trigger.dataset.tooltipSide === "left" && rect.left >= width + GAP * 2) {
        left = rect.left - width - GAP;
        top = rect.top + (rect.height - height) / 2;
        origin = "right center";
      } else if (trigger.dataset.tooltipSide === "below" || top < GAP) {
        top = rect.bottom + GAP;
        origin = "center top";
      }
      tooltip.style.left = `${Math.max(GAP, Math.min(left, clientWidth - width - GAP))}px`;
      tooltip.style.top = `${Math.max(GAP, Math.min(top, clientHeight - height - GAP))}px`;
      tooltip.style.transformOrigin = origin;
      tooltip.setAttribute("data-visible", "");
    };

    document.addEventListener("pointerover", (event) => {
      if (event.pointerType === "touch") return;
      if (event.target === tooltip) window.clearTimeout(hideTimer);
      const trigger = triggerFor(event.target);
      if (trigger) show(trigger);
    }, { signal });

    document.addEventListener("pointerout", (event) => {
      if (!active || event.pointerType === "touch") return;
      const leavesActive = event.target === tooltip || triggerFor(event.target) === active;
      const staysOverTooltip = event.relatedTarget === tooltip || triggerFor(event.relatedTarget) === active;
      if (leavesActive && !staysOverTooltip && !active.matches(":focus-visible")) {
        // Give the pointer time to cross the gap onto the tooltip itself.
        hideTimer = window.setTimeout(hide, 120);
      }
    }, { signal });

    document.addEventListener("focusin", (event) => {
      const trigger = triggerFor(event.target);
      if (trigger?.matches(":focus-visible")) show(trigger);
    }, { signal });
    document.addEventListener("focusout", (event) => {
      if (active && triggerFor(event.target) === active) hide();
    }, { signal });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && active) {
        event.preventDefault();
        hide();
      }
    }, { signal, capture: true });
    document.addEventListener("pointerdown", hide, { signal, capture: true });
    document.addEventListener("scroll", hide, { signal, capture: true, passive: true });
    window.addEventListener("resize", hide, { signal });
    window.addEventListener("blur", hide, { signal });

    return () => {
      hide();
      listeners.abort();
      tooltip.remove();
    };
  }, []);

  return null;
}
