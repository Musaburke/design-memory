#!/usr/bin/env node
// First-run setup: a local page where the user rates screens so the skill and the judge learn their taste.
// Usage:
//   node scripts/setup.mjs            full setup (rate, day-one judge test, judge mode, finish)
//   node scripts/setup.mjs --more     rate more screens later (spares and their own sites; no judge test)
//   node scripts/setup.mjs --type Tool   rate screens for one site type (from packs/types/<type>.json)
//   add --no-open to print the address instead of opening a browser, --port <n> to pick the port,
//   --watch to reload the open page whenever a file in setup/ changes (for working on the page itself).
// Rating costs no Claude tokens. Two short headless Claude runs happen after rating:
// one reads only the user's words to name their taste (~2k tokens), one is the day-one judge test (~25k).
// Everything stays on this machine: screenshots, ratings and notes live in the data folder.
import http from 'node:http';
import { readFileSync, writeFileSync, mkdirSync, existsSync, copyFileSync, appendFileSync, readdirSync, createReadStream, watch } from 'node:fs';
import { join, extname, dirname, basename } from 'node:path';
import { randomBytes } from 'node:crypto';
import { spawn, execFileSync } from 'node:child_process';
import { homedir, platform } from 'node:os';
import { dataDir, skillRoot, configPath, loadConfig } from './lib/config.mjs';
import { captureAll, slug } from './lib/capture.mjs';
import { brightness, closeBrowser } from './lib/brightness.mjs';

const args = process.argv.slice(2);
const flag = (n) => { const i = args.indexOf(n); return i > -1 ? args[i + 1] : undefined; };
const mode = args.includes('--more') ? 'more' : flag('--type') ? 'type' : 'full';
const siteType = flag('--type');

// ---------- checks ----------
const major = Number(process.versions.node.split('.')[0]);
if (major < 22) { console.error(`design-memory needs Node 22 or newer (you have ${process.versions.node}). Install it from https://nodejs.org and run setup again.`); process.exit(1); }

const setupDir = join(dataDir, 'setup');
const shotsDir = join(setupDir, 'shots');
const stateFile = join(setupDir, 'state.json');
mkdirSync(shotsDir, { recursive: true });

const existing = loadConfig({ required: false });
const config = existing ?? {
  user: 'you',
  taste: {
    core: join(dataDir, 'taste', 'core.md'),
    types: join(dataDir, 'taste', 'Design type - <Type>.md'),
    referenceList: join(dataDir, 'taste', 'references.md'),
  },
  references: join(dataDir, 'references'),
  lessons: join(dataDir, 'lessons.md'),
  words: join(dataDir, 'words.md'),
  judgeLessons: join(dataDir, 'judge-lessons.md'),
  judgeFlags: join(dataDir, 'judge-flags.md'),
  judgeBank: join(dataDir, 'labels', 'bank.json'),
  galleryLog: join(dataDir, 'gallery-log.md'),
  judgeModel: 'sonnet',
  judgeMode: 'fix',
  rejectNames: [],
  judgeRules: [],
  privateTerms: [],
};

// ---------- the screens ----------
function packSites() {
  if (mode === 'type') {
    const f = join(skillRoot, 'packs', 'types', `${siteType}.json`);
    if (!existsSync(f)) { console.error(`No screen pack for ${siteType} yet. Your core taste is used for it.`); process.exit(0); }
    return JSON.parse(readFileSync(f, 'utf8')).sites;
  }
  return JSON.parse(readFileSync(join(skillRoot, 'packs', 'core.json'), 'utf8')).sites;
}

// Shuffle so neighbours differ in look; a seeded order keeps a reload stable.
function spread(sites, seed) {
  let s = seed;
  const rand = () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648);
  const a = [...sites].sort(() => rand() - 0.5);
  const out = [];
  while (a.length) {
    const last = out[out.length - 1];
    const i = a.findIndex((x) => !last || x.look?.[0] !== last.look?.[0]);
    out.push(...a.splice(i < 0 ? 0 : i, 1));
  }
  return out;
}

