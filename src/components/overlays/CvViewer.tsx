"use client";

import Download from "lucide-react/icons/download";
import { lazy, Suspense } from "react";
import { profile } from "@/content/profile";
import type { Dictionary } from "@/i18n";
import { PDF_STATUS } from "./pdfStatus";

const PdfPreview = lazy(() => import("./PdfPreview").then(({ PdfPreview }) => ({ default: PdfPreview })));

export function CvViewer({ dict }: { dict: Dictionary }) {
  return (
    <>
      {/* The bar holds only the modal's close button (top right): no title
          text; the dialog is named by its aria-label. */}
      <header className="min-h-[52px]" />
      <div className="relative min-h-0 min-w-0 flex-1 bg-(--popup-well) [--scrollbar:color-mix(in_srgb,var(--text)_25%,transparent)]">
        {/* Download, icon only, in the bottom right corner, level with the zoom pill. */}
        <a
          className="btn btn-primary absolute right-5 bottom-[18px] z-1 w-11 p-0 max-sm:right-3 max-sm:bottom-2.5"
          href={profile.cvPath}
          download="Sao_Visal-CV.pdf"
          aria-label={dict.cv.download}
          data-tooltip=""
        >
          <Download className="btn-glyph" aria-hidden="true" />
        </a>
        <Suspense
          fallback={
            <p className={PDF_STATUS} role="status">
              {dict.cv.loading}
            </p>
          }
        >
          <PdfPreview copy={dict.cv} />
        </Suspense>
      </div>
    </>
  );
}
