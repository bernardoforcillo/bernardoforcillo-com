#!/usr/bin/env node
// Checked in, so that the command can be linked before the package is built.
import { run } from '../dist/bin/finalize.js';

process.exitCode = await run(process.argv.slice(2));