let state = existsSync(stateFile) ? JSON.parse(readFileSync(stateFile, 'utf8')) : null;
if (!state || state.mode !== mode || state.finished) {
  const sites = packSites();
  const rated = new Set(Object.keys(state?.ratings ?? {}));
  const seed = Math.floor(Math.random() * 1e9);
  const main = spread(sites.filter((x) => mode !== 'full' || !x.spare), seed);
  const spares = sites.filter((x) => mode === 'full' && x.spare);
  state = {
    mode, seed, finished: false, phase: 'rate',
    screens: main.map((x) => ({ id: slug(x.url), url: x.url, type: x.type, status: 'loading', own: false })).filter((x) => mode === 'full' || !rated.has(x.id)),
    spares: spares.map((x) => ({ id: slug(x.url), url: x.url, type: x.type, status: 'loading', own: false })),
    ratings: mode === 'full' ? {} : (state?.ratings ?? {}),
    judgeTest: null, summary: null, clashes: null, clashAnswer: null, name: config.user === 'you' ? '' : config.user,
    judgeMode: config.judgeMode ?? 'fix',
  };
}
const save = () => writeFileSync(stateFile, JSON.stringify(state, null, 1));
save();

// ---------- capture in the background ----------
function startCapture(list) {
  const queue = list.filter((x) => x.status !== 'ready');
  if (!queue.length) return Promise.resolve();
  return captureAll(queue, shotsDir, {
    onDone: (site, file, err) => {
      const scr = [...state.screens, ...state.spares].find((x) => x.url === site.url);
      if (!scr) return;
      scr.status = err ? 'failed' : 'ready';
      if (err && state.screens.includes(scr)) {
        // swap in a spare so the pack stays the same size
        const spare = state.spares.find((x) => x.status === 'ready' && !state.screens.includes(x));
        if (spare) state.screens.splice(state.screens.indexOf(scr), 1, spare);
      }
      save();
    },
  });
}
const capturing = startCapture([...state.screens, ...state.spares]);

// ---------- the "ready" rule ----------
// Taste counts as clear at 6 likes, 6 dislikes and 3 dislike reasons each picked on 2+ screens.
// A rating keeps what they liked and what they disliked separately: a liked screen can have parts they dislike, and the other way round.
function readiness() {
  const r = Object.values(state.ratings);
  const likes = r.filter((x) => x.verdict === 'like').length;
  const dislikes = r.filter((x) => x.verdict === 'dislike').length;
  const reasonCount = {};
  for (const x of r) for (const c of x.disliked ?? []) reasonCount[c] = (reasonCount[c] ?? 0) + 1;
  const backed = Object.entries(reasonCount).filter(([, n]) => n >= 2).map(([c]) => c);
  const need = { likes: Math.max(0, 6 - likes), dislikes: Math.max(0, 6 - dislikes), reasons: Math.max(0, 3 - backed.length) };
  // Every rating that is still needed moves the ring; a backed reason weighs double (the page mirrors this in readinessOf).
  const progress = (Math.min(likes, 6) + Math.min(dislikes, 6) + 2 * Math.min(backed.length, 3)) / 18;
  return { likes, dislikes, backed, reasonCount, need, ready: !need.likes && !need.dislikes && !need.reasons, progress };
}

