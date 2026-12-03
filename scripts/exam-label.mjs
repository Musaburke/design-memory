#!/usr/bin/env node
// Serve the judge exam's label page so the user can mark each screen "ship it" or not.
// Usage: node scripts/exam-label.mjs <exam-dir> [port]
// <exam-dir> holds cases.json, img/ and (after labelling) labels.json. Labels save on every pick.
import { createServer } from 'node:http';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = process.argv[2];
const port = Number(process.argv[3] || 8799);
if (!dir || !existsSync(join(dir, 'cases.json'))) {
  console.error('Usage: exam-label.mjs <exam-dir with cases.json> [port]');
  process.exit(1);
}
const page = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'exam-label.html'), 'utf8');
const labelsFile = join(dir, 'labels.json');
const types = { '.jpg': 'image/jpeg', '.png': 'image/png', '.json': 'application/json' };

createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  if (req.method === 'POST' && url.pathname === '/label') {
    let body = '';
    req.on('data', (c) => (body += c));
    req.on('end', () => {
      const { id, verdict, note } = JSON.parse(body);
      const labels = existsSync(labelsFile) ? JSON.parse(readFileSync(labelsFile, 'utf8')) : {};
      labels[id] = { verdict, note: note || '', date: new Date().toISOString().slice(0, 10) };
      writeFileSync(labelsFile, JSON.stringify(labels, null, 2));
      res.end('ok');
    });
    return;
  }
  if (url.pathname === '/') return res.end(page);
  if (url.pathname === '/cases.json' || url.pathname === '/labels.json') {
    const f = join(dir, url.pathname);
    res.setHeader('content-type', 'application/json');
    return res.end(existsSync(f) ? readFileSync(f) : '{}');
  }
  const f = join(dir, 'img', url.pathname.replace(/^\/img\//, '').replace(/\.\./g, ''));
  if (url.pathname.startsWith('/img/') && existsSync(f)) {
    res.setHeader('content-type', types[extname(f)] || 'application/octet-stream');
    return res.end(readFileSync(f));
  }
  res.statusCode = 404;
  res.end();
}).listen(port, '127.0.0.1', () => console.log(`Label page: http://localhost:${port}`));
