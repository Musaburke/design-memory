#!/usr/bin/env node
// Picks the judge's examples: the user's own past calls that look most like the screen being judged.
// Usage:
//   node scripts/pick-examples.mjs <type> <screenshot.jpg>          -> 3 liked + 3 rejected, ready to paste into the brief
//   node scripts/pick-examples.mjs add <id> <type> <accept|reject> <screenshot.jpg> "<what it is>" "<the user's note>"
// Same site type first, then nearest brightness (a dark build gets dark examples). Needs ffmpeg.
// Bank: config.judgeBank (a JSON list; images copied next to it in bank/).
import { readFileSync, writeFileSync, copyFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const config = JSON.parse(readFileSync(join(here, '..', 'config.json'), 'utf8'));
const bankFile = config.judgeBank;
const bank = JSON.parse(readFileSync(bankFile, 'utf8'));

// ffmpeg prints the stats on stderr
function yavg(img) {
  const r = execFileSync('sh', ['-c', `ffmpeg -v info -i "$1" -vf signalstats,metadata=print:key=lavfi.signalstats.YAVG -f null - 2>&1`, 'sh', img], { encoding: 'utf8' });
  const m = r.match(/YAVG=([\d.]+)/);
  if (!m) throw new Error(`could not read brightness of ${img} (is ffmpeg installed?)`);
  return Math.round(Number(m[1]));
}

const family = (t) => (t === 'Personal' ? 'Showpiece' : t);
const args = process.argv.slice(2);

if (args[0] === 'add') {
  const [, id, type, verdict, img, purpose, note] = args;
  if (!id || !type || !['accept', 'reject'].includes(verdict) || !img || !purpose || !note) {
    console.error('Usage: add <id> <type> <accept|reject> <screenshot.jpg> "<what it is>" "<the user\'s note>"');
    process.exit(1);
  }
  const dir = join(dirname(bankFile), 'bank');
  mkdirSync(dir, { recursive: true });
  const dst = join(dir, `${id}.jpg`);
  copyFileSync(img, dst);
  const row = { id, type, purpose, verdict, note, site: '', img: dst, y: yavg(dst) };
  const at = bank.findIndex((b) => b.id === id);
  if (at >= 0) bank[at] = row; else bank.push(row);
  writeFileSync(bankFile, JSON.stringify(bank, null, 1));
  console.log(`Added ${id} (${verdict}). Bank: ${bank.length} screens.`);
  process.exit(0);
}

const [type, img] = args;
if (!type || !img) {
  console.error('Usage: node scripts/pick-examples.mjs <type> <screenshot.jpg>');
  process.exit(1);
}
const y = yavg(img);
const pick = (verdict) => bank
  .filter((b) => b.verdict === verdict)
  .map((b) => ({ b, d: (family(b.type) === family(type) ? 0 : 60) + Math.abs(b.y - y) }))
  .sort((p, q) => p.d - q.d)
  .slice(0, 3)
  .map((p) => p.b);
// mix liked and rejected so position gives nothing away
const ex = [...pick('accept'), ...pick('reject')].sort((p, q) => p.id.localeCompare(q.id));
const scrub = (b) => (b.site ? b.note.replace(new RegExp(b.site.split('.')[0], 'gi'), 'the site') : b.note);
ex.forEach((b, i) => {
  console.log(`E${i + 1}. ${b.img}`);
  console.log(`    ${b.verdict === 'accept' ? 'LIKED' : 'REJECTED'}. ${b.type} site. ${b.purpose}`);
  console.log(`    The user's note: "${scrub(b)}"`);
});
