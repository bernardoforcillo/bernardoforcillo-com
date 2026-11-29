/**
 * The anchor for a heading: lower case, accents dropped, every run of other
 * characters turned into one hyphen. Shared by the markdown plugin that sets
 * heading ids and by the structured-data extractors that link to them, so
 * both produce the same id for the same heading.
 */
export const slugify = (text: string): string =>
  text
    .normalize('NFKD')
    // Drop the combining marks NFKD split off: é becomes e.
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

/**
 * Hands out unique anchors in document order: the second "Scope" heading
 * becomes `scope-2`. One instance per document.
 */
export const createSlugger = () => {
  const seen = new Map<string, number>();
  return (text: string): string => {
    const base = slugify(text) || 'section';
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    return count === 0 ? base : `${base}-${count + 1}`;
  };
};
