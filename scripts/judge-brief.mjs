#!/usr/bin/env node
// Writes the judge's brief file from templates/judge-brief.md, so every run gets exactly the same words.
// Usage:
//   node scripts/judge-brief.mjs <site type> <build.txt> [--notes notes.txt] [--key <screenshot>] [--out <file>]
// build.txt: one line per build screen, "path | whose site and what type, what the screen is for, where it sits".
//   Key screens only, at most 6. The first path is the key screen for picking examples unless --key is given.
// notes.txt: the site's "Agreed" list and chosen look, at most 10 lines. Missing means "none".
// Reject names and extra rules come from config (rejectNames, judgeRules), so each user's judge uses their own words.
// Prints the brief's path. Send only that path to the design-judge agent.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { execFileSync } from 'node:child_process';
import { loadConfig, skillRoot } from './lib/config.mjs';

const args = process.argv.slice(2);
const flag = (n) => { const i = args.indexOf(n); return i > -1 ? args[i + 1] : undefined; };
const pos = args.filter((a, i) => !a.startsWith('--') && !['--notes', '--key', '--out'].includes(args[i - 1]));
const [type, buildFile] = pos;
if (!type || !buildFile) { console.error('Usage: judge-brief.mjs <site type> <build.txt> [--notes notes.txt] [--key shot] [--out file]'); process.exit(1); }

const config = loadConfig();
const build = readFileSync(buildFile, 'utf8').split('\n').map((l) => l.trim()).filter(Boolean);
if (build.length > 6) { console.error(`At most 6 build screens (got ${build.length}): pick the key ones.`); process.exit(1); }
const key = flag('--key') ?? build[0].split('|')[0].trim();
const examples = execFileSync(process.execPath, [join(skillRoot, 'scripts', 'pick-examples.mjs'), type, key], { encoding: 'utf8' }).trimEnd();
const notesFile = flag('--notes');
const notes = notesFile && existsSync(notesFile) ? readFileSync(notesFile, 'utf8').trim() : 'none';
const names = (config.rejectNames ?? []).map((n, i) => `${i + 1} ${n}`).join('\n');
const rules = (config.judgeRules ?? []).map((r) => r + '\n').join('');
const buildText = build.map((l, i) => { const [p, d] = l.split('|').map((x) => x.trim()); return `B${i + 1}. ${p}${d ? `\n    ${d}` : ''}`; }).join('\n');

const brief = readFileSync(join(skillRoot, 'templates', 'judge-brief.md'), 'utf8')
  .replace('{{EXAMPLES}}', examples)
  .replace('{{REJECT_NAMES}}', names || '(none yet: say what you see in plain words)')
  .replace('{{SITE_NOTES}}', notes)
  .replace('{{BUILD}}', '\n' + buildText)
  .replace('{{EXTRA_RULES}}', rules);
const out = flag('--out') ?? join('.tmp', 'judge', 'brief.md');
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, brief);
console.log(out);
