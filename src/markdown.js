(function () {
  window.__CCE = window.__CCE || {};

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
        return !!node.closest('.font-claude-response');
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
      if (m.role === 'user') {
        const text = (m.text || '').replace(/\s+$/g, '') || '*(empty)*';
        lines.push('## Human');
        lines.push('');
        lines.push(text);
        lines.push('');
      } else {
        const md = td.turndown(m.html || '').trim() || '*(empty)*';
        lines.push('## Claude');
        lines.push('');
        lines.push(md);
        lines.push('');
      }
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
