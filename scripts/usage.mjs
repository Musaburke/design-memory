#!/usr/bin/env node
// Real token use of this Claude Code session since the last check-in, subagents (the judge) included.
// Reads the session logs under ~/.claude/projects/<folder>/, so it costs no tokens to work out.
// Usage:
//   node scripts/usage.mjs            -> tokens since the last mark, then sets a new mark
//   node scripts/usage.mjs --peek     -> same, without moving the mark
//   node scripts/usage.mjs --all      -> the whole session
// The session is the most recently written log for the current folder.
import { readFileSync, writeFileSync, readdirSync, statSync, existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { homedir } from 'node:os';

const args = process.argv.slice(2);
const projects = join(homedir(), '.claude', 'projects');
const folder = join(projects, process.cwd().replace(/[^a-zA-Z0-9]/g, '-'));
if (!existsSync(folder)) { console.error(`No Claude Code logs for ${process.cwd()}`); process.exit(1); }

const logs = readdirSync(folder).filter((f) => f.endsWith('.jsonl')).map((f) => join(folder, f));
const session = logs.sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs)[0];
const id = session.replace(/^.*\//, '').replace('.jsonl', '');
const marksFile = join(homedir(), '.claude', 'design-memory', 'usage-marks.json');
const marks = existsSync(marksFile) ? JSON.parse(readFileSync(marksFile, 'utf8')) : {};
const since = args.includes('--all') ? '' : (marks[id] ?? '');

function sum(file) {
  const t = { fresh: 0, cached: 0, output: 0 };
  const seen = new Set();
  for (const line of readFileSync(file, 'utf8').split('\n')) {
    if (!line.includes('"usage"')) continue;
    let d;
    try { d = JSON.parse(line); } catch { continue; }
    const u = d.message?.usage;
    // One API message can be logged on several lines; count it once.
    if (!u || (d.timestamp ?? '') <= since || seen.has(d.message.id)) continue;
    seen.add(d.message.id);
    t.fresh += (u.input_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0);
    t.cached += u.cache_read_input_tokens ?? 0;
    t.output += u.output_tokens ?? 0;
  }
  return t;
}

const main = sum(session);
const sub = { fresh: 0, cached: 0, output: 0 };
const subDir = join(folder, id, 'subagents');
if (existsSync(subDir)) {
  for (const f of readdirSync(subDir).filter((f) => f.endsWith('.jsonl'))) {
    const t = sum(join(subDir, f));
    for (const k in sub) sub[k] += t[k];
  }
}

const k = (n) => (n / 1000).toFixed(1) + 'k';
const line = (name, t) => `${name.padEnd(10)} new input ${k(t.fresh).padStart(8)}   cached reads ${k(t.cached).padStart(8)}   output ${k(t.output).padStart(7)}`;
console.log(`Since ${since || 'session start'}:`);
console.log(line('main', main));
console.log(line('subagents', sub));
const share = main.output + sub.output ? Math.round((sub.output / (main.output + sub.output)) * 100) : 0;
console.log(`Subagents (the judge) were ${share}% of output.`);

if (!args.includes('--peek') && !args.includes('--all')) {
  marks[id] = new Date().toISOString();
  mkdirSync(join(homedir(), '.claude', 'design-memory'), { recursive: true });
  writeFileSync(marksFile, JSON.stringify(marks, null, 2));
}
