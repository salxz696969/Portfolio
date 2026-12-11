"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useOpenOverlay } from "@/components/overlays/Overlays";

/** The pop-up entrances on trial (globals.css, html[data-popup-anim]). */
const OPTIONS = [
  { id: "scale", name: "Scale", note: "fade, grow from 95%" },
  { id: "fade", name: "Fade", note: "opacity only" },
  { id: "lift", name: "Lift", note: "fade, rise 10px" },
  { id: "drop", name: "Drop", note: "fade, drop 8px from the button" },
  { id: "blur", name: "Blur", note: "fade, sharpen from a blur" },
  { id: "spring", name: "Soft spring", note: "grow from 90%, settles" },
] as const;

/** Add ?popup to the development URL to try the pop-ups' entrance animations. */
export function PopupAnimPicker() {
  const search = useSearchParams();
  return search.has("popup") ? <PopupAnimControls /> : null;
}

function PopupAnimControls() {
  const [anim, setAnim] = useState<string>(OPTIONS[0].id);
  const open = useOpenOverlay();

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.popupAnim = anim;
    return () => {
      delete root.dataset.popupAnim;
    };
  }, [anim]);

  return (
    <aside
      className="fixed bottom-[calc(var(--tabbar-space,0px)_+_16px)] left-4 z-[calc(var(--z-robot)_+_3)] grid w-[min(260px,100vw_-_32px)] gap-1 rounded-xl border border-line bg-surface p-3 text-[13px] shadow-(--shadow-panel)"
      aria-label="Pop-up animation preview"
    >
      <p className="mb-1 font-semibold">Pop-up animation</p>
      {OPTIONS.map((option) => (
        <label key={option.id} className="flex cursor-pointer items-baseline gap-2">
          <input
            type="radio"
            name="popup-anim"
            className="accent-accent"
            checked={anim === option.id}
            onChange={() => setAnim(option.id)}
          />
          <span>{option.name}</span>
          <span className="text-[11px] text-muted">{option.note}</span>
        </label>
      ))}
      <div className="mt-2 flex gap-2">
        <button className="btn btn-small btn-ghost" type="button" onClick={() => open("contact")}>
          Message
        </button>
        <button className="btn btn-small btn-ghost" type="button" onClick={() => open("cv")}>
          CV
        </button>
      </div>
      <p className="text-[11px] text-muted">Or open the palette menu in the header.</p>
    </aside>
  );
}
