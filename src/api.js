// fetches the conversation (title + full transcript) via claude's api.
// skipped for incognito chats (url == /new) since there's no id —
// incognito chats aren't saved server-side, which is why the dom
// extractor exists at all.
(function () {
  window.__CCE = window.__CCE || {};

  function getConversationId() {
    const m = location.pathname.match(/\/chat\/([0-9a-f-]{8,})/i);
    return m ? m[1] : null;
  }

  function getOrgId() {
    const m = document.cookie.match(/lastActiveOrg=([^;]+)/);
    return m ? decodeURIComponent(m[1]) : null;
  }

  async function fetchConversation() {
    const conversationId = getConversationId();
    if (!conversationId) return null;

    const orgId = getOrgId();
    if (!orgId) return null;

    const url = `/api/organizations/${orgId}/chat_conversations/${conversationId}?tree=true&rendering_mode=messages&render_all_tools=true`;

    try {
      const res = await fetch(url, {
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' }
      });
      if (!res.ok) return null;
      return await res.json();
    } catch {
      return null;
    }
  }

  // turns the api payload into [{role, md}]. api text is the raw markdown
  // source, so no turndown and — crucially — no dom selectors are involved.
  // this is the primary path for named chats; a ui redesign can't break it.
  // returns null if the payload doesn't look like a transcript (caller then
  // falls back to the dom extractor).
  function extractApiMessages(data) {
    const raw = Array.isArray(data?.chat_messages) ? data.chat_messages : null;
    if (!raw) return null;

    const out = [];
    for (const msg of raw) {
      const role =
        msg?.sender === 'human' ? 'user' : msg?.sender === 'assistant' ? 'assistant' : null;
      if (!role) continue;

      let text = '';
      if (Array.isArray(msg.content)) {
        // text blocks only — thinking/tool blocks are dropped, matching what
        // the dom extractor exports.
        text = msg.content
          .filter((b) => b && b.type === 'text' && typeof b.text === 'string')
          .map((b) => b.text)
          .join('\n\n');
      }
      if (!text && typeof msg.text === 'string') text = msg.text; // older payload shape

      out.push({ role, md: text.trim() });
    }
    return out.length > 0 ? out : null;
  }

  window.__CCE.api = {
    isIncognito: () => getConversationId() === null,
    fetchConversation,
    extractApiMessages
  };
})();
