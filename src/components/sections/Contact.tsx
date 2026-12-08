import { socialLinks } from "@/content/profile";
import type { Dictionary } from "@/i18n";
import { ContactForm } from "@/components/contact/ContactForm";
import { LinkLogo } from "@/components/contact/LinkLogo";
import { SectionTitle } from "@/components/ui/SectionTitle";

/**
 * Contact: the message form in iOS filled fields, then a gray button per
 * link, like the hero's GitHub and LinkedIn buttons, two to a row while the
 * text column is wide enough. Without the 3D tour the text takes the full width.
 */
export function Contact({ dict }: { dict: Dictionary }) {
  const t = dict.contact;
  return (
    <section
      id="contact"
      className="flex min-h-screen items-center pt-[calc(var(--nav-h)_+_40px)] pb-20"
      aria-labelledby="contact-title"
    >
      <div className="page-wrap grid grid-cols-[minmax(0,0.75fr)_minmax(0,1.25fr)] items-center gap-12 no-tour:max-w-[820px] no-tour:grid-cols-[minmax(0,1fr)] max-lg:grid-cols-[1fr] max-lg:gap-2">
        <div className="h-[min(56vh,520px)] no-tour:hidden max-lg:h-[26vh]" data-tour-anchor="contact" />
        <div className="@container">
          <SectionTitle number={5} id="contact-title">
            {t.title}
          </SectionTitle>

          <ContactForm dict={dict} />

          <ul
            className="mt-[26px] grid list-none grid-cols-2 gap-2.5 p-0 @max-[420px]:grid-cols-1"
            aria-label={dict.social.listLabel}
          >
            {socialLinks.map((link) => (
              <li key={link.id}>
                <a
                  className="btn btn-ghost h-12 w-full justify-start px-4"
                  href={link.href}
                  data-tooltip={`${dict.social[link.id]}: ${link.handle}`}
                  {...(link.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                >
                  <LinkLogo id={link.id} />
                  <span className="overflow-hidden text-ellipsis">{link.handle}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
