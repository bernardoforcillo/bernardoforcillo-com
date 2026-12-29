/** What reading a built site and writing its manifest must agree on. */

/** The 404 file of a build is the first of these that exists. */
export const NOT_FOUND = ['404.html', '404/index.html'];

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
