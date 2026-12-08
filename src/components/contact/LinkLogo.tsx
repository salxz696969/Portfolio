import type { SocialId } from "@/content/profile";
import { Icon } from "@/components/ui/Icon";
import { Phone } from "@/components/ui/icons";

/**
 * Each contact link's logo, all the same size beside the text (--ico): GitHub's and
 * LinkedIn's marks, Gmail's own logo (public/brand/gmail.svg) and a handset
 * on iOS's green Phone tile.
 */
export function LinkLogo({ id }: { id: SocialId }) {
  switch (id) {
    case "github":
      return <Icon name="github" inline />;
    case "linkedin":
      return <Icon name="linkedin" brand inline />;
    case "email":
      // eslint-disable-next-line @next/next/no-img-element -- a static export: no image optimiser
      return <img className="ico-logo" src="/brand/gmail.svg" alt="" />;
    case "phone":
      // A white handset on iOS's system green, in a rounded tile the size of
      // the other logos' drawings (globals.css --ico).
      return (
        <span className="m-[calc(var(--ico)*0.0625)] grid size-[calc(var(--ico)*0.875)] flex-none place-items-center rounded-[0.28em] bg-[linear-gradient(#5cf777,#0ebe2c)] text-white [&_svg]:size-[72%]">
          <Phone />
        </span>
      );
  }
}
