"use client";

import { useEffect, useState } from "react";
import Bot from "lucide-react/icons/bot";
import LoaderCircle from "lucide-react/icons/loader-circle";
import type { Dictionary } from "@/i18n";
import { loadingProgress, unlockScroll, useTourLoading } from "./loading";
import styles from "./RobotLoader.module.css";

/** After this long, the visitor may scroll on without the robot. */
const SKIP_AFTER_MS = 8000;

/**
 * The robot's boot log, standing where the robot will land while the tour
 * loads. Only shown with the tour on; it fades out as the robot flies in.
 */
export function RobotLoader({ dict }: { dict: Dictionary }) {
  const loading = useTourLoading();
  const text = dict.hero.loading;
  const progress = loadingProgress(loading);
  const models =
    loading.models === null ? "…" : loading.models >= 1 ? text.ok : `${Math.round(loading.models * 100)}%`;

  return (
    <div className={styles.card} data-done={loading.ready || undefined} role="status">
      <p className={styles.head}>
        <Bot className={styles.headIcon} aria-hidden="true" />
        <span>
          VISAL.OS <span className={styles.sep}>·</span> {text.title}
        </span>
      </p>
      <ul className={styles.steps}>
        <Step label={text.engine} done={loading.engine} status={loading.engine ? text.ok : "…"} />
        <Step label={text.models} done={(loading.models ?? 0) >= 1} status={models} />
        <Step label={text.landing} done={loading.ready} status={loading.ready ? text.ok : ""} />
      </ul>
      <div className={styles.bar} aria-hidden="true">
        <span style={{ transform: `scaleX(${progress})` }} />
      </div>
    </div>
  );
}

function Step({ label, done, status }: { label: string; done: boolean; status: string }) {
  return (
    <li className={styles.step} data-done={done || undefined}>
      <span className={styles.prompt} aria-hidden="true">
        &gt;
      </span>
      <span>{label}</span>
      <span className={styles.leader} aria-hidden="true" />
      <span className={styles.status}>{status || <span className={styles.cursor} />}</span>
    </li>
  );
}

/** Stands in for the scroll hint while the page is locked; offers a way on after a while. */
export function LoadingHint({ dict }: { dict: Dictionary }) {
  const [canSkip, setCanSkip] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setCanSkip(true), SKIP_AFTER_MS);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className={styles.hint}>
      <span className={styles.hintText}>
        <LoaderCircle className={styles.spinner} aria-hidden="true" />
        {dict.hero.loading.hint}
      </span>
      {canSkip && (
        <button type="button" className={`btn btn-ghost btn-small ${styles.skip}`} onClick={unlockScroll}>
          {dict.hero.loading.skip}
        </button>
      )}
    </div>
  );
}
