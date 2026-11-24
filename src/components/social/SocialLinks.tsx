import { socialLinks } from "@/content/profile";
import type { Dictionary } from "@/i18n";
import { Icon } from "@/components/ui/Icon";
import styles from "./SocialLinks.module.css";

interface SocialLinksProps {
  dict: Dictionary;
  /** "chips" shows the handle next to each icon; "icons" shows icons only. */
  variant: "chips" | "icons";
  className?: string;
}

export function SocialLinks({ dict, variant, className }: SocialLinksProps) {
  return (
    <ul
      className={`${styles.list} ${styles[variant]} ${className ?? ""}`}
      aria-label={dict.social.listLabel}
    >
      {socialLinks.map((link) => (
        <li key={link.id}>
          <a
            href={link.href}
            aria-label={`${dict.social[link.id]}: ${link.handle}`}
            title={dict.social[link.id]}
            {...(link.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
          >
            <Icon name={link.icon} size={variant === "icons" ? 20 : 17} />
            {variant === "chips" && <span>{dict.social[link.id]}</span>}
          </a>
        </li>
      ))}
    </ul>
  );
}
