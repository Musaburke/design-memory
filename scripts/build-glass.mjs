#!/usr/bin/env node
// Bundle the setup page's 3D glass background (setup/src/glass-scene.js + Three.js) into setup/assets/glass.js.
// Run after editing the scene: npm run build:glass. The output is committed so setup needs no build step.
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
await build({
  entryPoints: [join(root, 'setup/src/glass-scene.js')],
  outfile: join(root, 'setup/assets/glass.js'),
  bundle: true, minify: true, format: 'iife', globalName: 'DMGlass', target: 'es2020',
  legalComments: 'eof',
});
console.log('built setup/assets/glass.js');
