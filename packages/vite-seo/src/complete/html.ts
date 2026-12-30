/** `title` without the site name at its end, as in "Blog | Example". */
export function stripSiteName(title: string, name?: string): string {
  if (!name) return title;
  const suffix = ['|', '-', '–', '—']
    .map((separator) => ` ${separator} ${name}`)
    .find((end) => title.endsWith(end));
  return suffix ? title.slice(0, -suffix.length) : title;
}
