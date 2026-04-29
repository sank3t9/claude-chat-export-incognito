# Claude Chat Exporter

A Firefox extension to export Claude.ai conversations to Markdown — works on **incognito chats** too (since those aren't saved server-side, no API can fetch them; this just reads the page DOM).

> Unofficial / third-party. Not affiliated with Anthropic.

## What you get

- `# Title`, `## Human`, `## Claude` and that's it
- Code blocks, lists, tables, formatting all preserved (Turndown does most of the heavy lifting)
- No timestamps, no thinking-block summaries, no metadata noise

## Setup

```bash
git clone https://github.com/sank3t9/claude-chat-export-incognito.git
cd claude-chat-export-incognito
npm install
```

`npm install` runs `scripts/setup.js`, which copies `node_modules/turndown/dist/turndown.js` into `lib/turndown.umd.js`. If you ever delete that file, run `npm run setup` again.

### Load in Firefox

1. Go to `about:debugging#/runtime/this-firefox`
2. Click **Load Temporary Add-on…**
3. Pick `manifest.json`

It stays loaded until Firefox restarts. For a build that survives restarts, package it (`npm run package`) and either submit to AMO or self-sign through the AMO submission flow.

## Use

1. Open a Claude chat (incognito or not)
2. Click the toolbar icon → **Export this chat**
3. The `.md` lands in your downloads folder

Filename comes from the chat title (or first user message for incognito).

## Build

```bash
npm run package    # writes claude-chat-exporter-<version>.xpi
```

## Layout

```
manifest.json        # MV3, Firefox
src/
  selectors.js       # all DOM selectors live here
  api.js             # title fetch for non-incognito chats
  extractor.js       # scroll + DOM walk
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
```

## When Claude changes their UI

Selectors live in `src/selectors.js`. To check what's broken, paste this in the console on a Claude page:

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

## Known limits

- Thinking blocks are dropped. Their content is lazy-loaded only when expanded, so even if you wanted them you'd only get the summary. Expand them in the UI before exporting if you need the body.
- Artifacts aren't captured (they live in a side panel outside the message DOM).
- Image attachments: alt text only, no binary data.

## Privacy

[PRIVACY.md](./PRIVACY.md) — short version: nothing leaves your browser.

## License

[MIT](./LICENSE)