// ---------- other design skills ----------
// Known names first; otherwise only descriptions that are clearly about designing pages count.
const STYLE_NAMES = /^(frontend-design|impeccable|design-taste-frontend|taste|ui-ux-pro-max|web-design|landing-page|design-system|shadcn-design)/i;
const HELPER_NAMES = /^(emil-design-eng|apple-design|web-design-guidelines|animation-performance|review-animations|animate|break-ui|pick-ui-library)$/i;
const STYLE_DESC = /(build|design|redesign|restyle|style)[^.]{0,60}(website|web page|landing page|frontend|front-end|interface|\bui\b)/i;
function findDesignSkills() {
  const roots = [join(homedir(), '.claude', 'skills'), join(homedir(), '.agents', 'skills'), join(homedir(), '.claude', 'plugins', 'cache'), join(process.cwd(), '.claude', 'skills')];
  const found = [];
  const walk = (dir, depth) => {
    if (depth > 6 || !existsSync(dir)) return;
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, e.name);
      if (e.isDirectory() || e.isSymbolicLink()) { if (existsSync(join(p, 'SKILL.md'))) found.push(p); else if (e.isDirectory()) walk(p, depth + 1); }
    }
  };
  roots.forEach((r) => walk(r, 0));
  const out = [];
  for (const p of found) {
    const head = readFileSync(join(p, 'SKILL.md'), 'utf8').slice(0, 1500);
    const name = head.match(/^name:\s*(.+)$/m)?.[1]?.trim() ?? basename(p);
    if (name === 'design-memory' || out.some((x) => x.name === name)) continue;
    const desc = (head.match(/^description:\s*(.+)$/m)?.[1] ?? '').split('. ')[0];
    if (HELPER_NAMES.test(name)) out.push({ name, kind: 'helper' });
    else if (STYLE_NAMES.test(name) || STYLE_DESC.test(desc)) out.push({ name, kind: 'style' });
  }
  return out;
}
// Skills can change between runs: look again when resuming past the rating step.
if (state.mode === 'full' && ['judge', 'done'].includes(state.phase)) { state.clashes = findDesignSkills(); }

const ROUTE_LINE = '- Design work (building or restyling any page or screen): use the `design-memory` skill. Other design skills only for polish (motion, accessibility), never to set the style.';
const claudeMd = join(homedir(), '.claude', 'CLAUDE.md');
const alreadyRouted = () => existsSync(claudeMd) && readFileSync(claudeMd, 'utf8').includes('`design-memory` skill');

const article = (t) => (/^[aeiou]/i.test(t) ? 'an ' : 'a ') + t.toLowerCase();

// ---------- headless Claude runs ----------
function claude(prompt, { tools = [], agent } = {}) {
  return new Promise((resolve, reject) => {
    const a = ['-p', '--model', config.judgeModel ?? 'sonnet', '--no-session-persistence', '--output-format', 'json'];
    a.push('--tools', tools.length ? tools.join(',') : '');
    // Headless runs may only read inside their folders: allow Read on the data folder (screenshots, bank, brief).
    if (tools.includes('Read')) a.push('--add-dir', dataDir, '--allowedTools', 'Read');
    if (agent) {
      const src = readFileSync(join(skillRoot, 'agents', 'design-judge.md'), 'utf8');
      const body = src.replace(/^---[\s\S]*?---\s*/, '');
      a.push('--agents', JSON.stringify({ 'design-judge': { description: 'design-memory judge', prompt: body, tools: ['Read'] } }), '--agent', 'design-judge');
    }
    // The prompt goes on stdin: --tools takes a list and would swallow a trailing argument.
    const p = spawn('claude', a, { cwd: dataDir, stdio: ['pipe', 'pipe', 'pipe'] });
    p.stdin.end(prompt);
    let out = '', err = '';
    p.stdout.on('data', (d) => (out += d));
    p.stderr.on('data', (d) => (err += d));
    p.on('error', (e) => reject(new Error(`could not run claude: ${e.message}`)));
    p.on('close', (code) => {
      if (code) return reject(new Error(err.trim().split('\n').pop() || `claude exited ${code}`));
      try { const j = JSON.parse(out); resolve({ text: j.result ?? '', usage: j.usage, cost: j.total_cost_usd }); }
      catch { resolve({ text: out, usage: null }); }
    });
  });
}

const ratingText = (id) => {
  const x = state.ratings[id];
  const scr = [...state.screens, ...state.spares].find((s) => s.id === id);
  const liked = x.liked?.length ? `Liked: ${x.liked.join(', ').toLowerCase()}.` : '';
  const disliked = x.disliked?.length ? `Disliked: ${x.disliked.join(', ').toLowerCase()}.` : '';
  const parts = x.verdict === 'like' ? [liked, disliked] : [disliked, liked];
  return [...parts, x.note ? `"${x.note}"` : ''].filter(Boolean).join(' ') || (x.verdict === 'like' ? 'Liked it.' : 'Disliked it.');
};

