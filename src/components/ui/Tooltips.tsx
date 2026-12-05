"use client";

import { useEffect } from "react";
import styles from "./Tooltips.module.css";

const GAP = 8;

function triggerFor(target: EventTarget | null) {
  return target instanceof Element ? target.closest<HTMLElement>("[data-tooltip]") : null;
}

/** A shared visual label for controls that already have an accessible name. */
export function Tooltips() {
  useEffect(() => {
    const tooltip = document.createElement("div");
    tooltip.className = styles.tooltip ?? "";
    tooltip.setAttribute("aria-hidden", "true");
    tooltip.hidden = true;

    const listeners = new AbortController();
    const { signal } = listeners;
    let active: HTMLElement | null = null;
    let hideTimer = 0;

    const hide = () => {
      window.clearTimeout(hideTimer);
      tooltip.hidden = true;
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
      tooltip.hidden = false;

      const rect = trigger.getBoundingClientRect();
      const { offsetWidth: width, offsetHeight: height } = tooltip;
      const { clientWidth, clientHeight } = document.documentElement;
      let left = rect.left + (rect.width - width) / 2;
      let top = rect.top - height - GAP;
      if (trigger.dataset.tooltipSide === "left" && rect.left >= width + GAP * 2) {
        left = rect.left - width - GAP;
        top = rect.top + (rect.height - height) / 2;
      } else if (trigger.dataset.tooltipSide === "below" || top < GAP) {
        top = rect.bottom + GAP;
      }
      tooltip.style.left = `${Math.max(GAP, Math.min(left, clientWidth - width - GAP))}px`;
      tooltip.style.top = `${Math.max(GAP, Math.min(top, clientHeight - height - GAP))}px`;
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
