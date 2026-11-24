import { profile } from "@/content/profile";
import type { Dictionary } from "@/i18n";
import styles from "./Footer.module.css";

export function Footer({ dict }: { dict: Dictionary }) {
  return (
    <footer className={styles.footer}>
      <div className={`container ${styles.inner}`}>
        <p>
          © {new Date().getFullYear()} {dict.footer.built}
        </p>
        <p>
          {dict.footer.terminal}{" "}
          <a href={profile.tuiUrl} target="_blank" rel="noopener noreferrer">
            {profile.tuiUrl.replace("https://", "")} ↗
          </a>
        </p>
      </div>
    </footer>
  );
}
