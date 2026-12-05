"use client";

import { useEffect, useState } from "react";
import { profile } from "@/content/profile";
import type { Dictionary } from "@/i18n";
import { StableLabel } from "@/components/ui/StableLabel";
import { ExternalIcon, FileIcon } from "./glyphs";
import styles from "./Overlays.module.css";

/**
 * Whether the browser can show a PDF inside the page. Phones mostly can't
 * (Android has no inline viewer, iOS shows only the first page), so they get
 * an open button instead.
 */
function canShowPdf() {
  if (navigator.pdfViewerEnabled === false) return false;
  return !window.matchMedia("(max-width: 640px), (pointer: coarse) and (max-width: 1024px)").matches;
}

/** How long the arrow drops into the tray, then how long the tick stays. */
const DROP_MS = 900;
const DONE_MS = 1800;

type DownloadState = "idle" | "busy" | "done";

/**
 * The download button. The browser saves the file straight away (the link
 * keeps its download attribute); the animation only shows it happening: the
 * arrow drops into the tray while a bar fills the button, then a tick.
 */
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
      <svg viewBox="0 0 24 24" width={19} height={19} fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path className={styles.arrow} d="M12 3.5v11M7 9.5l5 5 5-5" />
        <path className={styles.tick} d="M6.5 11.5l3.8 3.8 7.2-7.8" pathLength={1} />
        <path d="M5 20h14" />
      </svg>
      <span aria-live="polite">
        {state === "done" ? (
          <StableLabel dict={dict} pick={(d) => d.cv.downloaded} extra={[(d) => d.cv.download]} />
        ) : (
          <StableLabel dict={dict} pick={(d) => d.cv.download} extra={[(d) => d.cv.downloaded]} />
        )}
      </span>
    </a>
  );
}

/** The CV: its name on top, the PDF filling the panel, a download button in the corner. Mounted only while open. */
export function CvViewer({ dict }: { dict: Dictionary }) {
  const t = dict.cv;
  const inline = canShowPdf();

  return (
    <div className={styles.cv}>
      {/* The panel's close button sits at the left end of this bar. */}
      <header className={styles.cvBar}>
        <h2 className={styles.cvName}>{profile.cvFileName}</h2>
      </header>

      {inline ? (
        <iframe className={styles.pdf} src={`${profile.cvPath}#view=FitH`} title={t.title} />
      ) : (
        <div className={styles.pdfFallback}>
          <FileIcon size={48} />
          <p>{t.unsupported}</p>
          <a className="btn btn-ghost" href={profile.cvPath} target="_blank" rel="noopener">
            <ExternalIcon size={18} />
            {t.open}
          </a>
        </div>
      )}

      <DownloadButton dict={dict} />
    </div>
  );
}
