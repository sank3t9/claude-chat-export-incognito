// fetches the conversation title via claude's api.
// skipped for incognito chats (url == /new) since there's no id.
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

  window.__CCE.api = {
    isIncognito: () => getConversationId() === null,
    fetchConversation
  };
})();
