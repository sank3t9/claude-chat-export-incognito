#!/usr/bin/env node
// copies the turndown umd build from node_modules into lib/ so the extension
// can load it as a content script without a build step.
const fs = require('fs');
const path = require('path');

const SRC = path.join(__dirname, '..', 'node_modules', 'turndown', 'dist', 'turndown.js');
const DEST_DIR = path.join(__dirname, '..', 'lib');
const DEST = path.join(DEST_DIR, 'turndown.umd.js');

if (!fs.existsSync(SRC)) {
  console.error(`[setup] missing ${SRC}`);
  console.error('[setup] run "npm install" first.');
  process.exit(1);
}

fs.mkdirSync(DEST_DIR, { recursive: true });
fs.copyFileSync(SRC, DEST);
console.log(`[setup] copied turndown -> ${path.relative(process.cwd(), DEST)}`);
