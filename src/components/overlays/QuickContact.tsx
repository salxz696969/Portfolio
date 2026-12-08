"use client";

import { socialLinks, type SocialId } from "@/content/profile";
import type { Dictionary } from "@/i18n";
import { ContactForm } from "@/components/contact/ContactForm";
import { LinkLogo } from "@/components/contact/LinkLogo";

const ORDER: readonly SocialId[] = ["email", "phone", "linkedin", "github"];
const LINKS = ORDER.map((id) => socialLinks.find((link) => link.id === id)!);

/**
 * The message form in a pop-up, so visitors can write without scrolling to
 * the end, then the links two to a row on the panel's inset glass.
 */
export function QuickContact({ dict }: { dict: Dictionary }) {
  return (
    <div className="px-6 pt-[26px] pb-6 [--contact-placeholder:color-mix(in_srgb,var(--text),var(--muted)_35%)] max-sm:px-[18px] max-sm:pt-6 max-sm:pb-[18px]">
      {/* Clear of the close button in the corner. */}
      <h2 className="pr-10 text-[1.375rem] leading-(--leading-tight) font-bold tracking-[-0.01em]">
        {dict.quickContact.title}
      </h2>
      <ContactForm dict={dict} variant="panel" />
      <ul
        className="mt-[18px] mb-0 grid list-none grid-cols-2 ps-0 gap-2.5 border-t-[0.5px] border-line pt-[18px]"
        aria-label={dict.social.listLabel}
      >
        {LINKS.map(({ id, href, handle, external }) => (
          <li key={id}>
            <a
              className="btn btn-ghost w-full justify-start px-3.5 backdrop-filter-none [--btn-fill:var(--popup-inset)] [--btn-shadow:inset_0_0_0_1px_var(--line)]"
              href={href}
              data-tooltip={handle}
              target={external ? "_blank" : undefined}
              rel={external ? "noopener noreferrer" : undefined}
            >
              <LinkLogo id={id} />
              {id === "phone" ? dict.quickContact.call : dict.social[id]}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
