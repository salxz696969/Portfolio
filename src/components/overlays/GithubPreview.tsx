"use client";

import { useEffect, useState } from "react";
import { profile } from "@/content/profile";
import type { Dictionary } from "@/i18n";
import { Icon } from "@/components/ui/Icon";
import { ExternalIcon, PinIcon, StarIcon } from "./glyphs";
import styles from "./Overlays.module.css";

interface GithubUser {
  login: string;
  name: string | null;
  avatar_url: string;
  bio: string | null;
  location: string | null;
  public_repos: number;
  followers: number;
  following: number;
}

interface GithubRepo {
  name: string;
  description: string | null;
  language: string | null;
  stargazers_count: number;
  html_url: string;
  fork: boolean;
  pushed_at: string;
}

interface GithubProfile {
  user: GithubUser;
  repos: GithubRepo[];
}

const API = "https://api.github.com";
const REPO_COUNT = 6;

/** GitHub's colours for the languages these repositories use. */
const LANGUAGE_COLORS: Record<string, string> = {
  TypeScript: "#3178c6",
  JavaScript: "#f1e05a",
  Python: "#3572a5",
  Java: "#b07219",
  Dart: "#00b4ab",
  Go: "#00add8",
  HTML: "#e34c26",
  CSS: "#663399",
  Vue: "#41b883",
  PHP: "#4f5d95",
  "C++": "#f34b7d",
  C: "#555555",
  Kotlin: "#a97bff",
  Shell: "#89e051",
};

// One request per visit: GitHub allows 60 an hour per visitor without a token.
let request: Promise<GithubProfile> | null = null;

function loadProfile(): Promise<GithubProfile> {
  request ??= (async () => {
    const get = async <T,>(path: string): Promise<T> => {
      const response = await fetch(`${API}${path}`, { headers: { Accept: "application/vnd.github+json" } });
      if (!response.ok) throw new Error(`GitHub ${response.status}`);
      return (await response.json()) as T;
    };
    const handle = encodeURIComponent(profile.githubHandle);
    const [user, repos] = await Promise.all([
      get<GithubUser>(`/users/${handle}`),
      get<GithubRepo[]>(`/users/${handle}/repos?sort=pushed&per_page=100`),
    ]);
    const own = repos
      .filter((repo) => !repo.fork)
      .sort((a, b) => Date.parse(b.pushed_at) - Date.parse(a.pushed_at))
      .slice(0, REPO_COUNT);
    return { user, repos: own };
  })();
  // Let a later opening try again after a failure.
  request.catch(() => {
    request = null;
  });
  return request;
}

type State = { status: "loading" } | { status: "ready"; data: GithubProfile } | { status: "failed" };

/** A live look at the GitHub profile (from GitHub's public API), with a link to the real page. */
export function GithubPreview({ dict }: { dict: Dictionary }) {
  const t = dict.preview;
  const [state, setState] = useState<State>({ status: "loading" });

  useEffect(() => {
    let live = true;
    loadProfile().then(
      (data) => live && setState({ status: "ready", data }),
      () => live && setState({ status: "failed" }),
    );
    return () => {
      live = false;
    };
  }, []);

  const user = state.status === "ready" ? state.data.user : null;
  const number = (n: number) => n.toLocaleString("en");

  return (
    <div className={styles.profile}>
      <div className={styles.cover} data-site="github" />
      <div className={styles.identity}>
        {/* eslint-disable-next-line @next/next/no-img-element -- static export, remote avatar */}
        <img
          className={styles.avatar}
          src={user?.avatar_url ?? profile.facePath}
          alt=""
          width={112}
          height={112}
        />
        <div className={styles.names}>
          <h2 className={styles.title}>{user?.name ?? dict.person.name}</h2>
          <p className={styles.handle}>
            <Icon name="github" size={15} />@{profile.githubHandle}
          </p>
        </div>
      </div>

      <div className={styles.body}>
        {user?.bio && <p className={styles.bio}>{user.bio}</p>}
        {user && (
          <ul className={styles.stats}>
            <li>
              <b>{number(user.public_repos)}</b> {t.repos}
            </li>
            <li>
              <b>{number(user.followers)}</b> {t.followers}
            </li>
            <li>
              <b>{number(user.following)}</b> {t.following}
            </li>
            {user.location && (
              <li>
                <PinIcon size={14} /> {user.location}
              </li>
            )}
          </ul>
        )}

        {state.status === "loading" && (
          <div className={styles.repos} aria-busy="true" aria-label={t.loading}>
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i} className={`${styles.repo} ${styles.skeleton}`} />
            ))}
          </div>
        )}
        {state.status === "failed" && <p className={styles.note}>{t.failed}</p>}
        {state.status === "ready" && state.data.repos.length > 0 && (
          <>
            <h3 className={styles.sub}>{t.recentRepos}</h3>
            <ul className={styles.repos}>
              {state.data.repos.map((repo) => (
                <li key={repo.name}>
                  <a className={styles.repo} href={repo.html_url} target="_blank" rel="noopener noreferrer">
                    <strong>{repo.name}</strong>
                    <span className={styles.repoText}>{repo.description ?? t.noDescription}</span>
                    <span className={styles.repoMeta}>
                      {repo.language && (
                        <span>
                          <i style={{ background: LANGUAGE_COLORS[repo.language] ?? "var(--muted-2)" }} />
                          {repo.language}
                        </span>
                      )}
                      {repo.stargazers_count > 0 && (
                        <span>
                          <StarIcon size={13} />
                          {repo.stargazers_count}
                        </span>
                      )}
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>

      <footer className={styles.foot}>
        <a className="btn btn-primary" href={profile.github} target="_blank" rel="noopener noreferrer">
          {t.open.replace("{site}", dict.social.github)}
          <ExternalIcon />
        </a>
      </footer>
    </div>
  );
}