async function wordsPass() {
  const lines = Object.entries(state.ratings).filter(([, x]) => x.verdict !== 'skip').map(([id, x]) => `- ${x.verdict.toUpperCase()} (${[...state.screens, ...state.spares].find((s) => s.id === id)?.type ?? 'site'} site): ${ratingText(id)}`);
  const prompt = `A person rated website screens to teach a design assistant their taste. Here is what they said, nothing else is known:\n${lines.join('\n')}\n\nReply with JSON only, no prose, in this shape:\n{"rejectNames": ["Name: what it looks like on a screen, in plain words", ...3 to 7 items, only from their dislikes, in their words where they gave any],\n "likes": ["short phrase", ...3 to 6 items, only from their likes],\n "summary": ["three short lines in second person describing their taste, e.g. You like calm, light pages with one bold image."],\n "unclear": "one short question if their likes and dislikes contradict each other, else empty"}`;
  const { text, usage } = await claude(prompt);
  const json = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
  return { ...json, usage };
}

async function addToBank(ids) {
  const bankFile = config.judgeBank;
  mkdirSync(join(dirname(bankFile), 'bank'), { recursive: true });
  const bank = existsSync(bankFile) ? JSON.parse(readFileSync(bankFile, 'utf8')) : [];
  for (const id of ids) {
    const x = state.ratings[id];
    if (!x || x.verdict === 'skip') continue;
    const scr = [...state.screens, ...state.spares].find((s) => s.id === id);
    const dst = join(dirname(bankFile), 'bank', `setup-${id}.jpg`);
    copyFileSync(join(shotsDir, `${id}.jpg`), dst);
    const row = { id: `setup-${id}`, type: scr?.type ?? 'Showpiece', purpose: `Home page of ${article(scr?.type ?? 'website')} site, first screen.`, verdict: x.verdict === 'like' ? 'accept' : 'reject', note: ratingText(id), site: scr?.own ? '' : new URL(scr.url).hostname.replace(/^www\./, ''), img: dst, y: await brightness(dst) };
    const at = bank.findIndex((b) => b.id === row.id);
    if (at >= 0) bank[at] = row; else bank.push(row);
  }
  await closeBrowser();
  writeFileSync(bankFile, JSON.stringify(bank, null, 1));
  return bank;
}

