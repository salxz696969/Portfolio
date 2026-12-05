"use client";

import Download from "lucide-react/icons/download";
import { lazy, Suspense } from "react";
import { profile } from "@/content/profile";
import type { Dictionary } from "@/i18n";
import styles from "./Overlays.module.css";

const PdfPreview = lazy(() => import("./PdfPreview").then(({ PdfPreview }) => ({ default: PdfPreview })));

export function CvViewer({ dict }: { dict: Dictionary }) {
  return (
    <>
      <header className={styles.cvHeader}>
        <h2>{dict.cv.title}</h2>
        <a className="btn btn-small btn-ghost" href={profile.cvPath} download="Sao_Visal-CV.pdf">
          <Download className="btn-glyph" aria-hidden="true" />
          {dict.cv.download}
        </a>
      </header>
      <div className={styles.pdf}>
        <Suspense fallback={<p className={styles.pdfStatus} role="status">{dict.cv.loading}</p>}>
          <PdfPreview copy={dict.cv} />
        </Suspense>
      </div>
    </>
  );
}
