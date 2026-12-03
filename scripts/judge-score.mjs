#!/usr/bin/env node
// How often the judge's prediction matched the user's own call.
// Usage:
//   node scripts/judge-score.mjs add <site> <predicted> <actual> [--heldout]   (accept | reject | unsure)
//   node scripts/judge-score.mjs call <site> <agree|disagree> <good|bad|none>  one judge issue: was the call right, was the fix good
//   node scripts/judge-score.mjs                                               -> the score
// --heldout marks a teaching pair the judge never saw; unattended runs need 9 in 10 on those.
// "unsure" predictions are left out of the score: the judge handed the call to the user, as it should.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { homedir } from 'node:os';

const file = join(homedir(), '.claude', 'design-memory', 'judge-score.json');
const rows = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : [];
const [cmd, site, predicted, actual] = process.argv.slice(2);

if (cmd === 'add') {
  const ok = ['accept', 'reject', 'unsure'];
  if (!site || !ok.includes(predicted) || !['accept', 'reject'].includes(actual)) {
    console.error('Usage: add <site> <accept|reject|unsure> <accept|reject> [--heldout]');
    process.exit(1);
  }
  rows.push({ date: new Date().toISOString().slice(0, 10), site, predicted, actual, heldout: process.argv.includes('--heldout') });
  save();
}

if (cmd === 'call') {
  const [, , call, fix] = process.argv.slice(2);
  if (!site || !['agree', 'disagree'].includes(call) || !['good', 'bad', 'none'].includes(fix)) {
    console.error('Usage: call <site> <agree|disagree> <good|bad|none>');
    process.exit(1);
  }
  rows.push({ date: new Date().toISOString().slice(0, 10), site, call, fix });
  save();
}

function save() {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(rows, null, 2));
}

const verdicts = rows.filter((r) => !r.call);
const calls = rows.filter((r) => r.call);
const pct = (n, d) => (d ? `${n}/${d} (${Math.round((n / d) * 100)}%)` : 'no data yet');

const score = (list) => {
  const judged = list.filter((r) => r.predicted !== 'unsure');
  const hits = judged.filter((r) => r.predicted === r.actual).length;
  return judged.length ? `${hits}/${judged.length} (${Math.round((hits / judged.length) * 100)}%)` : 'no data yet';
};
const sites = new Set(rows.filter((r) => !r.heldout).map((r) => r.site));
const fixes = calls.filter((r) => r.fix !== 'none');
console.log(`Verdicts:         ${score(verdicts)}`);
console.log(`Held-out pairs:   ${score(verdicts.filter((r) => r.heldout))}   (unattended runs need 90%+)`);
console.log(`Issue calls:      ${pct(calls.filter((r) => r.call === 'agree').length, calls.length)} agreed`);
console.log(`Fixes:            ${pct(fixes.filter((r) => r.fix === 'good').length, fixes.length)} good   (a bad fix is the builder's miss, not the judge's)`);
console.log(`Real sites seen:  ${sites.size}   (kill switch: under 80% after 2 sites)`);
