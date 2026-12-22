"use client";

import { useState } from "react";
import LoaderCircle from "lucide-react/icons/loader-circle";
import type { Dictionary } from "@/i18n";
import { loadingProgress, useTourLoading } from "./loading";

/** The grey panels on the sides of the head. */
const EAR = "absolute top-[31%] h-[32%] w-[4.5cqi] rounded-[1.2cqi] bg-(--metal)";

/**
 * The robot's head as a flat 2D drawing in HTML and CSS (it shows before three.js and the
 * model have arrived), standing where the robot will land, with the loading
 * log on its screen. Shaped after the model's head: a white rounded box, a
 * dark screen with a grey rim, grey side panels and an antenna, in flat fills.
 * Only shown with the tour on; it bows out as the 3D robot flies in.
 */
export function RobotLoader({ dict }: { dict: Dictionary }) {
  const loading = useTourLoading();
  // Gone once it has faded out: invisible, its bobbing still cost every frame.
  const [gone, setGone] = useState(false);
  const text = dict.hero.loading;
  const progress = loadingProgress(loading);
  const models =
    loading.models === null ? "…" : loading.models >= 1 ? text.ok : `${Math.round(loading.models * 100)}%`;

  if (gone) return null;
  return (
    <div
      onTransitionEnd={(event) => {
        if (loading.ready && event.target === event.currentTarget && event.propertyName === "opacity") setGone(true);
      }}
      className="@container absolute top-1/2 left-1/2 hidden w-[min(230px,60%)] -translate-1/2 transition-[opacity,translate,scale] duration-450 [--metal:#9aa6b7] [--rim:#b7c1cf] [--shell:#e8edf4] tour:block data-done:pointer-events-none data-done:scale-92 data-done:opacity-0"
      data-done={loading.ready || undefined}
      role="status"
    >
      <div className="flex animate-bob flex-col items-center motion-reduce:animate-none">
        <div className="flex h-[15cqi] flex-col items-center" aria-hidden="true">
          <span className="size-[5cqi] flex-none rounded-full bg-(--shell)" />
          {/* The stem down into the head. */}
          <span className="w-[1.4cqi] flex-1 bg-(--metal)" />
        </div>
        <div className="relative aspect-[1.36] w-full rounded-[13cqi] bg-(--shell)">
          <span className={`${EAR} -left-[3.5cqi]`} aria-hidden="true" />
          <span className={`${EAR} -right-[3.5cqi]`} aria-hidden="true" />
          {/* The screen inside a grey rim. It is dark in both themes, so its
              text keeps the dark theme's colours. */}
          <div className="absolute inset-[10%_7.5%_13%] flex flex-col justify-center overflow-hidden rounded-[8cqi] border-[length:1.2cqi] border-(--rim) bg-[#030915] px-[6cqi] font-code text-[clamp(8.5px,4.2cqi,11px)] leading-[1.5] text-robot-accent [--accent-rgb:var(--robot-accent-rgb)] [--accent:var(--robot-accent)] [--muted-2:#6f7f9d] [--muted:#a6b2c8] [--text:#e6eef9]">
            <p className="mb-[0.5em] text-fg">{text.title}</p>
            <ul className="grid list-none gap-0.5 p-0">
              <Step label={text.engine} done={loading.engine} status={loading.engine ? text.ok : "…"} />
              <Step label={text.models} done={(loading.models ?? 0) >= 1} status={models} />
              <Step label={text.landing} done={loading.ready} status={loading.ready ? text.ok : ""} />
            </ul>
            <div className="mt-[0.8em] h-[3px] overflow-hidden rounded-[2px] bg-[rgb(var(--accent-rgb)/0.15)]" aria-hidden="true">
              <span
                className="block h-full origin-left bg-accent transition-transform duration-350"
                style={{ transform: `scaleX(${progress})` }}
              />
            </div>
          </div>
        </div>
        <span className="h-[4cqi] w-[22%] rounded-b-[1.5cqi] bg-(--metal)" aria-hidden="true" />
      </div>
    </div>
  );
}

function Step({ label, done, status }: { label: string; done: boolean; status: string }) {
  return (
    <li className="flex items-baseline gap-2 text-muted data-done:text-accent" data-done={done || undefined}>
      <span className="text-muted-2" aria-hidden="true">
        &gt;
      </span>
      <span>{label}</span>
      {/* Dotted line from the label to its status, like a terminal boot log. */}
      <span className="min-w-3 flex-1 -translate-y-[0.3em] border-b border-dotted border-current opacity-45" aria-hidden="true" />
      <span className="min-w-[3.5ch] text-right tabular-nums">
        {status || (
          <span className="inline-block h-[1em] w-[0.55em] animate-caret bg-current align-[-0.15em] motion-reduce:animate-none" />
        )}
      </span>
    </li>
  );
}

/**
 * Stands in for the scroll hint while the page is locked; not without the
 * robot, as then nothing is on its way.
 */
export function LoadingHint({ dict }: { dict: Dictionary }) {
  return (
    <div className="absolute bottom-[30px] left-1/2 hidden -translate-x-1/2 items-center gap-2.5 font-code text-[0.8rem] whitespace-nowrap text-muted-2 phone:[html[data-tour=on][data-tour-loading]_&]:flex">
      <LoaderCircle className="size-[1.4em] animate-spin text-accent motion-reduce:animate-none" aria-hidden="true" />
      {dict.hero.loading.hint}
    </div>
  );
}
