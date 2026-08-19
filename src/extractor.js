(function () {
  window.__CCE = window.__CCE || {};
  const SEL = window.__CCE.SEL;

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  // --- scroll container ------------------------------------------------------

  function isScrollable(el) {
    if (!el || el.scrollHeight <= el.clientHeight + 16) return false;
    if (el === document.scrollingElement) return true;
    const oy = getComputedStyle(el).overflowY;
    return oy === 'auto' || oy === 'scroll';
  }

  // prefer the known selector; if claude renames it, fall back to walking up
  // from a message element to whatever actually scrolls.
  function findScrollContainer() {
    const direct = document.querySelector(SEL.scrollContainer);
    if (direct) return direct;

    const probe =
      document.querySelector(SEL.humanContent) ||
      document.querySelector(SEL.assistantContent) ||
      document.querySelector(SEL.turn);

    for (let el = probe; el; el = el.parentElement) {
      if (isScrollable(el)) return el;
    }
    return isScrollable(document.scrollingElement) ? document.scrollingElement : null;
  }

  // --- reading currently-mounted messages ------------------------------------

  // identity key for a message, built from textContent — not outerHTML, whose
  // attributes and classes churn between renders. deliberately excludes the
  // text length so a half-rendered capture still matches the same message once
  // it fills in; `len` is carried separately so the fuller capture wins.
  function keyOf(role, text) {
    return `${role[0]}:${(text || '').replace(/\s+/g, ' ').trim().slice(0, 200)}`;
  }

  function messageFromElement(role, contentEl) {
    const raw = contentEl.textContent || '';
    if (role === 'user') {
      const text = raw.replace(/\s+$/g, '');
      return { role, text, html: null, key: keyOf(role, text), len: text.length };
    }
    // outerHTML, not innerHTML — turndown rules use closest() to scope themselves.
    return {
      role,
      text: null,
      html: contentEl.outerHTML,
      key: keyOf(role, raw),
      len: raw.length
    };
  }

  function mountedMessages() {
    const turns = Array.from(document.querySelectorAll(SEL.turn));
    if (turns.length > 0) {
      const out = [];
      for (const turn of turns) {
        const humanEl = turn.querySelector(SEL.humanContent);
        if (humanEl) {
          out.push(messageFromElement('user', humanEl));
          continue;
        }
        const streamEl = turn.querySelector(SEL.assistantStreaming);
        if (streamEl) {
          // if the content class was renamed, fall back to the streaming
          // wrapper itself — noisier markdown beats losing the message.
          out.push(
            messageFromElement('assistant', turn.querySelector(SEL.assistantContent) || streamEl)
          );
        }
      }
      return out;
    }

    // fallback if the turn-wrapper attribute is gone entirely: query message
    // elements directly and sort them into document order.
    const nodes = [];
    for (const el of document.querySelectorAll(SEL.humanContent)) nodes.push({ el, role: 'user' });
    for (const el of document.querySelectorAll(SEL.assistantContent)) {
      nodes.push({ el, role: 'assistant' });
    }
    const top = nodes.filter((n) => !nodes.some((o) => o !== n && o.el.contains(n.el)));
    top.sort((a, b) =>
      a.el.compareDocumentPosition(b.el) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1
    );
    return top.map((n) => messageFromElement(n.role, n.el));
  }

  // merge one harvest into the accumulated list.
  //
  // a harvest is a PARTIAL but IN-ORDER observation of the conversation. claude
  // unmounts the content of off-screen turns, so a single read can be missing
  // turns from anywhere in the middle — it is NOT a contiguous window. that
  // rules out stitching on a suffix/prefix overlap (no overlap exists, and
  // falling back to "append everything" duplicates the whole conversation once
  // per scroll step).
  //
  // instead walk the harvest with a cursor into `collected`, anchoring on
  // messages already seen and splicing unseen ones into the gap between two
  // anchors. the cursor only moves forward, so genuinely repeated messages
  // ("ok", "yes") stay distinct rather than collapsing into one.
  function mergeHarvest(collected, harvest) {
    let cursor = 0;
    for (const msg of harvest) {
      let found = -1;
      for (let i = cursor; i < collected.length; i++) {
        if (collected[i].key === msg.key) {
          found = i;
          break;
        }
      }
      if (found === -1) {
        collected.splice(cursor, 0, msg);
        cursor += 1;
      } else {
        // same message seen again — keep whichever capture is more complete
        if (msg.len > collected[found].len) collected[found] = msg;
        cursor = found + 1;
      }
    }
  }

  // --- main entry ------------------------------------------------------------

  // scroll to the top, then sweep back down harvesting at every step.
  // reading the dom once at the end is NOT enough: claude unmounts off-screen
  // turns, so a single read only ever sees the tail of the conversation.
  async function collectMessages({ maxIterations = 400, settleDelayMs = 200, onProgress } = {}) {
    const container = findScrollContainer();
    const collected = [];

    if (!container) {
      // nothing scrolls (short chat) — everything is already mounted.
      mergeHarvest(collected, mountedMessages());
      return collected;
    }

    // 1) go to the top and wait until older turns stop mounting/loading.
    let stable = 0;
    let marker = '';
    for (let i = 0; i < 60; i++) {
      container.scrollTop = 0;
      await sleep(settleDelayMs);
      const first = mountedMessages()[0];
      const m = `${container.scrollHeight}|${first ? first.key : ''}`;
      if (m === marker) {
        if (++stable >= 3) break;
      } else {
        stable = 0;
        marker = m;
      }
    }

    // 2) sweep down in sub-viewport steps so consecutive windows overlap.
    for (let i = 0; i < maxIterations; i++) {
      mergeHarvest(collected, mountedMessages());
      if (onProgress) onProgress(collected.length);

      if (container.scrollTop + container.clientHeight >= container.scrollHeight - 4) break;
      const before = container.scrollTop;
      container.scrollTop = before + Math.max(200, container.clientHeight * 0.6);
      await sleep(settleDelayMs);
      if (container.scrollTop <= before) break; // can't scroll further
    }

    // 3) final harvest at the very bottom (also restores the usual view).
    container.scrollTop = container.scrollHeight;
    await sleep(settleDelayMs);
    mergeHarvest(collected, mountedMessages());

    return collected;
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
    collectMessages,
    deriveTitle
  };
})();
