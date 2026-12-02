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
  return (
    <section id="stack" className={styles.stack} aria-labelledby="stack-title">
      <div className={styles.inner}>
        <div className={`container ${styles.head}`}>
          <SectionTitle number={2} id="stack-title">
            {dict.stack.title}
          </SectionTitle>
          <p className={styles.hint}>{dict.stack.hint}</p>
        </div>

        <ol className={styles.steps} aria-hidden="true">
          {stack.map((group, i) => (
            <li key={group.id} data-tour-step>
              <span>{String(i + 1).padStart(2, "0")}</span>
              {dict.stack.groups[group.id]}
            </li>
          ))}
        </ol>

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
