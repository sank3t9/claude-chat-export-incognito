<h1 align="center">Claude Chat Exporter</h1>

<p align="center">
  Export Claude.ai conversations to Markdown — <strong>including incognito chats</strong>.
</p>

<p align="center">
  <a href="https://addons.mozilla.org/en-US/firefox/addon/claude-chat-export-incognito/">
    <img alt="Get the add-on for Firefox" src="https://img.shields.io/amo/v/claude-chat-export-incognito?label=Firefox%20Add-on&logo=firefoxbrowser&logoColor=white&color=FF7139">
  </a>
  <a href="https://addons.mozilla.org/en-US/firefox/addon/claude-chat-export-incognito/">
    <img alt="Users" src="https://img.shields.io/amo/users/claude-chat-export-incognito?color=555">
  </a>
  <a href="./LICENSE">
    <img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-blue">
  </a>
</p>

<p align="center">
  <a href="https://addons.mozilla.org/en-US/firefox/addon/claude-chat-export-incognito/"><strong>→ Install from addons.mozilla.org</strong></a>
</p>

> Unofficial / third-party. Not affiliated with Anthropic.

---

## Install

**[Get it from Firefox Add-ons](https://addons.mozilla.org/en-US/firefox/addon/claude-chat-export-incognito/)** — one click, auto-updates.

Firefox 140+ (Android 142+). To build it yourself instead, see [Development](#development).

## Use

1. Open a Claude chat — incognito or not
2. Click the toolbar icon → **Export this chat**
3. The `.md` lands in your downloads folder

The filename comes from the chat title, or the first user message for incognito chats.

## What you get

`# Title`, then `## Human` / `## Claude`. That's it.

- Code blocks, lists, tables and inline formatting all preserved
- No timestamps, no thinking-block summaries, no metadata noise

## How it works

Two paths, picked automatically:

| Chat type | Source | Why |
| --- | --- | --- |
| **Named** | Claude's own conversation data | Full transcript as Markdown source — exact, and unaffected by interface redesigns |
| **Incognito** | The page itself | Incognito chats are never saved server-side, so there is nothing to fetch |

Incognito export has to work around virtualization: Claude unmounts off-screen messages from the page, so the extension sweeps the conversation top to bottom and stitches the partial reads back together.

Nothing is ever sent anywhere. See [PRIVACY.md](./PRIVACY.md).

## Known limits

- **Thinking blocks are dropped.** Their content is lazy-loaded only when expanded, so even if you wanted them you'd get the summary. Expand them in the UI before exporting if you need the body.
- **Artifacts aren't captured** — they live in a side panel outside the message DOM.
- **Image attachments** come through as alt text only, no binary data.

## Development

```bash
git clone https://github.com/sank3t9/claude-chat-export-incognito.git
cd claude-chat-export-incognito
npm install
```

`npm install` runs `scripts/setup.js`, which copies `node_modules/turndown/dist/turndown.js` into `lib/turndown.umd.js`. If that file goes missing, run `npm run setup`.

**Load it in Firefox:**

1. Go to `about:debugging#/runtime/this-firefox`
2. **Load Temporary Add-on…**
3. Pick `manifest.json`

It stays loaded until Firefox restarts. After editing anything in `src/`, hit **Reload** on the add-on *and* reload the claude.ai tab — content scripts only re-inject on page load.

**Build:**

```bash
npm run package      # -> claude-chat-exporter-<version>.xpi
npm run source-zip   # -> source.zip, for AMO source submission
npm run build        # npm install && npm run package
```

Reproducible-build details are in [BUILD.md](./BUILD.md).

## Layout

```
manifest.json        # MV3, Firefox
src/
  selectors.js       # all DOM selectors live here
  api.js             # title + full transcript for named chats
  extractor.js       # scroll sweep + incremental DOM harvest (incognito)
  markdown.js        # turndown + a few claude-specific rules
  content.js         # popup <-> page glue
  background.js      # download trigger
  popup.html/.css/.js
lib/
  turndown.umd.js    # added by `npm install`
icons/icon.svg
scripts/
  setup.js           # copies turndown into lib/
  package.js         # builds the .xpi
  source-zip.js      # builds source.zip
```

## When Claude changes their UI

Named chats don't touch the DOM, so a redesign mostly affects **incognito** exports. The extractor also degrades rather than breaking: it auto-detects the scroll container, and if the turn wrapper attribute disappears it queries message elements directly.

Selectors live in [`src/selectors.js`](./src/selectors.js) and accept comma-separated fallbacks. To see what's broken, paste this into the console on a Claude page:

```js
(function () {
  const counts = (s) => document.querySelectorAll(s).length;
  console.log({
    'data-test-render-count': counts('[data-test-render-count]'),
    'data-testid=user-message': counts('[data-testid="user-message"]'),
    'data-is-streaming': counts('[data-is-streaming]'),
    'font-claude-response': counts('.font-claude-response'),
    'pre.code-block__code': counts('pre.code-block__code')
  });
})();
```

If any of those drop to zero on a chat that has messages, that selector needs updating.

## License

[MIT](./LICENSE)
