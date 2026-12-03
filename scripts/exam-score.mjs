#!/usr/bin/env node
// Score the judge against the user's own labels on the exam set.
// Usage:
//   node scripts/exam-score.mjs <exam-dir> set <case-or-blind-id> <accept|reject|unsure> [--results <file>]
//   node scripts/exam-score.mjs <exam-dir> [--results <file>] [--repeat <file>]
// Default results file is results.json. Use e.g. --results results-noimg.json for the no-picture control
// and --repeat results-repeat.json to see how often a second run gave the same verdict.
// "unsure" counts as a miss. The headline is the average of the accept hit rate and the reject hit rate,
// so a judge that always says the same thing scores 50%.
// Tune rules on the practice pile only. The fresh pile is scored once and never tuned on.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const args = process.argv.slice(2);
const valueOf = (flag) => { const i = args.indexOf(flag); return i > -1 ? args[i + 1] : undefined; };
const [dir, cmd, id, verdict] = args.filter((a, i) => !a.startsWith('--') && !['--results', '--repeat'].includes(args[i - 1]));
if (!dir || !existsSync(join(dir, 'cases.json'))) {
  console.error('Usage: exam-score.mjs <exam-dir> [set <id> <accept|reject|unsure>] [--results <file>] [--repeat <file>]');
  process.exit(1);
}
const read = (f) => (existsSync(join(dir, f)) ? JSON.parse(readFileSync(join(dir, f), 'utf8')) : {});
const cases = JSON.parse(readFileSync(join(dir, 'cases.json'), 'utf8'));
const labels = read('labels.json');
const resultsFile = valueOf('--results') ?? 'results.json';
const results = read(resultsFile);

if (cmd === 'set') {
  // Accept the random image id the judge answers with, as well as the case id.
  const c = cases.find((x) => x.id === id || x.img.replace(/\.\w+$/, '') === id);
  if (!c || !['accept', 'reject', 'unsure'].includes(verdict)) {
    console.error('Usage: set <case-or-blind-id> <accept|reject|unsure>');
    process.exit(1);
  }
  results[c.id] = verdict;
  writeFileSync(join(dir, resultsFile), JSON.stringify(results, null, 2));
}

const rate = (rows) => (rows.length ? rows.filter((c) => results[c.id] === labels[c.id].verdict).length / rows.length : null);
const pct = (x) => (x === null ? '  -' : `${Math.round(x * 100)}%`.padStart(4));
console.log(`Scored from ${resultsFile}`);
for (const pile of ['practice', 'exam', 'fresh']) {
  const rows = cases.filter((c) => c.pile === pile && labels[c.id] && labels[c.id].verdict !== 'unsure' && results[c.id]);
  if (!rows.length) continue;
  const acc = rate(rows.filter((c) => labels[c.id].verdict === 'accept'));
  const rej = rate(rows.filter((c) => labels[c.id].verdict === 'reject'));
  const both = acc !== null && rej !== null ? (acc + rej) / 2 : null;
  const hits = rows.filter((c) => results[c.id] === labels[c.id].verdict).length;
  console.log(`${pile.padEnd(9)} balanced ${pct(both)}   accepts caught ${pct(acc)}   rejects caught ${pct(rej)}   raw ${hits}/${rows.length}`);
  for (const c of rows.filter((r) => results[r.id] !== labels[r.id].verdict)) {
    console.log(`  miss  ${c.id.padEnd(20)} user ${labels[c.id].verdict.padEnd(7)} judge ${results[c.id]}`);
  }
}

const repeatFile = valueOf('--repeat');
if (repeatFile) {
  const again = read(repeatFile);
  const both = cases.filter((c) => results[c.id] && again[c.id]);
  const same = both.filter((c) => results[c.id] === again[c.id]);
  console.log(`Repeat agreement: ${same.length}/${both.length} gave the same verdict twice`);
  for (const c of both.filter((r) => results[r.id] !== again[r.id])) console.log(`  flip  ${c.id.padEnd(20)} ${results[c.id]} then ${again[c.id]}`);
}
