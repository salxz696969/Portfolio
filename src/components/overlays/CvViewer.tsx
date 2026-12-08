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
      {/* The close button (top left, from the modal) and the download button:
          no title text; the dialog is named by its aria-label. */}
      <header className="flex min-h-[52px] items-center justify-end gap-3 py-2 pr-4 pl-[60px]">
        <a
          className="btn btn-small btn-ghost [--btn-fill:var(--overlay-control-bg)] [--btn-ink:var(--overlay-control-ink)] hover:bg-[color-mix(in_srgb,var(--overlay-control-bg),var(--overlay-control-ink)_16%)]"
          href={profile.cvPath}
          download="Sao_Visal-CV.pdf"
        >
          <Download className="btn-glyph" aria-hidden="true" />
          {dict.cv.download}
        </a>
      </header>
      <div className="relative min-h-0 min-w-0 flex-1 bg-(--pdf-bg) [--scrollbar:rgb(255_255_255/0.25)]">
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
