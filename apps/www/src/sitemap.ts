import type {
  ConventionContext,
  MetadataRoute,
} from '@bernardoforcillo/vite-seo';

export default (ctx: ConventionContext): MetadataRoute.Sitemap => {
  // Build set of URLs from content to avoid duplicates from pages
  const contentUrls = new Set(ctx.content.map((e) => e.url));

  // Map of URL to last modified date - prioritize content dates
  const urlDates = new Map<string, Date>();

  // Process content entries (blog posts, notes, etc.) - these have explicit dates
  for (const entry of ctx.content) {
    // Use updated date if available, otherwise use date
    const dateStr = entry.updated ?? entry.date;
    if (dateStr) {
      urlDates.set(entry.url, new Date(dateStr));
    }
  }

  // Process prerendered pages (only if not already in content)
  for (const page of ctx.pages) {
    if (contentUrls.has(page.url)) continue;

    // Use updated date if available, otherwise use date
    const dateStr = page.updated ?? page.date;
    if (dateStr) {
      urlDates.set(page.url, new Date(dateStr));
    }
  }

  // Generate sitemap entries from both content and pages
  const allEntries = [...ctx.content, ...ctx.pages];
  const uniqueUrls = new Set<string>();
  const siteUrl = ctx.siteUrl ?? 'https://bernardoforcillo.com';

  return allEntries
    .filter((entry) => {
      if (uniqueUrls.has(entry.url)) return false;
      uniqueUrls.add(entry.url);
      return true;
    })
    .map((entry) => ({
      url: `${siteUrl}${entry.url === '/' ? '' : entry.url}`,
      lastModified: urlDates.get(entry.url),
    }));
};
