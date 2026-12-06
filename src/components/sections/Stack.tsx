import type { CSSProperties } from "react";
import { stack } from "@/content/stack";
import type { Dictionary } from "@/i18n";
import { Icon } from "@/components/ui/Icon";
import { SectionTitle } from "@/components/ui/SectionTitle";
import styles from "./Stack.module.css";

/**
 * Tech stack. With the 3D tour on, this section is pinned and the robot
 * presents hologram panels drawn in the placeholder; the list below stays for
 * screen readers. Without it, the list is the visible version.
 */
export function Stack({ dict }: { dict: Dictionary }) {
  // Reserve the scroll range in the HTML so later section anchors have the
  // same position before and after the tour starts.
  const travel = (stack.length - 1) * 80;
  return (
    <section
      id="stack"
      className={styles.stack}
      aria-labelledby="stack-title"
      style={{ "--stack-travel": `${travel}dvh` } as CSSProperties}
    >
      <div className={styles.inner} data-tour-stack-view>
        <div className={`container ${styles.head}`}>
          <SectionTitle number={2} id="stack-title">
            {dict.stack.title}
          </SectionTitle>
        </div>

        <div className={styles.ringAnchor} data-tour-anchor="ring" aria-hidden="true" />

        <div className={`container ${styles.list}`}>
          {stack.map((group) => (
            <div key={group.id} className={styles.group}>
              <h3>{dict.stack.groups[group.id]}</h3>
              <ul>
                {group.items.map((item) => (
                  <li key={item.name}>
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
