import { getDictionary, locales, type Dictionary } from "@/i18n";

/**
 * A button label that keeps one width in every language: the label of each
 * language is stacked in the same grid cell and only the current one shows,
 * so the button takes the widest and doesn't jump when the language switches.
 * `extra` adds other labels the button can show (like "Downloaded").
 */
export function StableLabel({
  dict,
  pick,
  extra = [],
}: {
  dict: Dictionary;
  pick: (dict: Dictionary) => string;
  extra?: readonly ((dict: Dictionary) => string)[];
}) {
  const shown = pick(dict);
  const all = new Set<string>();
  for (const locale of locales) {
    const other = getDictionary(locale);
    for (const get of [pick, ...extra]) all.add(get(other));
  }
  all.delete(shown);

  return (
    <span className="stable-label">
      <span>{shown}</span>
      {[...all].map((text) => (
        <span key={text} aria-hidden="true">
          {text}
        </span>
      ))}
    </span>
  );
}
