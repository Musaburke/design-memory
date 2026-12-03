// Captures one screen per site for the rating page: 1440x900 viewport, first screen, cookie banners dismissed.
// Runs a few at a time so the page can start showing screens while the rest load.
import { mkdirSync, existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { playwright } from './pw.mjs';

const DISMISS = [
  '#onetrust-accept-btn-handler', 'button#accept-cookies', '[aria-label="Accept all"]', '[aria-label="Accept cookies"]',
  'button:has-text("Accept all")', 'button:has-text("Accept All")', 'button:has-text("Accept")', 'button:has-text("I agree")',
  'button:has-text("Allow all")', 'button:has-text("Got it")', 'button:has-text("OK")',
];

export const slug = (url) => url.replace(/^https?:\/\/(www\.)?/, '').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase();

export async function captureAll(sites, outDir, { concurrency = 4, onDone = () => {} } = {}) {
  mkdirSync(outDir, { recursive: true });
  const { chromium } = await playwright();
  const browser = await chromium.launch({ channel: 'chrome' });
  const queue = [...sites];
  async function worker() {
    while (queue.length) {
      const site = queue.shift();
      const file = join(outDir, `${slug(site.url)}.jpg`);
      if (existsSync(file) && statSync(file).size > 5000) { onDone(site, file, null); continue; }
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'en-GB', userAgent: undefined });
      const page = await ctx.newPage();
      try {
        await page.goto(site.url, { waitUntil: 'load', timeout: 25000 });
        await page.waitForTimeout(2500);
        for (const sel of DISMISS) {
          const el = page.locator(sel).first();
          if (await el.isVisible({ timeout: 150 }).catch(() => false)) { await el.click({ timeout: 1000 }).catch(() => {}); await page.waitForTimeout(500); break; }
        }
        await page.evaluate(() => window.scrollTo(0, 0));
        await page.waitForTimeout(1200);
        const blocked = await page.evaluate(() => /security verification|just a moment|verify you are human|access denied|are you a robot/i.test(document.body?.innerText?.slice(0, 2000) ?? ''));
        if (blocked) throw new Error('bot check or blocked page');
        await page.screenshot({ path: file, quality: 72 });
        onDone(site, file, null);
      } catch (e) {
        onDone(site, null, String(e.message ?? e).split('\n')[0]);
      } finally {
        await ctx.close();
      }
    }
  }
  await Promise.all(Array.from({ length: concurrency }, worker));
  await browser.close();
}
