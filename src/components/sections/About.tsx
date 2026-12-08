import type { ReactNode } from "react";
import type { AboutTile, Dictionary } from "@/i18n";
import { SectionTitle } from "@/components/ui/SectionTitle";
import { Briefcase, Globe, GraduationCap, MapPin } from "@/components/ui/icons";

/**
 * A bento tile on frosted glass. "now" sits on the accent glass (--tile-*)
 * in full-strength button ink: dimmed white failed WCAG contrast on it.
 */
const TILE =
  "m-0 flex flex-col gap-2 rounded-2xl bg-[var(--tile-fill,var(--glass-fill))] p-5 shadow-[var(--tile-shadow,var(--glass-shadow))] frost";
const ACCENT_TILE = "text-button-ink [--tile-fill:var(--glass-accent-fill)] [--tile-shadow:var(--glass-accent-shadow)]";

/** A tile's small label with its icon, sized to the label like every icon beside text (--ico). */
function Label({ icon, children, accent }: { icon: ReactNode; children: ReactNode; accent?: boolean }) {
  return (
    <h3
      className={`mb-0.5 flex items-center gap-[7px] text-[13px] leading-[1.4] font-normal [&_svg]:size-(--ico) [&_svg]:flex-none ${accent ? "text-button-ink" : "text-muted"}`}
    >
      {icon}
      {children}
    </h3>
  );
}

function Tile({
  tile,
  icon,
  accent,
  className = "",
  valueClass = "text-[16px] leading-[1.35] font-semibold",
}: {
  tile: AboutTile;
  icon: ReactNode;
  accent?: boolean;
  className?: string;
  valueClass?: string;
}) {
  return (
    <div className={`${TILE} ${accent ? ACCENT_TILE : ""} ${className}`}>
      <Label icon={icon} accent={accent}>
        {tile.label}
      </Label>
      <p className={valueClass}>{tile.value}</p>
      <p className={`text-[13px] leading-[1.5] ${accent ? "text-button-ink" : "text-muted"}`}>{tile.detail}</p>
    </div>
  );
}

/**
 * A bento: the intro in a wide tile, then now, education, location and
 * languages. Its columns follow its own width, not the window's: three, then
 * two under three ~200px tiles (intro; now | education; location |
 * languages), then one. Without the 3D tour there is no robot, so the text
 * takes the full width.
 */
export function About({ dict }: { dict: Dictionary }) {
  const { about } = dict;
  return (
    <section
      id="about"
      className="flex min-h-screen items-center pt-[calc(var(--nav-h)_+_40px)] pb-20"
      aria-labelledby="about-title"
    >
      <div className="page-wrap grid grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] items-center gap-12 no-tour:max-w-[820px] no-tour:grid-cols-[minmax(0,1fr)] max-lg:grid-cols-[1fr] max-lg:gap-2">
        <div className="h-[min(56vh,520px)] no-tour:hidden max-lg:h-[26vh]" data-tour-anchor="about" />
        <div className="@container">
          <SectionTitle number={1} id="about-title">
            {about.title}
          </SectionTitle>
          <div className="mt-[30px] grid grid-cols-3 gap-3 @max-[630px]:grid-cols-2 @max-[414px]:grid-cols-[1fr]">
            <p className={`${TILE} col-span-2 justify-center text-[1.06rem] leading-[1.6] @max-[414px]:col-auto`}>
              {about.intro}
            </p>
            <Tile
              tile={about.now}
              icon={<Briefcase viewBox="0 24 256 192" />}
              accent
              valueClass="text-[18px] leading-[1.35] font-semibold"
            />
            <Tile tile={about.education} icon={<GraduationCap viewBox="0 24 256 224" />} />
            <Tile
              tile={about.location}
              icon={<MapPin viewBox="0 16 256 224" />}
              valueClass="text-[24px] leading-[1.15] font-bold tracking-(--tracking-tight)"
            />
            <div className={TILE}>
              <Label icon={<Globe viewBox="0 24 256 208" />}>{about.languages.label}</Label>
              {/* A continuous bar per language with the proficiency label at its end. */}
              <ul className="grid list-none grid-cols-[max-content_minmax(16px,1fr)_max-content] items-center gap-x-1.5 gap-y-2 p-0 text-[14px]">
                {about.languages.items.map((item) => (
                  <li key={item.name} className="col-span-full grid grid-cols-subgrid items-center">
                    <span className="font-semibold">{item.name}</span>
                    <span className="h-[5px] rounded-[3px] bg-fill-strong" aria-hidden="true">
                      <span className="block h-full rounded-[inherit] bg-accent" style={{ width: `${item.fill}%` }} />
                    </span>
                    <span className="text-[12px] whitespace-nowrap text-muted">{item.level}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
