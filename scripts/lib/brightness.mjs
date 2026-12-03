// Mean brightness (0-255) of an image. ffmpeg is optional: without it, the browser measures it.
// Uses the JPEG luma formula (BT.601: 0.299 R + 0.587 G + 0.114 B), rounded per pixel like a decoded JPEG luma plane, so it tracks the ffmpeg YAVG the bank was built with (within 0.1).
import { readFileSync } from 'node:fs';
import { extname } from 'node:path';
import { execFileSync } from 'node:child_process';
import { playwright } from './pw.mjs';

let browser;
async function page() {
  if (!browser) {
    const { chromium } = await playwright();
    browser = await chromium.launch({ channel: 'chrome' });
  }
  return browser.newPage();
}

// ffmpeg when installed (keeps a bank built with ffmpeg picking exactly as before), else the browser.
let hasFfmpeg;
function ffmpegY(file) {
  if (hasFfmpeg === undefined) { try { execFileSync('ffmpeg', ['-version'], { stdio: 'ignore' }); hasFfmpeg = true; } catch { hasFfmpeg = false; } }
  if (!hasFfmpeg) return null;
  const r = execFileSync('sh', ['-c', 'ffmpeg -v info -i "$1" -vf signalstats,metadata=print:key=lavfi.signalstats.YAVG -f null - 2>&1', 'sh', file], { encoding: 'utf8' });
  const m = r.match(/YAVG=([\d.]+)/);
  return m ? Math.round(Number(m[1])) : null;
}

export async function brightness(file) {
  const viaFfmpeg = process.env.DM_NO_FFMPEG ? null : ffmpegY(file);
  if (viaFfmpeg !== null) return viaFfmpeg;
  const mime = { '.png': 'image/png', '.webp': 'image/webp' }[extname(file).toLowerCase()] ?? 'image/jpeg';
  const src = `data:${mime};base64,${readFileSync(file).toString('base64')}`;
  const p = await page();
  const y = await p.evaluate(async (src) => {
    const img = new Image();
    img.src = src;
    await img.decode();
    const c = new OffscreenCanvas(img.naturalWidth, img.naturalHeight);
    const ctx = c.getContext('2d');
    ctx.drawImage(img, 0, 0);
    const d = ctx.getImageData(0, 0, c.width, c.height).data;
    let sum = 0;
    for (let i = 0; i < d.length; i += 4) sum += Math.round(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]);
    return sum / (d.length / 4);
  }, src);
  await p.close();
  return Math.round(y);
}

export async function closeBrowser() { if (browser) await browser.close(); browser = undefined; }