async function judgeTest() {
  const liked = Object.keys(state.ratings).filter((k) => state.ratings[k].verdict === 'like');
  const disliked = Object.keys(state.ratings).filter((k) => state.ratings[k].verdict === 'dislike');
  const pickN = (arr, n) => [...arr].sort(() => Math.random() - 0.5).slice(0, n);
  const held = [...pickN(liked, 3), ...pickN(disliked, 3)].sort(() => Math.random() - 0.5);
  const train = Object.keys(state.ratings).filter((k) => !held.includes(k));
  const bank = await addToBank(train);
  // One shared set of examples (3 liked, 3 rejected), spread across brightness, so 12 images in all.
  const spreadPick = (verdict) => {
    const rows = bank.filter((b) => b.verdict === verdict && b.id.startsWith('setup-')).sort((a, b) => a.y - b.y);
    if (rows.length <= 3) return rows;
    return [rows[0], rows[Math.floor(rows.length / 2)], rows[rows.length - 1]];
  };
  const examples = [...spreadPick('accept'), ...spreadPick('reject')].sort((a, b) => a.id.localeCompare(b.id));
  const exText = examples.map((b, i) => `E${i + 1}. ${b.img}\n    ${b.verdict === 'accept' ? 'LIKED' : 'REJECTED'}. ${b.type} site. ${b.purpose}\n    The user's note: "${b.note.replace(new RegExp(b.site.split('.')[0] || '^$', 'gi'), 'the site')}"`).join('\n');
  const screens = held.map((id, i) => {
    const scr = [...state.screens, ...state.spares].find((s) => s.id === id);
    return `S${i + 1}. ${join(shotsDir, `${id}.jpg`)}\n    Home page of ${article(scr?.type ?? 'website')} site, first screen.`;
  }).join('\n');
  const names = (state.summary?.rejectNames ?? []).map((n, i) => `${i + 1} ${n}`).join('\n') || '(none yet: say what you see in plain words)';
  const brief = readFileSync(join(skillRoot, 'templates', 'judge-batch.md'), 'utf8')
    .replace('{{EXAMPLES}}', exText).replace('{{REJECT_NAMES}}', names).replace('{{SCREENS}}', screens).replace(/\{\{N\}\}/g, String(held.length));
  const briefFile = join(setupDir, 'judge-test-brief.md');
  writeFileSync(briefFile, brief);
  let run = await claude(`Read ${briefFile} and answer as it asks.`, { tools: ['Read'], agent: true });
  const opened = (t) => { const m = t.match(/OPENED:.*?(\d+)\s*of\s*(\d+)/i); return m && m[1] === m[2]; };
  if (!opened(run.text)) run = await claude(`Read ${briefFile} and answer as it asks.`, { tools: ['Read'], agent: true }); // void verdict: re-run once
  writeFileSync(join(setupDir, 'judge-test-answer.txt'), run.text);
  const { text, usage, cost } = run;
  if (!opened(text)) throw new Error("the judge didn't open every image twice in a row");
  const calls = {};
  for (const m of text.matchAll(/S(\d+)\s*[:.-]\s*(accept|reject|unsure)/gi)) calls[Number(m[1]) - 1] = m[2].toLowerCase();
  let right = 0;
  const rows = held.map((id, i) => {
    const truth = state.ratings[id].verdict === 'like' ? 'accept' : 'reject';
    const guess = calls[i] ?? 'unsure';
    if (guess === truth) right++;
    return { id, truth, guess };
  });
  await addToBank(held); // every rating teaches the judge from now on
  const score = right;
  const suggested = score >= 5 ? 'fix' : 'advise';
  return { score, of: held.length, rows, suggested, tokens: usage ? (usage.input_tokens ?? 0) + (usage.cache_read_input_tokens ?? 0) + (usage.cache_creation_input_tokens ?? 0) + (usage.output_tokens ?? 0) : null, cost: cost ?? null };
}

async function finishRating() {
  state.phase = 'thinking';
  state.error = null;
  save();
  try {
    await capturing;
    state.summary = await wordsPass();
    save();
    if (mode === 'full') {
      state.judgeTest = await judgeTest();
      state.judgeMode = state.judgeTest.suggested;
    } else {
      await addToBank(Object.keys(state.ratings));
    }
    state.clashes = mode === 'full' ? findDesignSkills() : [];
    state.routed = alreadyRouted();
    state.phase = mode === 'full' ? 'judge' : 'done';
  } catch (e) {
    state.phase = 'rate';
    state.error = `Couldn't finish: ${e.message}. Your ratings are saved; try again.`;
  }
  save();
}

function writeNotes() {
  const s = state.summary ?? {};
  const today = new Date().toISOString().slice(0, 10);
  mkdirSync(dirname(config.taste.core), { recursive: true });
  const likes = (s.likes ?? []).map((l) => `- ${l} (${today}, setup)`).join('\n');
  const dislikes = (s.rejectNames ?? []).map((l) => `- ${l} (${today}, setup)`).join('\n');
  const body = `# What I want from design\n\nWritten by design-memory setup from your ratings. Edit freely; the skill adds lessons here as you give feedback.\n\n## In short\n${(s.summary ?? []).map((l) => `- ${l}`).join('\n')}\n\n## I like\n${likes}\n\n## I reject\n${dislikes}\n`;
  if (!existsSync(config.taste.core) || mode === 'full') writeFileSync(config.taste.core, body);
  const own = Object.keys(state.ratings).filter((id) => state.ratings[id].verdict === 'like' && state.screens.find((x) => x.id === id && x.own));
  if (own.length) {
    const refs = own.map((id) => `- ${state.screens.find((x) => x.id === id).url}: ${ratingText(id)}`).join('\n');
    appendFileSync(config.taste.referenceList, (existsSync(config.taste.referenceList) ? '' : '# Reference sites\n\n') + refs + '\n');
  }
}

