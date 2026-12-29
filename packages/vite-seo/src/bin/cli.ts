/**
 * `vite-seo finalize <dist>`: run after the whole build of the app.
 * `vite-seo check <dist>`: report what is wrong with the built site.
 */
import { rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { formatJson, formatSarif, formatText, summary } from '../check/format';
import { ALL_RULES, RULE_IDS, checkSite } from '../check/run';
import type { CheckConfig, Severity } from '../check/types';
import { loadSite } from '../core/site';
import { INPUTS_FILE, readManifestInputs } from '../manifest/collect';
import { finalizeManifest } from '../manifest/finalize';
import { precompress } from '../manifest/precompress';

const USAGE = [
  'usage: vite-seo finalize <dist>',
  '       vite-seo check <dist> [--origin <url>] [--format text|json|sarif] [--output <file>] [--rule <id>=error|warning|off]... [--ignore <path-prefix>]...',
].join('\n');

type Log = (message: string) => void;

const FORMATS = ['text', 'json', 'sarif'] as const;
type Format = (typeof FORMATS)[number];
const LEVELS = ['error', 'warning', 'off'] as const;

type CheckArgs = {
  dist: string;
  origin?: string;
  format: Format;
  output?: string;
  config: CheckConfig & { rules: Record<string, Severity | 'off'> };
};

/** The arguments of `check`, or undefined when they are wrong. */
function parseCheck(args: string[]): CheckArgs | undefined {
  let dist: string | undefined;
  const parsed: Omit<CheckArgs, 'dist'> = {
    format: 'text',
    config: { rules: {}, ignore: [] },
  };
  for (let i = 0; i < args.length; i++) {
    const arg = args[i] as string;
    if (!arg.startsWith('--')) {
      if (dist !== undefined) return undefined;
      dist = arg;
      continue;
    }
    const value = args[++i];
    if (value === undefined) return undefined;
    switch (arg) {
      case '--origin':
        parsed.origin = value;
        break;
      case '--format':
        if (!(FORMATS as readonly string[]).includes(value)) return undefined;
        parsed.format = value as Format;
        break;
      case '--output':
        parsed.output = value;
        break;
      case '--rule': {
        const at = value.lastIndexOf('=');
        const id = value.slice(0, at);
        const level = value.slice(at + 1);
        if (at <= 0 || !(LEVELS as readonly string[]).includes(level))
          return undefined;
        if (!RULE_IDS.includes(id)) return undefined;
        parsed.config.rules[id] = level as Severity | 'off';
        break;
      }
      case '--ignore':
        parsed.config.ignore?.push(value);
        break;
      default:
        return undefined;
    }
  }
  return dist === undefined ? undefined : { dist, ...parsed };
}

async function check(
  args: string[],
  log: Log,
  print: (text: string) => void,
): Promise<number> {
  const parsed = parseCheck(args);
  if (!parsed) {
    log(USAGE);
    return 2;
  }
  let site: Awaited<ReturnType<typeof loadSite>>;
  try {
    // The URL is passed whole: its path is the base the site is served under.
    site = await loadSite(
      parsed.dist,
      parsed.origin === undefined ? {} : { origin: parsed.origin },
    );
  } catch (err) {
    log(err instanceof Error ? err.message : String(err));
    return 2;
  }
  const report = checkSite(site, ALL_RULES, parsed.config);
  const body =
    parsed.format === 'json'
      ? formatJson(report)
      : parsed.format === 'sarif'
        ? formatSarif(report, site)
        : formatText(report);
  if (parsed.output !== undefined) {
    try {
      await writeFile(parsed.output, body);
    } catch (err) {
      // Exit 1 means SEO errors: a file that cannot be written is a usage error.
      log(`vite-seo: cannot write ${parsed.output}: ${(err as Error).message}`);
      return 2;
    }
    log(`vite-seo check: ${summary(report)}`);
  } else {
    print(body);
  }
  return report.errors > 0 ? 1 : 0;
}

async function finalize(dist: string, log: Log): Promise<number> {
  try {
    const inputs = await readManifestInputs(dist);
    await finalizeManifest(dist, inputs, (m) => log(`vite-seo: ${m}`));
    // The inputs are not part of the site: they must never be deployed.
    await rm(join(dist, dirname(INPUTS_FILE)), {
      recursive: true,
      force: true,
    });
    if (inputs.options.precompress) await precompress(dist);
    return 0;
  } catch (err) {
    log(err instanceof Error ? err.message : String(err));
    return 1;
  }
}

/** Runs the command and returns its exit status. */
export async function run(
  args: string[],
  log: Log = console.error,
  print: (text: string) => void = (text) => process.stdout.write(text),
): Promise<number> {
  const [command, ...rest] = args;
  if (command === 'finalize' && rest.length === 1 && rest[0])
    return finalize(rest[0], log);
  if (command === 'check') return check(rest, log, print);
  log(USAGE);
  return 2;
}
