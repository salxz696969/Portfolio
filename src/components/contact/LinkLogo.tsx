import type { SocialId } from "@/content/profile";
import { Icon } from "@/components/ui/Icon";
import { Phone } from "@/components/ui/icons";
import styles from "./LinkLogo.module.css";

/**
 * Each contact link's logo, sized to the text beside it: GitHub's and
 * LinkedIn's marks, Gmail's own logo (public/brand/gmail.svg) and a handset
 * on iOS's green Phone tile.
 */
export function LinkLogo({ id }: { id: SocialId }) {
  switch (id) {
    case "github":
      return <Icon name="github" inline className={styles.github} />;
    case "linkedin":
      return <Icon name="linkedin" brand inline />;
    case "email":
      // eslint-disable-next-line @next/next/no-img-element -- a static export: no image optimiser
      return <img className={styles.gmail} src="/brand/gmail.svg" alt="" />;
    case "phone":
      return (
        <span className={styles.phone}>
          <Phone />
        </span>
      );
  }
}
