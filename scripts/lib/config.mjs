// One place that finds the user's config and data folder.
// Config lives outside the skill so plugin updates (a new versioned folder each time) never lose it.
// Order: $DESIGN_MEMORY_HOME/config.json, ~/.claude/design-memory/config.json, then the skill folder (old installs).
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';

export const skillRoot = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const dataDir = process.env.DESIGN_MEMORY_HOME ?? join(homedir(), '.claude', 'design-memory');

const expand = (v) => (typeof v === 'string' && v.startsWith('~/') ? join(homedir(), v.slice(2)) : v);

export function configPath() {
  // A custom DESIGN_MEMORY_HOME (tests, a second profile) never falls back to the skill folder.
  const places = process.env.DESIGN_MEMORY_HOME ? [join(dataDir, 'config.json')] : [join(dataDir, 'config.json'), join(skillRoot, 'config.json')];
  for (const p of places) if (existsSync(p)) return p;
  return null;
}

export function loadConfig({ required = true } = {}) {
  const p = configPath();
  if (!p) {
    if (!required) return null;
    console.error(`No design-memory config yet. Run setup first: node "${join(skillRoot, 'scripts', 'setup.mjs')}"`);
    process.exit(1);
  }
  const raw = JSON.parse(readFileSync(p, 'utf8'));
  const out = {};
  for (const [k, v] of Object.entries(raw)) out[k] = v && typeof v === 'object' && !Array.isArray(v)
    ? Object.fromEntries(Object.entries(v).map(([a, b]) => [a, expand(b)]))
    : expand(v);
  return out;
}
