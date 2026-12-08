"use client";

import Mail from "lucide-react/icons/mail";
import { socialLinks, type SocialId } from "@/content/profile";
import type { Dictionary } from "@/i18n";
import { usePanelClick, type OverlayId } from "@/components/overlays/Overlays";
import { Icon } from "@/components/ui/Icon";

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

/** Each variant's list and link classes. Icon-only links lift on hover a shade brighter. */
const VARIANT = {
  chips: {
    list: "gap-2.5",
    link: "inline-flex h-[42px] items-center gap-2 rounded-xl border border-line bg-[rgb(var(--glass-rgb)/0.45)] px-3.5 font-code text-[0.8rem] text-muted transition-[color,border-color,translate] duration-200 hover:-translate-y-0.5 hover:border-line-strong hover:text-accent",
  },
  buttons: { list: "gap-3", link: "btn btn-ghost" },
  icons: {
    list: "flex-col items-center gap-2.5",
    link: "grid size-[38px] place-items-center rounded-[10px] text-muted transition-[color,translate] duration-200 hover:-translate-y-0.5 hover:text-fg",
  },
} as const;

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
      className={`flex list-none flex-wrap p-0 ${VARIANT[variant].list} ${className ?? ""}`}
      aria-label={dict.social.listLabel}
    >
      {links.map((link) => {
        const panel = panelFor(link.id);
        const label = panel === "contact" ? dict.hero.contact : dict.social[link.id];
        return (
          <li key={link.id}>
            <a
              className={VARIANT[variant].link}
              href={link.href}
              aria-label={panel ? label : `${label}: ${link.handle}`}
              data-tooltip={label}
              data-tooltip-side={variant === "icons" ? "left" : undefined}
              {...(link.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
              {...(panel ? { onClick: panelClick(panel), "aria-haspopup": "dialog" as const } : {})}
            >
              {panel === "contact" ? (
                <Mail
                  size={variant === "icons" ? 20 : 17}
                  className={variant === "icons" ? "solid-mail" : "btn-glyph solid-mail"}
                  aria-hidden="true"
                />
              ) : (
                <Icon
                  name={link.icon}
                  size={variant === "icons" ? 20 : 17}
                  brand={link.id === "linkedin"}
                  inline={variant !== "icons"}
                />
              )}
              {variant !== "icons" && <span>{label}</span>}
            </a>
          </li>
        );
      })}
    </ul>
  );
}
