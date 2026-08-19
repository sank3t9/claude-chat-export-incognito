(function () {
  window.__CCE = window.__CCE || {};
  const SEL = window.__CCE.SEL;

  function createTurndown() {
    const td = new TurndownService({
      headingStyle: 'atx',
      codeBlockStyle: 'fenced',
      bulletListMarker: '-',
      emDelimiter: '*',
      strongDelimiter: '**'
    });

    // drop sr-only labels ("You said:", "Claude responded:")
    td.addRule('drop-sr-only', {
      filter: (node) =>
        node.nodeType === 1 && node.classList && node.classList.contains('sr-only'),
      replacement: () => ''
    });

    // claude wraps each assistant response in a 2-row grid: row-start-1 is
    // the collapsible meta section (thinking, web search, tool use, etc.),
    // row-start-2 is the actual response. drop row 1 entirely.
    td.addRule('claude-tool-section', {
      filter: (node) => {
        if (node.nodeType !== 1 || !node.classList) return false;
        if (
          !node.classList.contains('row-start-1') ||
          !node.classList.contains('col-start-1')
        ) {
          return false;
        }
        if (!node.closest(SEL.assistantContent)) return false;
        const parent = node.parentElement;
        if (!parent) return false;
        return /grid-rows-\[auto_auto\]/.test(parent.className || '');
      },
      replacement: () => ''
    });

    // belt-and-suspenders: drop favicon images if anything renders them
    // outside the row-start-1 section (e.g. inline citations).
    td.addRule('drop-favicons', {
      filter: (node) => {
        if (node.nodeName !== 'IMG') return false;
        const src = node.getAttribute('src') || '';
        return /(s2\/favicons|\/favicon)/.test(src);
      },
      replacement: () => ''
    });

    td.addRule('claude-code-block', {
      filter: (node) =>
        node.nodeName === 'PRE' &&
        node.classList &&
        node.classList.contains('code-block__code'),
      replacement: (_content, node) => {
        const code = node.textContent || '';
        const lang = inferCodeLanguage(node) || '';
        return `\n\n\`\`\`${lang}\n${stripTrailingNewlines(code)}\n\`\`\`\n\n`;
      }
    });

    // drop thinking / tool-use status buttons
    td.addRule('claude-status-button', {
      filter: (node) => {
        if (node.nodeName !== 'BUTTON') return false;
        if (!node.hasAttribute('aria-expanded')) return false;
        return !!node.closest(SEL.assistantContent);
      },
      replacement: () => ''
    });

    return td;
  }

  // walk a few levels up looking for a small text token that looks like a
  // language tag ("python", "ts", "bash" etc)
  function inferCodeLanguage(preNode) {
    let parent = preNode.parentElement;
    for (let depth = 0; depth < 3 && parent; depth++) {
      const candidates = parent.querySelectorAll('span, div');
      for (const c of candidates) {
        if (c.contains(preNode)) continue;
        const txt = (c.textContent || '').trim();
        if (txt && txt.length <= 20 && /^[a-z][a-z0-9+#.\-]*$/i.test(txt)) {
          return txt.toLowerCase();
        }
      }
      parent = parent.parentElement;
    }
    return '';
  }

  function stripTrailingNewlines(s) {
    return s.replace(/\n+$/g, '');
  }

  function buildMarkdown({ messages, title }) {
    const td = createTurndown();
    const lines = [];

    lines.push(`# ${title}`);
    lines.push('');

    for (const m of messages) {
      lines.push(m.role === 'user' ? '## Human' : '## Claude');
      lines.push('');

      let body;
      if (typeof m.md === 'string') {
        // api path: already markdown source, use as-is
        body = m.md.trim();
      } else if (m.role === 'user') {
        body = (m.text || '').replace(/\s+$/g, '');
      } else {
        body = td.turndown(m.html || '').trim();
      }

      lines.push(body || '*(empty)*');
      lines.push('');
    }

    return lines.join('\n').replace(/\n{3,}/g, '\n\n').trimEnd() + '\n';
  }

  function sanitizeFilename(name) {
    const cleaned = (name || '')
      .replace(/[<>:"/\\|?*\x00-\x1f]/g, '_')
      .replace(/\s+/g, '_')
      .replace(/_{2,}/g, '_')
      .replace(/^_+|_+$/g, '')
      .toLowerCase()
      .slice(0, 100);
    return cleaned || 'claude_conversation';
  }

  window.__CCE.markdown = {
    buildMarkdown,
    sanitizeFilename
  };
})();
