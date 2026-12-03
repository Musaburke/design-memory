#!/usr/bin/env node
// Measure how smooth a page scrolls in Chrome and WebKit, and optionally save frames for the judge.
// Ported from Down to the pixel's tools/scroll-perf.mjs.
// Usage:
//   node scripts/motion-check.mjs [path-or-url] [--mobile] [--headed] [--throttle <n>] [--wait <ms>] [--frames <n>] [--no-webkit]
//   node scripts/motion-check.mjs /                -> http://localhost:4321/
//   BASE_URL=http://localhost:4325 node scripts/motion-check.mjs /
// Measure a production build (`npm run preview` or similar), not a dev server: dev serves unbundled modules.
// --headed opens real windows so WebGL runs on the GPU. Headless Chrome draws WebGL in software, so use
//   --headed for any 3D page. The verdict comes from a headed, normal-vsync run on mains power: low battery or
//   Low Power Mode caps Chrome at 30 fps, so say so rather than call 33 ms frames a result.
// --throttle 4 slows Chrome's CPU 4x (a rough mid-range phone; it models CPU, not GPU).
// --frames 6 saves that many evenly spaced frames during the Chrome scroll to .tmp/frames/ (for the judge).
// WebKit is close to Safari but not Safari. Anything only Safari could show stays unchecked: say so.
// Chrome needs Google Chrome installed; WebKit downloads the first time this runs.
import { playwright, ensureWebkit } from './lib/pw.mjs';
const { chromium, webkit } = await playwright();
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

const args = process.argv.slice(2);
const flag = (name) => { const i = args.indexOf(name); return i > -1 ? args[i + 1] : undefined; };
const throttle = Number(flag('--throttle') ?? 1);
const wait = Number(flag('--wait') ?? 1500);
const frameCount = Number(flag('--frames') ?? 0);
const mobile = args.includes('--mobile');
const headed = args.includes('--headed');
const positional = args.filter((a, i) => !a.startsWith('--') && !['--throttle', '--wait', '--frames'].includes(args[i - 1]));
const target = positional[0] ?? '/';
const base = process.env.BASE_URL ?? 'http://localhost:4321';
const url = /^https?:\/\//.test(target) ? target : base + (target.startsWith('/') ? target : '/' + target);
const vp = mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 };

async function run(engine, name) {
  const browser = await engine.launch({ ...(name === 'chrome' ? { channel: 'chrome' } : {}), headless: !headed });
  try {
    const page = await browser.newPage({ viewport: vp });
    await page.goto(url, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(wait);
    if (name === 'chrome' && throttle > 1) {
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: throttle });
    }

    await page.evaluate(() => {
      const w = window;
      w.__perf = { frames: [], long: [], slow: [] };
      // Long tasks are Chrome-only; WebKit reports frame times alone.
      try {
        new PerformanceObserver((l) => { for (const e of l.getEntries()) w.__perf.long.push({ d: e.duration, y: scrollY }); })
          .observe({ type: 'longtask', buffered: false });
      } catch {}
      let last = performance.now();
      const tick = (t) => { const d = t - last; w.__perf.frames.push(d); if (d > 50) w.__perf.slow.push({ d, y: scrollY }); last = t; if (!w.__perf.stop) requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    });

    // Wheel down the whole page in steady steps, like a trackpad.
    const height = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    const shots = frameCount && name === 'chrome' ? new Set(Array.from({ length: frameCount }, (_, i) => Math.round((height * (i + 0.5)) / frameCount / 120))) : new Set();
    if (shots.size) mkdirSync('.tmp/frames', { recursive: true });
    await page.mouse.move(vp.width / 2, vp.height / 2);
    let step = 0;
    for (let y = 0; y < height; y += 120, step++) {
      await page.mouse.wheel(0, 120);
      await page.waitForTimeout(16);
      if (shots.has(step)) {
        const file = join('.tmp/frames', `frame-${String(step).padStart(4, '0')}.jpg`);
        await page.screenshot({ path: file, quality: 60, scale: 'css' });
        console.log(`  frame ${file}`);
      }
    }
    await page.waitForTimeout(500);

    const perf = await page.evaluate(() => { window.__perf.stop = true; return window.__perf; });
    // Screenshot pauses distort the frames around them, so a run that saves frames is flagged as unreliable.
    const frames = perf.frames.slice(2).sort((a, b) => a - b);
    const pct = (p) => frames[Math.min(frames.length - 1, Math.floor(frames.length * p))] ?? 0;
    const over = (ms) => frames.filter((f) => f > ms).length;
    const fmt = (n) => n.toFixed(1).padStart(6);
    console.log(`${name}  ${url}  ${vp.width}x${vp.height}${name === 'chrome' ? `  CPU x${throttle}` : ''}  scrolled ${height}px${shots.size ? '  (frames saved: timings unreliable)' : ''}`);
    console.log(`  frames ${frames.length}  median ${fmt(pct(0.5))}ms  p95 ${fmt(pct(0.95))}ms  p99 ${fmt(pct(0.99))}ms  worst ${fmt(frames.at(-1) ?? 0)}ms`);
    console.log(`  over 16.7ms: ${over(16.7)}  over 33ms: ${over(33)}${name === 'chrome' ? `  long tasks: ${perf.long.length} (${perf.long.reduce((a, b) => a + b.d, 0).toFixed(0)}ms)` : ''}`);
    for (const s of perf.slow.slice(1, 6)) console.log(`  slow frame ${s.d.toFixed(0)}ms at scrollY ${Math.round(s.y)}`);
  } finally {
    await browser.close();
  }
}

await run(chromium, 'chrome');
if (!args.includes('--no-webkit')) {
  try { await run(webkit, 'webkit'); }
  catch (e) {
    if (!/Executable doesn't exist|browserType.launch/.test(String(e))) throw e;
    console.log('WebKit not downloaded yet: fetching it once (about 70 MB)...');
    await ensureWebkit();
    await run(webkit, 'webkit');
  }
}
console.log('Safari itself is unchecked: WebKit is close but not identical.');
