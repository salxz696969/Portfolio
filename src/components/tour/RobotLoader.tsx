"use client";

import LoaderCircle from "lucide-react/icons/loader-circle";
import type { Dictionary } from "@/i18n";
import { loadingProgress, useTourLoading } from "./loading";
import styles from "./RobotLoader.module.css";

/**
 * The robot's head as a flat 2D drawing in HTML and CSS (it shows before three.js and the
 * model have arrived), standing where the robot will land, with the loading
 * log on its screen. Only shown with the tour on; it fades out as the 3D robot
 * flies in.
 */
export function RobotLoader({ dict }: { dict: Dictionary }) {
  const loading = useTourLoading();
  const text = dict.hero.loading;
  const progress = loadingProgress(loading);
  const models =
    loading.models === null ? "…" : loading.models >= 1 ? text.ok : `${Math.round(loading.models * 100)}%`;

  return (
    <div className={styles.robot} data-done={loading.ready || undefined} role="status">
      <div className={styles.bob}>
        <div className={styles.antenna} aria-hidden="true">
          <span className={styles.ball} />
          <span className={styles.stem} />
        </div>
        <div className={styles.head}>
          <span className={styles.ear} data-side="left" aria-hidden="true" />
          <span className={styles.ear} data-side="right" aria-hidden="true" />
          <div className={styles.screen}>
            <p className={styles.title}>{text.title}</p>
            <ul className={styles.steps}>
              <Step label={text.engine} done={loading.engine} status={loading.engine ? text.ok : "…"} />
              <Step label={text.models} done={(loading.models ?? 0) >= 1} status={models} />
              <Step label={text.landing} done={loading.ready} status={loading.ready ? text.ok : ""} />
            </ul>
            <div className={styles.bar} aria-hidden="true">
              <span style={{ transform: `scaleX(${progress})` }} />
            </div>
          </div>
        </div>
        <span className={styles.neck} aria-hidden="true" />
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

/** Stands in for the scroll hint while the page is locked. */
export function LoadingHint({ dict }: { dict: Dictionary }) {
  return (
    <div className={styles.hint}>
      <LoaderCircle className={styles.spinner} aria-hidden="true" />
      {dict.hero.loading.hint}
    </div>
  );
}
