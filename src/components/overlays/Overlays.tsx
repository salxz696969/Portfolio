"use client";

import { createContext, useCallback, useContext, useEffect, useState, type MouseEvent, type ReactNode } from "react";
import type { Dictionary } from "@/i18n";
import { CvViewer } from "./CvViewer";
import { useDesign } from "./designs";
import { Modal } from "./Modal";
import { PopupDesignPicker } from "./PopupDesignPicker";
import { QuickContact } from "./QuickContact";

export type OverlayId = "cv" | "contact";

const OverlayContext = createContext<(id: OverlayId) => void>(() => undefined);

/** Opens one of the site's pop-up panels: the CV or the quick message form. */
export const useOpenOverlay = () => useContext(OverlayContext);

/**
 * A click handler for a link (the email address) that opens a panel
 * instead of leaving the page. A modified click (new tab, new window) still
 * follows the link, so the link keeps its real href.
 */
export function usePanelClick() {
  const open = useOpenOverlay();
  return useCallback(
    (id: OverlayId) => (event: MouseEvent<HTMLAnchorElement>) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      open(id);
    },
    [open],
  );
}

/** Holds which panel is open and renders them all (closed dialogs show nothing). */
export function OverlayProvider({ dict, children }: { dict: Dictionary; children: ReactNode }) {
  const [current, setCurrent] = useState<OverlayId | null>(null);
  const close = useCallback(() => setCurrent(null), []);

  // The page behind an open panel stays put (CSS stops the native scroll, the tour its smooth scroll).
  useEffect(() => {
    document.documentElement.toggleAttribute("data-modal-open", current !== null);
  }, [current]);

  const common = { onClose: close, closeLabel: dict.overlay.close };
  const cvDesign = useDesign("cv");
  const contactDesign = useDesign("contact");

  return (
    <OverlayContext.Provider value={setCurrent}>
      {children}
      <Modal
        open={current === "cv"}
        label={dict.cv.title}
        size="wide"
        design={cvDesign}
        picker={<PopupDesignPicker kind="cv" />}
        {...common}
      >
        <CvViewer dict={dict} design={cvDesign} />
      </Modal>
      <Modal
        open={current === "contact"}
        label={dict.quickContact.title}
        design={contactDesign}
        picker={<PopupDesignPicker kind="contact" />}
        {...common}
      >
        <QuickContact dict={dict} design={contactDesign} />
      </Modal>
    </OverlayContext.Provider>
  );
}
