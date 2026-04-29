(function () {
  window.__CCE = window.__CCE || {};
  const SEL = window.__CCE.SEL;

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  // claude virtualizes long chats. scroll to top so older turns mount,
  // then back to bottom. bail when count stops growing.
  async function scrollToLoadAll({ maxIterations = 40, settleDelayMs = 150 } = {}) {
    const container = document.querySelector(SEL.scrollContainer);
    if (!container) return;

    const countTurns = () => document.querySelectorAll(SEL.turn).length;

    let lastCount = countTurns();
    let stable = 0;

    for (let i = 0; i < maxIterations; i++) {
      container.scrollTop = 0;
      await sleep(settleDelayMs);

      const c = countTurns();
      if (c === lastCount) {
        stable += 1;
        if (stable >= 3) break;
      } else {
        stable = 0;
        lastCount = c;
      }
    }

    container.scrollTop = container.scrollHeight;
    await sleep(settleDelayMs);
  }

  function classifyTurn(turnEl) {
    if (turnEl.querySelector(SEL.humanContent)) return 'user';
    if (turnEl.querySelector(SEL.assistantStreaming)) return 'assistant';
    return null;
  }

  function extractUserText(turnEl) {
    const el = turnEl.querySelector(SEL.humanContent);
    return el ? el.textContent.replace(/\s+$/g, '') : '';
  }

  function extractAssistantHTML(turnEl) {
    const el = turnEl.querySelector(SEL.assistantContent);
    // outerHTML, not innerHTML — turndown rules use closest() to scope themselves.
    return el ? el.outerHTML : '';
  }

  function extractMessages() {
    const turns = Array.from(document.querySelectorAll(SEL.turn));
    const out = [];

    for (const turn of turns) {
      const role = classifyTurn(turn);
      if (!role) continue;

      out.push({
        role,
        text: role === 'user' ? extractUserText(turn) : null,
        html: role === 'assistant' ? extractAssistantHTML(turn) : null
      });
    }

    return out;
  }

  function deriveTitle(apiData) {
    if (apiData?.name) {
      const t = apiData.name.trim();
      if (t && t !== 'New conversation') return t;
    }

    const titleEl = document.querySelector(SEL.chatTitle);
    const domTitle = titleEl?.textContent?.trim();
    if (domTitle && domTitle !== 'Claude' && !/new conversation/i.test(domTitle)) {
      return domTitle;
    }

    // incognito fallback: use the "You said: ..." sr-only heading
    const sr = document.querySelector(SEL.srOnlyHeading);
    const srText = sr?.textContent?.trim() || '';
    const m = srText.match(/^You said:\s*(.+)$/i);
    if (m && m[1]) return m[1].slice(0, 80);

    return 'claude_conversation';
  }

  window.__CCE.extractor = {
    scrollToLoadAll,
    extractMessages,
    deriveTitle
  };
})();
