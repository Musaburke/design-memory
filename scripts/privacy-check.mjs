#!/usr/bin/env node
// Run before publishing: fail if any tracked file holds home paths, personal note paths or private terms.
// Private terms come from config.json's "privateTerms" (names, vault names, project names).
// Usage: node scripts/privacy-check.mjs
import { execSync } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadConfig } from './lib/config.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const config = loadConfig({ required: false }) ?? {};
const terms = ['/Users/', '~/Brain', ...(config.privateTerms ?? [])];
const files = execSync('git ls-files', { cwd: root, encoding: 'utf8' }).split('\n').filter(Boolean);

let bad = 0;
if (files.includes('config.json')) { console.log('config.json is tracked: it holds personal paths'); bad++; }
for (const f of files.filter((f) => f !== 'scripts/privacy-check.mjs' && !/\.(png|jpe?g|gif|webp|ico|woff2?)$/i.test(f))) {
  readFileSync(join(root, f), 'utf8').split('\n').forEach((raw, i) => {
    // publicAllow: strings that are meant to be public (the repo's own address), removed before checking.
    let line = raw;
    for (const a of config.publicAllow ?? []) line = line.split(a).join('');
    for (const t of terms) if (line.toLowerCase().includes(t.toLowerCase())) { console.log(`${f}:${i + 1}  "${t}"`); bad++; }
  });
}
console.log(bad ? `${bad} problem(s): fix before publishing.` : 'Clean: no personal paths or private terms in tracked files.');
process.exit(bad ? 1 : 0);