function writeConfig() {
  if (state.summary?.rejectNames?.length && (mode === 'full' || !config.rejectNames?.length)) config.rejectNames = state.summary.rejectNames;
  config.judgeMode = state.judgeMode;
  if (state.name) config.user = state.name;
  for (const k of ['lessons', 'words', 'judgeLessons', 'judgeFlags', 'galleryLog']) if (config[k] && !existsSync(config[k])) {
    mkdirSync(dirname(config[k]), { recursive: true });
    writeFileSync(config[k], '');
  }
  mkdirSync(config.references, { recursive: true });
  const target = configPath() ?? join(dataDir, 'config.json');
  writeFileSync(target, JSON.stringify(config, null, 2) + '\n');
  return target;
}

// ---------- adding a site ----------
// Accepts "example.com", "www.example.com/page" or a full http(s) address. Only public websites:
// no logins in the address, no IP addresses, no local or private names, and the name must resolve to a public IP.
const PRIVATE_IP = /^(0\.|10\.|127\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|192\.168\.|100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.|::1$|::$|f[cd]|fe80|::ffff:)/i;
async function checkSiteUrl(input) {
  let raw = String(input ?? '').trim();
  if (!raw) return { error: 'Type a site address first, like example.com.' };
  if (raw.length > 300 || /\s/.test(raw)) return { error: "That doesn't look like a web address. Try something like example.com." };
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(raw)) {
    if (/^[a-z][a-z0-9+.-]*:/i.test(raw) && !/^[^:/]+:\d+(\/|$)/.test(raw)) return { error: 'Only website addresses work here (http or https).' };
    raw = 'https://' + raw.replace(/^\/+/, '');
  }
  let url;
  try { url = new URL(raw); } catch { return { error: "That doesn't look like a web address. Try something like example.com." }; }
  if (!/^https?:$/.test(url.protocol)) return { error: 'Only website addresses work here (http or https).' };
  if (url.username || url.password) return { error: 'Leave out any login details: just the site address.' };
  const host = url.hostname.toLowerCase().replace(/\.$/, '');
  if (/^\[|^\d+(\.\d+){3}$/.test(host)) return { error: 'Use the site\'s name (like example.com), not an IP address.' };
  if (host === 'localhost' || /\.(local|localhost|internal|lan|home|test|example|invalid|onion)$/.test(host)) return { error: 'That address only works on your own network. Add a public website.' };
  const labels = host.split('.');
  const okLabel = (l) => /^(?!-)[a-z0-9-]{1,63}(?<!-)$/.test(l) || /^xn--[a-z0-9-]+$/.test(l);
  if (labels.length < 2 || !labels.every(okLabel) || !/^([a-z]{2,63}|xn--[a-z0-9-]+)$/.test(labels.at(-1))) return { error: "That doesn't look like a web address. Try something like example.com." };
  if (host === 'localhost' || /\.(local|localhost|internal|lan|home|test|example|invalid|onion)$/.test(host)) return { error: 'That address only works on your own network. Add a public website.' };
  try {
    const { lookup } = await import('node:dns/promises');
    const ips = await lookup(host, { all: true });
    if (!ips.length || ips.some((a) => PRIVATE_IP.test(a.address))) return { error: 'That address only works on your own network. Add a public website.' };
  } catch { return { error: `Couldn't find ${host}. Check the spelling.` }; }
  url.hostname = host; url.hash = '';
  return { url };
}

