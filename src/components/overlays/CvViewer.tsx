"use client";

import { profile } from "@/content/profile";
import type { Dictionary } from "@/i18n";
import { DownloadIcon, ExternalIcon, FileIcon } from "./glyphs";
import styles from "./Overlays.module.css";

/**
 * Whether the browser can show a PDF inside the page. Phones mostly can't
 * (Android has no inline viewer, iOS shows only the first page), so they get
 * the open and download buttons instead.
 */
function canShowPdf() {
  if (navigator.pdfViewerEnabled === false) return false;
  return !window.matchMedia("(max-width: 640px), (pointer: coarse) and (max-width: 1024px)").matches;
}

/** The CV, shown in the page, with a download button. Only mounted while its panel is open. */
export function CvViewer({ dict }: { dict: Dictionary }) {
  const t = dict.cv;
  const inline = canShowPdf();
  const fileName = profile.cvPath.split("/").pop();

  return (
    <div className={styles.cv}>
      <header className={styles.head}>
        <h2 className={styles.title}>
          <FileIcon />
          {t.title}
        </h2>
        <div className={styles.headActions}>
          <a className="btn btn-small btn-ghost" href={profile.cvPath} target="_blank" rel="noopener">
            <ExternalIcon />
            <span className={styles.hideNarrow}>{t.open}</span>
          </a>
          <a className="btn btn-small btn-primary" href={profile.cvPath} download={fileName}>
            <DownloadIcon />
            {t.download}
          </a>
        </div>
      </header>

      {inline ? (
        <iframe className={styles.pdf} src={`${profile.cvPath}#view=FitH`} title={t.title} />
      ) : (
        <div className={styles.pdfFallback}>
          <FileIcon size={48} />
          <p>{t.unsupported}</p>
          <div className={styles.row}>
            <a className="btn btn-ghost" href={profile.cvPath} target="_blank" rel="noopener">
              <ExternalIcon />
              {t.open}
            </a>
            <a className="btn btn-primary" href={profile.cvPath} download={fileName}>
              <DownloadIcon />
              {t.download}
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
