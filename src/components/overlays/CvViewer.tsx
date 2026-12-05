"use client";

import Image from "next/image";
import dynamic from "next/dynamic";
import { useEffect, useState, useSyncExternalStore } from "react";
import { profile } from "@/content/profile";
import type { Dictionary } from "@/i18n";
import { ArrowSquareOut } from "@/components/ui/icons";
import styles from "./Overlays.module.css";

const PdfPreview = dynamic(() => import("./PdfPreview").then((module) => module.PdfPreview), { ssr: false });
const COMPACT_PDF = "(max-width: 640px), (pointer: coarse) and (max-width: 1024px)";

/** Compact layouts show the file details and actions without a side-by-side preview. */
function canShowPdf() {
  return !window.matchMedia(COMPACT_PDF).matches;
}

function subscribeToPdfLayout(onChange: () => void) {
  const media = window.matchMedia(COMPACT_PDF);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

const DROP_MS = 900;
const DONE_MS = 1800;

type DownloadState = "idle" | "busy" | "done";

function DownloadButton({ dict }: { dict: Dictionary }) {
  const [state, setState] = useState<DownloadState>("idle");

  useEffect(() => {
    if (state === "idle") return;
    const timer = window.setTimeout(() => setState(state === "busy" ? "done" : "idle"), state === "busy" ? DROP_MS : DONE_MS);
    return () => window.clearTimeout(timer);
  }, [state]);

  return (
    <a
      className={`btn btn-primary ${styles.download}`}
      href={profile.cvPath}
      download={profile.cvFileName}
      data-state={state}
      onClick={() => setState("busy")}
    >
      <svg
        className="btn-glyph"
        viewBox="0 0 24 24"
        width={19}
        height={19}
        fill="none"
        stroke="currentColor"
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path className={styles.arrow} d="M12 3.5v11M7 9.5l5 5 5-5" />
        <path className={styles.tick} d="M6.5 11.5l3.8 3.8 7.2-7.8" pathLength={1} />
        <path d="M5 20h14" />
      </svg>
      <span aria-live="polite">{state === "done" ? dict.cv.downloaded : dict.cv.download}</span>
    </a>
  );
}

export function CvViewer({ dict }: { dict: Dictionary }) {
  const inline = useSyncExternalStore(subscribeToPdfLayout, canShowPdf, () => false);
  const t = dict.cv;

  return (
    <div className={styles.side}>
      <aside className={styles.sideInfo}>
        <header className={styles.sideHead}>
          <span className={styles.pdfIcon}>
            <Image src="/pdf-icon.png" fill alt="" />
          </span>
          <div>
            <h2 className={styles.sideTitle}>{t.title}</h2>
            <p className={styles.sideFile}>{profile.cvFileName}</p>
          </div>
        </header>
        <div className={styles.sideActions}>
          <DownloadButton dict={dict} />
          <a className="btn btn-ghost" href={profile.cvPath} target="_blank" rel="noopener">
            <ArrowSquareOut className="btn-glyph" />
            {t.open}
          </a>
        </div>
      </aside>
      {inline && (
        <div className={styles.pdf}>
          <PdfPreview copy={t} />
        </div>
      )}
    </div>
  );
}
