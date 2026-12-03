#!/usr/bin/env node
// Before a release: every instruction line of the baseline SKILL.md and judge.md must still exist
// somewhere in the runtime files (or, for rationale only, in docs/). Prints any line that vanished.
// Usage: node scripts/nothing-lost.mjs [baseline git ref, default v0-before]
import { execSync } from 'node:child_process';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { skillRoot, loadConfig } from './lib/config.mjs';

const ref = process.argv[2] ?? 'v0-before';
const norm = (t) => t.replace(/^[>\s*#\-\d.]+/, '').replace(/\*\*/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
const files = ['SKILL.md', 'judge.md', ...['steps', 'templates', 'docs'].flatMap((d) => existsSync(join(skillRoot, d)) ? readdirSync(join(skillRoot, d)).map((f) => join(d, f)) : [])];
const config = loadConfig({ required: false }) ?? {};
// The user's own judge words live in config now (rejectNames, judgeRules), so they count as kept.
const now = [...files.map((f) => readFileSync(join(skillRoot, f), 'utf8')), ...(config.rejectNames ?? []), ...(config.judgeRules ?? [])].join('\n');
// Lines rewritten on purpose, each with where its instruction now lives.
const allowFile = join(skillRoot, 'scripts', 'nothing-lost.allow');
const allow = existsSync(allowFile) ? readFileSync(allowFile, 'utf8').split('\n').filter((l) => l && !l.startsWith('#')).map((l) => norm(l.split(' => ')[0])) : [];
const nowNorm = now.split('\n').map(norm).join('\n');
let lost = 0, checked = 0;
for (const f of ['SKILL.md', 'judge.md']) {
  const old = execSync(`git show ${ref}:${f}`, { cwd: skillRoot, encoding: 'utf8' });
  for (const line of old.split('\n')) {
    const n = norm(line);
    if (n.length < 25 || line.startsWith('description:')) continue;
    checked++;
    // Allow light rewording: a line counts as kept if 80% of its words appear together in one current line.
    if (nowNorm.includes(n)) continue;
    const words = n.split(' ');
    const best = Math.max(...nowNorm.split('\n').map((l) => words.filter((w) => l.includes(w)).length / words.length));
    if (best >= 0.8) continue;
    if (allow.some((a) => n.startsWith(a))) continue;
    lost++;
    console.log(`${f}: ${line.slice(0, 140)}`);
  }
}
console.log(`${checked} instruction lines checked, ${lost} not found.`);
process.exit(lost ? 1 : 0);