// ---------- server ----------
const token = randomBytes(16).toString('hex');
const pageDir = join(skillRoot, 'setup');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const send = (res, code, body, type = 'application/json') => { res.writeHead(code, { 'content-type': type, 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' }); res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body)); };
const readBody = (req) => new Promise((ok, bad) => { let b = ''; req.on('data', (d) => { b += d; if (b.length > 1e5) req.destroy(); }); req.on('end', () => { try { ok(b ? JSON.parse(b) : {}); } catch (e) { bad(e); } }); });

function publicState() {
  return {
    mode: state.mode, phase: state.phase, error: state.error ?? null,
    screens: state.screens.map((x) => ({ id: x.id, status: x.status, own: x.own, type: x.type, host: x.own ? new URL(x.url).hostname : null })),
    ratings: state.ratings, readiness: readiness(), summary: state.summary ? { summary: state.summary.summary, likes: state.summary.likes, rejectNames: state.summary.rejectNames, unclear: state.summary.unclear } : null,
    judgeTest: state.judgeTest, judgeMode: state.judgeMode, clashes: state.clashes, routed: state.routed, clashAnswer: state.clashAnswer, routeLine: ROUTE_LINE, name: state.name,
  };
}

// --watch: tell open pages to reload when the page or its assets change (debounced, so one save = one reload).
const live = args.includes('--watch');
const liveClients = new Set();
if (live) {
  let tick;
  watch(pageDir, { recursive: true }, (_, f) => {
    if (!f || f.startsWith('src')) return;
    clearTimeout(tick); tick = setTimeout(() => liveClients.forEach((c) => c.write('data: reload\n\n')), 150);
  });
}

let finishedResolve;
const finished = new Promise((r) => (finishedResolve = r));

const server = http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://localhost');
  // Only this machine, only with the token: other websites can't drive this server.
  const host = req.headers.host ?? '';
  if (!/^(127\.0\.0\.1|localhost):\d+$/.test(host)) return send(res, 403, { error: 'bad host' });
  if (u.pathname === '/' || u.pathname === '/index.html') {
    if (u.searchParams.get('t') !== token) return send(res, 403, 'Open the address setup printed (it carries a key).', 'text/plain');
    let page = readFileSync(join(pageDir, 'index.html'), 'utf8').replace('%%TOKEN%%', token);
    if (live) page = page.replace('</body>', `<script>new EventSource('/__live?t=${token}').onmessage = () => location.reload();</script></body>`);
    return send(res, 200, page, types['.html']);
  }
  if (u.pathname.startsWith('/assets/')) {
    const f = join(pageDir, 'assets', basename(u.pathname));
    if (!existsSync(f)) return send(res, 404, 'not found', 'text/plain');
    res.writeHead(200, { 'content-type': types[extname(f)] ?? 'application/octet-stream', 'cache-control': live ? 'no-store' : 'max-age=3600' });
    return createReadStream(f).pipe(res);
  }
  if (req.headers['x-token'] !== token && u.searchParams.get('t') !== token) return send(res, 403, { error: 'missing key' });
  if (live && u.pathname === '/__live') {
    res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store' }); res.write(': on\n\n');
    liveClients.add(res); req.on('close', () => liveClients.delete(res));
    return;
  }
  if (u.pathname.startsWith('/shots/')) {
    const f = join(shotsDir, basename(u.pathname));
    if (!existsSync(f)) return send(res, 404, 'not found', 'text/plain');
    res.writeHead(200, { 'content-type': 'image/jpeg', 'cache-control': 'max-age=3600' });
    return createReadStream(f).pipe(res);
  }
  if (req.method === 'GET' && u.pathname === '/api/state') return send(res, 200, publicState());
  if (req.method !== 'POST') return send(res, 404, { error: 'not found' });
  let body;
  try { body = await readBody(req); } catch { return send(res, 400, { error: 'bad json' }); }

  if (u.pathname === '/api/rate') {
    const { id, verdict, liked = [], disliked = [], note = '' } = body;
    const clean = (a) => (Array.isArray(a) ? a : []).filter((r) => typeof r === 'string').slice(0, 12).map((r) => r.slice(0, 40));
    if (!state.screens.some((x) => x.id === id) || !['like', 'dislike', 'skip'].includes(verdict)) return send(res, 400, { error: 'bad rating' });
    delete state.ratings[id]; // re-rating moves it to the end, so Back always undoes the latest
    state.ratings[id] = { verdict, liked: clean(liked), disliked: clean(disliked), note: String(note).slice(0, 300) };
    save();
    return send(res, 200, publicState());
  }
  if (u.pathname === '/api/unrate') { delete state.ratings[body.id]; save(); return send(res, 200, publicState()); }
  if (u.pathname === '/api/more') {
    // "Keep sharpening": bring in the spares that loaded.
    for (const s of state.spares) if (s.status === 'ready' && !state.screens.includes(s)) state.screens.push(s);
    save();
    return send(res, 200, publicState());
  }
  if (u.pathname === '/api/add-url') {
    const checked = await checkSiteUrl(body.url);
    if (checked.error) return send(res, 400, { error: checked.error });
    const url = checked.url;
    const scr = { id: slug(url.href), url: url.href, type: body.type ?? 'Showpiece', status: 'loading', own: true };
    const same = [...state.screens, ...state.spares].find((x) => x.id === scr.id || new URL(x.url).hostname.replace(/^www\./, '') === url.hostname.replace(/^www\./, '') && new URL(x.url).pathname === url.pathname);
    if (same && state.screens.includes(same)) return send(res, 400, { error: 'That site is already in your screens.' });
    if (same) { state.screens.push(same); save(); startCapture([same]); return send(res, 200, publicState()); }
    state.screens.push(scr); save(); startCapture([scr]);
    return send(res, 200, publicState());
  }
  if (u.pathname === '/api/finish') {
    if (!readiness().ready && mode === 'full') return send(res, 400, { error: 'not ready yet' });
    finishRating();
    return send(res, 200, publicState());
  }
  if (u.pathname === '/api/mode') {
    if (!['off', 'advise', 'fix', 'gate'].includes(body.mode)) return send(res, 400, { error: 'bad mode' });
    state.judgeMode = body.mode; save();
    return send(res, 200, publicState());
  }
  if (u.pathname === '/api/to-done') { state.phase = 'done'; save(); return send(res, 200, publicState()); }
  if (u.pathname === '/api/route') {
    state.clashAnswer = body.yes ? 'yes' : 'no';
    if (body.yes && !alreadyRouted()) { appendFileSync(claudeMd, (existsSync(claudeMd) ? '\n' : '') + ROUTE_LINE + '\n'); state.routed = true; }
    save();
    return send(res, 200, publicState());
  }
  if (u.pathname === '/api/name') { state.name = String(body.name ?? '').trim().slice(0, 40); save(); return send(res, 200, publicState()); }
  if (u.pathname === '/api/close') {
    writeNotes();
    const where = writeConfig();
    state.finished = true; save();
    send(res, 200, { ok: true, config: where });
    finishedResolve(where);
    return;
  }
  send(res, 404, { error: 'not found' });
});

const port = Number(flag('--port') ?? 0);
server.listen(port, '127.0.0.1', () => {
  const addr = `http://127.0.0.1:${server.address().port}/?t=${token}`;
  console.log(`design-memory setup is open: ${addr}`);
  console.log('Rate the screens there. This window waits until you finish.');
  if (!args.includes('--no-open')) {
    const cmd = platform() === 'darwin' ? 'open' : platform() === 'win32' ? 'cmd' : 'xdg-open';
    const a = platform() === 'win32' ? ['/c', 'start', '', addr] : [addr];
    spawn(cmd, a, { stdio: 'ignore', detached: true }).unref();
  }
});

const where = await finished;
const s = state.summary ?? {};
console.log(`\nSetup done. Config: ${where}`);
if (s.summary?.length) console.log('Your taste: ' + s.summary.join(' '));
if (state.judgeTest) console.log(`Day-one judge test: ${state.judgeTest.score}/${state.judgeTest.of}. Judge mode: ${state.judgeMode}.`);
setTimeout(() => process.exit(0), 300);
