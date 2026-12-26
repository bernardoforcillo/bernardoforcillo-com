/** `vite-seo finalize <dist>`: run after the whole build of the app. */
import { rm } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { INPUTS_FILE, readManifestInputs } from '../manifest/collect';
import { finalizeManifest } from '../manifest/finalize';
import { precompress } from '../manifest/precompress';

const USAGE = 'usage: vite-seo finalize <dist>';

/** Runs the command and returns its exit status. */
export async function run(
  args: string[],
  log: (message: string) => void = console.error,
): Promise<number> {
  const [command, dist] = args;
  if (command !== 'finalize' || !dist || args.length !== 2) {
    log(USAGE);
    return 2;
  }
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
