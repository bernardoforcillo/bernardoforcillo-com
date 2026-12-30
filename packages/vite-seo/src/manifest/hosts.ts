/** What reading a built site and writing its manifest must agree on. */

/** The 404 file of a build is the first of these that exists. */
const NOT_FOUND = ['404.html', '404/index.html'];

/** The 404 file: the one the option names, which must exist, or the default. */
export function notFoundFile(
  files: Set<string>,
  option: string | undefined,
): string | undefined {
  if (option === undefined) return NOT_FOUND.find((f) => files.has(f));
  const name = option.replace(/^\.?\//, '');
  if (!files.has(name))
    throw new Error(
      `vite-seo: "manifest.notFound" file "${option}" is not in the build`,
    );
  return name;
}

/** `path` without percent escapes, or as written if one is broken. */
export function decode(path: string): string {
  try {
    return decodeURIComponent(path);
  } catch {
    return path;
  }
}

/** The form in which two host names are compared. */
export const hostKey = (host: string) => host.toLowerCase().replace(/\.$/, '');
