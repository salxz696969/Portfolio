import styles from "./SectionTitle.module.css";

interface SectionTitleProps {
  number: number;
  children: string;
  id?: string;
}

/** Numbered section heading with the cyan rule that runs off to the right. */
export function SectionTitle({ number, children, id }: SectionTitleProps) {
  return (
    <h2 className={styles.title} id={id}>
      <span className={styles.number} aria-hidden="true">
        {String(number).padStart(2, "0")}.
      </span>
      {children}
    </h2>
  );
}
