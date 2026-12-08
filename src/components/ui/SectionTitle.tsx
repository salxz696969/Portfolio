interface SectionTitleProps {
  number: number;
  children: string;
  id?: string;
}

/**
 * The section heading: the number as a small label over the title, after a
 * short accent bar (no words, so every language works). The bar is as thick
 * as the one over each project's name (Projects.tsx).
 */
export function SectionTitle({ number, children, id }: SectionTitleProps) {
  return (
    <h2
      className="flex flex-col items-start gap-[0.25em] text-[clamp(1.7rem,3.2vw,2.4rem)] leading-(--leading-tight) font-bold tracking-(--tracking-tight)"
      id={id}
    >
      <span
        className="text-[0.4em] font-semibold tracking-[0.12em] text-muted before:mr-[0.6em] before:inline-block before:h-1 before:w-[1.6em] before:bg-accent before:align-middle"
        aria-hidden="true"
      >
        {String(number).padStart(2, "0")}.
      </span>
      {children}
    </h2>
  );
}
