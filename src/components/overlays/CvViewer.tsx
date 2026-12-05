"use client";

import { useEffect, useState } from "react";
import { profile, socialLinks } from "@/content/profile";
import type { Dictionary } from "@/i18n";
import { LinkLogo } from "@/components/contact/LinkLogo";
import { ArrowSquareOut, FileText } from "@/components/ui/icons";
import type { CvDesign } from "./designs";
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
 * "fab": the filled square floating over the PDF, icon only.
 * "label": a filled button with its word.
 * "text": an iOS nav-bar button, accent text on no fill.
 */
type DownloadLook = "fab" | "label" | "text";

const LOOK_CLASS: Record<DownloadLook, string> = {
  fab: `btn btn-primary ${styles.fab}`,
  label: "btn btn-primary",
  text: styles.textButton ?? "",
};

/**
 * The download button. The browser saves the file straight away (the link
 * keeps its download attribute); the animation only shows it happening: the
 * arrow drops into the tray while a bar fills the button, then a tick.
 */
function DownloadButton({ dict, look = "fab" }: { dict: Dictionary; look?: DownloadLook }) {
  const [state, setState] = useState<DownloadState>("idle");

  useEffect(() => {
    if (state === "idle") return;
    const timer = window.setTimeout(() => setState(state === "busy" ? "done" : "idle"), state === "busy" ? DROP_MS : DONE_MS);
    return () => window.clearTimeout(timer);
  }, [state]);

  const word = state === "done" ? dict.cv.downloaded : dict.cv.download;

  return (
    <a
      className={`${LOOK_CLASS[look]} ${styles.download}`}
      href={profile.cvPath}
      download={profile.cvFileName}
      data-state={state}
      data-tooltip={look === "fab" ? dict.cv.download : undefined}
      data-tooltip-side="below"
      onClick={() => setState("busy")}
    >
      <svg
        className={look === "fab" ? undefined : "btn-glyph"}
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
      {/* The fab is icon only: its words are for screen readers. */}
      <span className={look === "fab" ? "sr-only" : undefined} aria-live="polite">
        {word}
      </span>
    </a>
  );
}

function OpenButton({ dict }: { dict: Dictionary }) {
  return (
    <a className="btn btn-ghost" href={profile.cvPath} target="_blank" rel="noopener">
      <ArrowSquareOut className="btn-glyph" />
      {dict.cv.open}
    </a>
  );
}

/** The PDF itself, or (where it can't show inline) a note, with an open button unless the design has one already. */
function Document({ dict, inline, withOpen = true }: { dict: Dictionary; inline: boolean; withOpen?: boolean }) {
  if (inline) return <iframe className={styles.pdf} src={`${profile.cvPath}#view=FitH`} title={dict.cv.title} />;
  return (
    <div className={styles.pdfFallback}>
      <FileText size={48} />
      <p>{dict.cv.unsupported}</p>
      {withOpen && <OpenButton dict={dict} />}
    </div>
  );
}

/** The CV in its pop-up. Mounted only while open. */
export function CvViewer({ dict, design = "current" }: { dict: Dictionary; design?: CvDesign }) {
  const t = dict.cv;
  const inline = canShowPdf();

  switch (design) {
    // An iOS page sheet: Close | title and file | Download, in a nav bar.
    case "sheet":
      return (
        <div className={styles.cv}>
          <header className={styles.sheetBar}>
            <div className={styles.sheetTitle}>
              <h2>{t.title}</h2>
              <span>{profile.cvFileName}</span>
            </div>
            <DownloadButton dict={dict} look="text" />
          </header>
          <Document dict={dict} inline={inline} />
        </div>
      );

    // Quick Look: the whole screen, the file's name on top, a toolbar below.
    case "viewer":
      return (
        <div className={styles.cv}>
          <header className={styles.cvBar}>
            <h2 className={styles.cvName}>{profile.cvFileName}</h2>
          </header>
          <Document dict={dict} inline={inline} withOpen={false} />
          <footer className={styles.viewerTools}>
            <OpenButton dict={dict} />
            <DownloadButton dict={dict} look="label" />
          </footer>
        </div>
      );

    // A column of facts and actions beside the PDF (on phones, the column alone).
    case "side":
      return (
        <div className={styles.side}>
          <aside className={styles.sideInfo}>
            <span className={styles.fileTile} aria-hidden="true">
              <FileText size={30} />
            </span>
            <h2 className={styles.title}>{t.title}</h2>
            <p className={styles.sideMeta}>
              {dict.person.name} · {dict.person.role}
            </p>
            <p className={styles.sideFile}>{profile.cvFileName}</p>
            <div className={styles.sideActions}>
              <DownloadButton dict={dict} look="label" />
              <OpenButton dict={dict} />
            </div>
            <ul className={styles.sideLinks} aria-label={dict.social.listLabel}>
              {socialLinks
                .filter((link) => link.external)
                .map((link) => (
                  <li key={link.id}>
                    <a className="btn btn-ghost" href={link.href} target="_blank" rel="noopener noreferrer">
                      <LinkLogo id={link.id} />
                      {dict.social[link.id]}
                    </a>
                  </li>
                ))}
            </ul>
          </aside>
          {inline && (
            <div className={styles.sideDoc}>
              <Document dict={dict} inline />
            </div>
          )}
        </div>
      );

    // Its name on top, the PDF filling the panel, a download button in the corner.
    default:
      return (
        <div className={styles.cv}>
          {/* The panel's close button sits at the left end of this bar. */}
          <header className={styles.cvBar}>
            <h2 className={styles.cvName}>{profile.cvFileName}</h2>
          </header>
          <Document dict={dict} inline={inline} />
          <DownloadButton dict={dict} />
        </div>
      );
  }
}
