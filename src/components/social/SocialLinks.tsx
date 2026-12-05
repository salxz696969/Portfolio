"use client";

import { isPreviewId, socialLinks, type SocialId } from "@/content/profile";
import type { Dictionary } from "@/i18n";
import { usePreviewClick, type OverlayId } from "@/components/overlays/Overlays";
import { Icon } from "@/components/ui/Icon";
import styles from "./SocialLinks.module.css";

interface SocialLinksProps {
  dict: Dictionary;
  /** "chips" shows the handle next to each icon; "icons" shows icons only. */
  variant: "chips" | "icons";
  /** Show only these links (all by default). */
  only?: readonly SocialId[];
  className?: string;
}

/** The panel a link opens instead of leaving the page, if any. */
const panelFor = (id: SocialId): OverlayId | null =>
  isPreviewId(id) ? id : id === "email" ? "contact" : null;

/**
 * GitHub and LinkedIn open their preview panel first, email the quick message
 * form; a modified click still follows the link.
 */
export function SocialLinks({ dict, variant, only, className }: SocialLinksProps) {
  const previewClick = usePreviewClick();
  const links = only ? socialLinks.filter((link) => only.includes(link.id)) : socialLinks;

  return (
    <ul
      className={`${styles.list} ${styles[variant]} ${className ?? ""}`}
      aria-label={dict.social.listLabel}
    >
      {links.map((link) => {
        const panel = panelFor(link.id);
        return (
          <li key={link.id}>
            <a
              href={link.href}
              aria-label={`${dict.social[link.id]}: ${link.handle}`}
              title={dict.social[link.id]}
              {...(link.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
              {...(panel ? { onClick: previewClick(panel), "aria-haspopup": "dialog" as const } : {})}
            >
              <Icon name={link.icon} size={variant === "icons" ? 20 : 17} />
              {variant === "chips" && <span>{dict.social[link.id]}</span>}
            </a>
          </li>
        );
      })}
    </ul>
  );
}
