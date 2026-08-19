# Build Instructions

This document is for AMO reviewers and anyone reproducing the `.xpi` from source.

## Build environment

- **OS**: any (tested on Windows 10/11, macOS, Linux)
- **Node.js**: 18.0.0 or later (LTS recommended). Download: <https://nodejs.org/>
- **npm**: 9.0.0 or later (bundled with Node.js)

No other build tools, system libraries, or environment variables are required.

## Single-command build

From the project root:

```bash
npm run build
```

This is equivalent to running:

```bash
npm install
npm run package
```

The output is `claude-chat-exporter-<version>.xpi` in the project root, where `<version>` is the `version` field of `manifest.json`. For version `0.1.1`, the file is `claude-chat-exporter-0.1.1.xpi`.

## What each step does

1. `npm install`
   - Installs dependencies declared in `package.json` and pinned by `package-lock.json`. The only runtime dependency is `turndown` (an HTML-to-Markdown library); the only build-time dependency is `archiver` (for creating the zip).
   - Triggers the `postinstall` hook, which runs `scripts/setup.js`. That script copies `node_modules/turndown/dist/turndown.js` to `lib/turndown.umd.js`. This is the only third-party file shipped inside the extension and is included verbatim from the published npm package, with no modification.

2. `npm run package` (calls `scripts/package.js`)
   - Creates a zip archive of the runtime files (`manifest.json`, `src/`, `lib/`, `icons/`, `LICENSE`, `README.md`, `PRIVACY.md`) with the `.xpi` extension.
   - Excludes development files: `node_modules/`, `scripts/`, `package.json`, `package-lock.json`, `.git/`, `*.xpi`, `.gitignore`, `.gitattributes`, `BUILD.md`.

## Source code transformations

**None.** All files in `src/` are plain ES2020 JavaScript, HTML, and CSS. They are loaded directly by Firefox without transpilation, bundling, or minification.

The single exception is `lib/turndown.umd.js`, which is the unmodified UMD build of [Turndown](https://www.npmjs.com/package/turndown) — a published open-source third-party library, at the exact version pinned in `package-lock.json` (currently 7.2.4). It is not minified; it is the readable UMD distribution as published to npm. It is included as-is from `node_modules/turndown/dist/turndown.js`. To verify, after running `npm install`, compare the two files:

```bash
# unix
diff lib/turndown.umd.js node_modules/turndown/dist/turndown.js
# windows
fc lib\turndown.umd.js node_modules\turndown\dist\turndown.js
```

The files are identical.

## Verifying the .xpi matches a fresh build

```bash
npm run build
unzip -l claude-chat-exporter-0.1.1.xpi
```

You should see the runtime files listed; nothing else.
