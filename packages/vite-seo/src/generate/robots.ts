/** The `robots.txt` of a site that has none of its own. */
import { agentsOf } from '../core/crawlers';

/** Whether each kind of crawler may fetch the site. */
export type RobotsSwitches = {
  search: boolean;
  aiSearch: boolean;
  aiTraining: boolean;
};

export const DEFAULT_ROBOTS: RobotsSwitches = {
  search: true,
  aiSearch: true,
  aiTraining: true,
};

/**
 * `search` speaks for every crawler not named (`*`). The agents of another
 * switch are named only when it differs.
 */
export function robotsTxt(
  switches: RobotsSwitches,
  sitemapUrl?: string,
): string {
  const group = (agents: string[], allowed: boolean) =>
    [
      ...agents.map((agent) => `User-agent: ${agent}`),
      `${allowed ? 'Allow' : 'Disallow'}: /`,
    ].join('\n');
  const blocks = [group(['*'], switches.search)];
  for (const category of ['aiSearch', 'aiTraining'] as const)
    if (switches[category] !== switches.search)
      blocks.push(group(agentsOf(category), switches[category]));
  if (sitemapUrl) blocks.push(`Sitemap: ${sitemapUrl}`);
  return `${blocks.join('\n\n')}\n`;
}
