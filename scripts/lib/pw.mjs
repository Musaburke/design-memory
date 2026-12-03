// Loads playwright-core from wherever it is: the skill's own node_modules (a clone after npm install)
// or the data folder (a plugin install, where the skill folder is read-only and replaced on update).
// Installs it into the data folder on first use, so a plugin user never runs npm by hand.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { dataDir } from './config.mjs';

const VERSION = '1.64.1';

export async function playwright() {
  try { return await import('playwright-core'); } catch {}
  const entry = join(dataDir, 'node_modules', 'playwright-core', 'index.mjs');
  if (!existsSync(entry)) {
    mkdirSync(dataDir, { recursive: true });
    const pkg = join(dataDir, 'package.json');
    if (!existsSync(pkg)) writeFileSync(pkg, JSON.stringify({ private: true, type: 'module' }, null, 1));
    console.error(`First run: installing playwright-core ${VERSION} into ${dataDir} (one time, about 10 MB)...`);
    execFileSync('npm', ['install', '--no-audit', '--no-fund', '--silent', `playwright-core@${VERSION}`], { cwd: dataDir, stdio: 'inherit' });
  }
  return import(pathToFileURL(entry).href);
}

// WebKit is only needed by the motion check, so it downloads the first time that runs.
export async function ensureWebkit() {
  const cli = join(dataDir, 'node_modules', 'playwright-core', 'cli.js');
  const local = join(import.meta.dirname, '..', '..', 'node_modules', 'playwright-core', 'cli.js');
  const bin = existsSync(local) ? local : cli;
  execFileSync(process.execPath, [bin, 'install', 'webkit'], { stdio: 'inherit' });
}
