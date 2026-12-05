"use client";

import { socialLinks, type SocialId } from "@/content/profile";
import type { Dictionary } from "@/i18n";
import { usePanelClick, type OverlayId } from "@/components/overlays/Overlays";
import { Icon } from "@/components/ui/Icon";
import { ChatCircle } from "@/components/ui/icons";
import styles from "./SocialLinks.module.css";

interface SocialLinksProps {
  dict: Dictionary;
  /**
   * "chips" shows the name next to each icon; "buttons" does too, as gray
   * iOS-style buttons; "icons" shows icons only.
   */
  variant: "chips" | "buttons" | "icons";
  /** Show only these links (all by default). */
  only?: readonly SocialId[];
  className?: string;
}

/** The panel a link opens instead of leaving the page, if any. */
const panelFor = (id: SocialId): OverlayId | null =>
  id === "email" ? "contact" : null;

/**
 * GitHub and LinkedIn open in a new tab; email opens the quick message form
 * (a modified click still follows the mailto link).
 */
export function SocialLinks({ dict, variant, only, className }: SocialLinksProps) {
  const panelClick = usePanelClick();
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
              className={variant === "buttons" ? "btn btn-ghost" : undefined}
              href={link.href}
              aria-label={`${dict.social[link.id]}: ${link.handle}`}
              data-tooltip={dict.social[link.id]}
              data-tooltip-side={variant === "icons" ? "left" : undefined}
              {...(link.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
              {...(panel ? { onClick: panelClick(panel), "aria-haspopup": "dialog" as const } : {})}
            >
              {panel === "contact" ? (
                // It opens the message form, so it shows that form's bubble, not an envelope.
                <ChatCircle size={variant === "icons" ? 20 : 17} className={variant === "buttons" ? "btn-glyph" : undefined} />
              ) : (
                <Icon
                  name={link.icon}
                  size={variant === "icons" ? 20 : 17}
                  brand={link.id === "linkedin"}
                  inline={variant === "buttons"}
                  className={variant === "buttons" && link.id === "github" ? styles.githubLogo : undefined}
                />
              )}
              {variant !== "icons" && <span>{dict.social[link.id]}</span>}
            </a>
          </li>
        );
      })}
    </ul>
  );
}
