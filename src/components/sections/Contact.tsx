import type { Dictionary } from "@/i18n";
import { QuickContact } from "@/components/overlays/QuickContact";
import { SectionTitle } from "@/components/ui/SectionTitle";

/**
 * Contact: the message pop-up's panel, stretched across the text column (the
 * form spreads out and the links go four across once it is wide enough).
 * Without the 3D tour the text takes the full width.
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
          <div className="popup mt-7 rounded-[20px]">
            <QuickContact dict={dict} inSection />
          </div>
        </div>
      </div>
    </section>
  );
}
