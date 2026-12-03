#!/usr/bin/env node
// Reopen the rating page to rate more screens (spares and your own sites). Same as setup.mjs --more.
process.argv.splice(2, 0, '--more');
await import('./setup.mjs');
