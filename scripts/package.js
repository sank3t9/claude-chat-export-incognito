#!/usr/bin/env node
// builds claude-chat-exporter-<version>.xpi (a zip of just the runtime files).
// run: npm run package
const fs = require('fs');
const path = require('path');
const archiver = require('archiver');

const ROOT = path.join(__dirname, '..');
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.json'), 'utf8'));
const out = path.join(ROOT, `claude-chat-exporter-${manifest.version}.xpi`);

const INCLUDE = [
  'manifest.json',
  'src',
  'lib',
  'icons',
  'LICENSE',
  'README.md',
  'PRIVACY.md'
];

(async () => {
  if (!fs.existsSync(path.join(ROOT, 'lib', 'turndown.umd.js'))) {
    console.error('[package] lib/turndown.umd.js missing. run "npm install" first.');
    process.exit(1);
  }

  if (fs.existsSync(out)) fs.unlinkSync(out);

  const output = fs.createWriteStream(out);
  const archive = archiver('zip', { zlib: { level: 9 } });

  output.on('close', () => {
    const kb = (archive.pointer() / 1024).toFixed(1);
    console.log(`[package] wrote ${path.relative(ROOT, out)} (${kb} KB)`);
  });

  archive.on('warning', (err) => {
    if (err.code === 'ENOENT') console.warn('[package] warn:', err.message);
    else throw err;
  });
  archive.on('error', (err) => { throw err; });

  archive.pipe(output);

  for (const entry of INCLUDE) {
    const full = path.join(ROOT, entry);
    if (!fs.existsSync(full)) continue;
    const stat = fs.statSync(full);
    if (stat.isDirectory()) archive.directory(full, entry);
    else archive.file(full, { name: entry });
  }

  await archive.finalize();
})().catch((err) => {
  console.error('[package] failed:', err);
  process.exit(1);
});
