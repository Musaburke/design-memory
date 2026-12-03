#!/usr/bin/env node
// Prints the config path, or "none" (then run setup). Used by SKILL.md step 0.
import { configPath, dataDir } from './config.mjs';
console.log(configPath() ?? `none (setup writes ${dataDir}/config.json)`);
