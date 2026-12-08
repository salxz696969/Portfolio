"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { getDocument, GlobalWorkerOptions } from "pdfjs-dist";
import { EventBus, LinkTarget, PDFLinkService, PDFViewer } from "pdfjs-dist/web/pdf_viewer.mjs";
import "pdfjs-dist/web/pdf_viewer.css";
import { ArrowSquareOut, MagnifyingGlassMinus, MagnifyingGlassPlus } from "@/components/ui/icons";
import { profile } from "@/content/profile";
import type { Dictionary } from "@/i18n";
import styles from "./Overlays.module.css";
import { PDF_STATUS } from "./pdfStatus";

/** Zoom out and in round the current zoom, on a pop-up gray pill at the bottom centre. */
const ZOOM_BUTTON =
  "btn btn-small w-8 rounded-[10px] bg-transparent p-0 text-fg hover:bg-(--popup-inset-hover) hover:filter-none focus-visible:bg-(--popup-inset-hover) focus-visible:outline-2 focus-visible:outline-accent";

// Bypass immutable responses cached with the old content type.
const workerUrl = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
GlobalWorkerOptions.workerSrc = `${workerUrl}?v=2`;

const ZOOM_STEP = 1.25;

function zoomFromCenter(viewer: PDFViewer, factor: number) {
  const page = viewer.getPageView(viewer.currentPageNumber - 1)?.div;
  if (!page) return;

  const viewport = viewer.container;
  const bounds = viewport.getBoundingClientRect();
  const centerX = bounds.left + viewport.clientWidth / 2;
  const centerY = bounds.top + viewport.clientHeight / 2;
  const before = page.getBoundingClientRect();
  const pageX = (centerX - before.left) / before.width;
  const pageY = (centerY - before.top) / before.height;

  const nextScale = Math.min(4, Math.max(0.2, viewer.currentScale * factor));
  viewer.updateScale({ scaleFactor: nextScale / viewer.currentScale, drawingDelay: 80 });

  // Keep the same point under the center, even when the page changes from centered to scrollable.
  const after = page.getBoundingClientRect();
  viewport.scrollLeft += after.left + pageX * after.width - centerX;
  viewport.scrollTop += after.top + pageY * after.height - centerY;
}

export function PdfPreview({ copy }: { copy: Dictionary["cv"] }) {
  const scroll = useRef<HTMLDivElement>(null);
  const pages = useRef<HTMLDivElement>(null);
  const viewerRef = useRef<PDFViewer>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");
  const [percent, setPercent] = useState(100);

  useEffect(() => {
    const container = scroll.current;
    const viewerElement = pages.current;
    if (!container || !viewerElement) return;

    const controller = new AbortController();
    const { signal } = controller;
    const eventBus = new EventBus();
    const linkService = new PDFLinkService({ eventBus, externalLinkTarget: LinkTarget.BLANK });
    const options = {
      container,
      viewer: viewerElement,
      eventBus,
      linkService,
      abortSignal: signal,
      removePageBorders: true,
    };
    const viewer = new PDFViewer(options);
    viewerRef.current = viewer;
    linkService.setViewer(viewer);

    eventBus.on("pagesinit", () => {
      viewer.currentScaleValue = "page-fit";
      setStatus("ready");
    }, { signal });

    eventBus.on("scalechanging", ({ scale }: { scale: number }) => {
      setPercent(Math.round(scale * 100));
    }, { signal });

    const resize = new ResizeObserver(() => {
      if (viewer.currentScaleValue === "page-fit") viewer.currentScaleValue = "page-fit";
    });
    resize.observe(container);

    container.addEventListener("wheel", (event) => {
      // Trackpad pinch arrives as a wheel event with Ctrl held in Chromium.
      if (!event.ctrlKey) return;
      event.preventDefault();
      const delta = event.deltaMode ? Math.sign(event.deltaY) * 24 : event.deltaY;
      zoomFromCenter(viewer, Math.exp(-delta / 180));
    }, { passive: false, signal });

    const loading = getDocument({ url: profile.cvPath });
    void loading.promise.then((pdf) => {
      if (signal.aborted) return;
      linkService.setDocument(pdf);
      viewer.setDocument(pdf);
    }).catch(() => {
      if (!signal.aborted) setStatus("failed");
    });

    return () => {
      resize.disconnect();
      viewer.setDocument(null);
      viewerRef.current = null;
      controller.abort();
      void loading.destroy();
    };
  }, []);

  function zoom(factor: number) {
    if (viewerRef.current) zoomFromCenter(viewerRef.current, factor);
  }

  function zoomWithKey(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "+" && event.key !== "=" && event.key !== "-") return;
    event.preventDefault();
    zoom(event.key === "-" ? 1 / ZOOM_STEP : ZOOM_STEP);
  }

  return (
    <>
      <div ref={scroll} className="absolute inset-3 overflow-auto overscroll-contain [overflow-anchor:none] max-sm:inset-1.5" role="region" aria-label={copy.title} tabIndex={0} onKeyDown={zoomWithKey}>
        <div ref={pages} className={`pdfViewer ${styles.pdfPages}`} />
      </div>
      {status === "loading" && <p className={PDF_STATUS} role="status">{copy.loading}</p>}
      {status === "failed" && (
        <div className={PDF_STATUS}>
          <p role="status">{copy.previewFailed}</p>
          <a className="btn btn-primary" href={profile.cvPath} target="_blank" rel="noopener">
            <ArrowSquareOut className="btn-glyph" />
            {copy.open}
          </a>
        </div>
      )}
      {status === "ready" && (
        <div className="absolute bottom-5 left-1/2 flex -translate-x-1/2 items-center gap-0.5 rounded-[14px] bg-(--popup) p-1 shadow-(--popup-shadow) max-sm:bottom-3">
          <button className={ZOOM_BUTTON} type="button" aria-label={copy.zoomOut} data-tooltip="" onClick={() => zoom(1 / ZOOM_STEP)}>
            <MagnifyingGlassMinus className="btn-glyph" />
          </button>
          <span className="min-w-11 text-center font-code text-[12px] text-muted tabular-nums" aria-hidden="true">
            {percent}%
          </span>
          <button className={ZOOM_BUTTON} type="button" aria-label={copy.zoomIn} data-tooltip="" onClick={() => zoom(ZOOM_STEP)}>
            <MagnifyingGlassPlus className="btn-glyph" />
          </button>
        </div>
      )}
    </>
  );
}
