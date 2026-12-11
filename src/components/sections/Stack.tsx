import type { CSSProperties } from "react";
import { stack } from "@/content/stack";
import type { Dictionary } from "@/i18n";
import { Icon } from "@/components/ui/Icon";
import { SectionTitle } from "@/components/ui/SectionTitle";

/**
 * Tech stack. With the 3D tour on, this section is pinned and the robot
 * presents hologram panels drawn in the placeholder; the list below stays for
 * screen readers. Without it, the list is the visible version.
 *
 * With the tour on, the section is a pinned full-screen stage. On narrow
 * screens the drum stands with the robot under it, raised a little so the
 * pair sits midway between the title and the bottom of the screen. Tablets
 * keep the drum clear of the compact rail down the left edge (16-64px).
 */
export function Stack({ dict }: { dict: Dictionary }) {
  // Reserve the scroll range in the HTML so later section anchors have the
  // same position before and after the tour starts.
  const travel = (stack.length - 1) * 80;
  return (
    <section
      id="stack"
      className="relative pt-[calc(var(--nav-h)_+_40px)] pb-20 tour:h-[calc(100svh_+_var(--stack-travel))] tour:p-0"
      aria-labelledby="stack-title"
      // svh, not dvh: dvh changes as the mobile toolbars slide, which would
      // move every section below mid-scroll.
      style={{ "--stack-travel": `${travel}svh` } as CSSProperties}
    >
      <div className="relative tour:sticky tour:top-0 tour:h-svh tour:overflow-hidden" data-tour-stack-view>
        <div className="page-wrap tour:pt-[calc(var(--nav-h)_+_22px)]">
          <SectionTitle number={2} id="stack-title">
            {dict.stack.title}
          </SectionTitle>
        </div>

        <div
          className="hidden tour:absolute tour:top-[58%] tour:left-[55%] tour:block tour:h-[min(62vh,600px)] tour:w-[min(74vw,980px)] tour:-translate-1/2 max-lg:tour:top-[55%] max-lg:tour:left-[calc(50%_+_32px)] max-lg:tour:h-[64vh] max-lg:tour:w-[calc(94vw_-_64px)] max-phone:tour:left-1/2 max-phone:tour:w-[94vw]"
          data-tour-anchor="ring"
          aria-hidden="true"
        />

        {/* With the tour on: visually hidden, still read by screen readers. */}
        <div className="page-wrap mt-8 grid grid-cols-[repeat(auto-fit,minmax(250px,1fr))] gap-3.5 tour:absolute tour:m-0 tour:size-px tour:overflow-hidden tour:[clip-path:inset(50%)]">
          {stack.map((group) => (
            <div key={group.id} className="rounded-[14px] border border-line bg-[rgb(var(--glass-rgb)/0.5)] p-[18px]">
              <h3 className="font-code text-[0.8rem] font-normal text-accent">{dict.stack.groups[group.id]}</h3>
              <ul className="mt-3 flex list-none flex-wrap gap-2 p-0">
                {group.items.map((item) => (
                  <li
                    key={item.name}
                    className="inline-flex items-center gap-1.5 rounded-[10px] border border-line px-2.5 py-1.5 text-[0.82rem] [&_svg]:size-(--ico) [&_svg]:flex-none"
                  >
                    <Icon name={item.icon} size={16} brand />
                    {item.name}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
