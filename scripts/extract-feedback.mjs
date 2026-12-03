#!/usr/bin/env node
// Pull the user's own reactions to design out of every Claude Code chat log, locally, at zero token cost.
// The logs can run to gigabytes; this keeps only the user's short messages that react to how something
// looks or feels, newest first, capped, so the skill reads one small file instead of the logs.
// Usage:
//   node scripts/extract-feedback.mjs [--max <lines>] [--out <file>]
//   default: --max 600, --out ~/.claude/design-memory/feedback-extract.md
import { readFileSync, writeFileSync, readdirSync, statSync, existsSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { homedir } from 'node:os';
import { dataDir } from './lib/config.mjs';

const args = process.argv.slice(2);
const flag = (name) => { const i = args.indexOf(name); return i > -1 ? args[i + 1] : undefined; };
const max = Number(flag('--max') ?? 600);
const out = flag('--out') ?? join(dataDir, 'feedback-extract.md');
const projects = join(homedir(), '.claude', 'projects');

// Words people use when they react to a design. Broad on purpose; the cap keeps the file small.
const react = /\b(look(s|ed)?|feel(s)?|basic|plain|ugly|slop|generic|clean|nice|love|hate|despise|don'?t like|like (it|this|that)|laggy|lag|smooth|stiff|fluid|janky|cheap|premium|cartoon\w*|real(istic)?|too (much|little|big|small|dark|bright|busy|empty|fast|slow)|colou?rs?|font|spacing|animation|motion|design|layout|vibe|style|boring|amazing|perfect|better|worse)\b/i;

const rows = [];
for (const dir of readdirSync(projects)) {
  const folder = join(projects, dir);
  if (!statSync(folder).isDirectory()) continue;
  const project = dir.replace(/^-Users-[^-]+-(Projects-)?/, '') || dir;
  for (const f of readdirSync(folder).filter((f) => f.endsWith('.jsonl'))) {
    for (const line of readFileSync(join(folder, f), 'utf8').split('\n')) {
      if (!line.includes('"type":"user"')) continue;
      let d;
      try { d = JSON.parse(line); } catch { continue; }
      if (d.isSidechain || d.isMeta || d.message?.role !== 'user') continue;
      const c = d.message.content;
      const text = (typeof c === 'string' ? c : Array.isArray(c) ? c.filter((p) => p.type === 'text').map((p) => p.text).join(' ') : '').trim();
      // Skip commands, tool output and pasted blocks; long run-on reactions are kept but trimmed.
      if (!text || text.startsWith('<') || text.length > 1500 || !react.test(text)) continue;
      rows.push({ at: d.timestamp ?? '', project, text: text.replace(/\s+/g, ' ').slice(0, 500) });
    }
  }
}

rows.sort((a, b) => b.at.localeCompare(a.at));
const seen = new Set();
const kept = rows.filter((r) => !seen.has(r.text) && seen.add(r.text)).slice(0, max);
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, `# Design reactions from chat logs\n\nNewest first, ${kept.length} of ${rows.length} matches. Raw words, typos and all.\n\n` +
  kept.map((r) => `- ${r.at.slice(0, 10)} [${r.project}] ${r.text}`).join('\n') + '\n');
console.log(`${out}: ${kept.length} lines kept from ${rows.length} matches`);
