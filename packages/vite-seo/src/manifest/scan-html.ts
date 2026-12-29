import { scanPage } from '../core/page';

export type HtmlFacts = {
  /** The `href` of `<link rel=canonical>`, as written. */
  canonical?: string;
  noindex: boolean;
  title?: string;
  description?: string;
};

/** The facts of a page that the manifest records. */
export function scanHtml(html: string): HtmlFacts {
  const { canonical, robots, title, description } = scanPage(html);
  return { canonical, noindex: robots.noindex, title, description };
}
