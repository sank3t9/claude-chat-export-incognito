#!/usr/bin/env node
// builds source.zip for amo source-code submission.
// excludes node_modules, lib/turndown.umd.js (regenerated), .git, .xpi, etc.
const fs = require('fs');
const path = require('path');
const archiver = require('archiver');

const ROOT = path.join(__dirname, '..');
const out = path.join(ROOT, 'source.zip');

const INCLUDE = [
  'manifest.json',
  'package.json',
  'package-lock.json',
  'BUILD.md',
  'README.md',
  'LICENSE',
  'PRIVACY.md',
  '.gitignore',
  '.gitattributes',
  'src',
  'icons',
  'scripts'
];

(async () => {
  if (fs.existsSync(out)) fs.unlinkSync(out);

  const output = fs.createWriteStream(out);
  const archive = archiver('zip', { zlib: { level: 9 } });

  output.on('close', () => {
    const kb = (archive.pointer() / 1024).toFixed(1);
    console.log(`[source-zip] wrote ${path.relative(ROOT, out)} (${kb} KB)`);
  });

  archive.on('warning', (err) => {
    if (err.code === 'ENOENT') console.warn('[source-zip] warn:', err.message);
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
  console.error('[source-zip] failed:', err);
  process.exit(1);
});
