(function () {
  const browserApi = typeof browser !== 'undefined' ? browser : chrome;
  const { extractor, markdown, api } = window.__CCE;

  async function runExport(reportProgress) {
    reportProgress({ message: 'Loading all messages...' });
    await extractor.scrollToLoadAll();

    reportProgress({ message: 'Reading conversation...' });
    const messages = extractor.extractMessages();

    if (messages.length === 0) {
      throw new Error('No messages found. If the Claude UI changed, update src/selectors.js.');
    }

    let apiData = null;
    if (!api.isIncognito()) {
      reportProgress({ message: 'Fetching title...' });
      apiData = await api.fetchConversation();
    }

    const title = extractor.deriveTitle(apiData);

    reportProgress({ message: 'Building markdown...' });
    const md = markdown.buildMarkdown({ messages, title });
    const filename = `${markdown.sanitizeFilename(title)}.md`;

    reportProgress({ message: 'Saving file...' });
    const dl = await browserApi.runtime.sendMessage({
      type: 'download',
      filename,
      content: md
    });

    if (!dl || dl.ok !== true) {
      throw new Error(`Download failed: ${dl?.error || 'unknown error'}`);
    }

    return {
      messages: messages.length,
      humans: messages.filter((m) => m.role === 'user').length,
      assistants: messages.filter((m) => m.role === 'assistant').length,
      filename,
      downloadId: dl.downloadId
    };
  }

  browserApi.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (msg?.type !== 'export') return false;

    runExport((p) => {
      try {
        browserApi.runtime.sendMessage({ type: 'progress', ...p });
      } catch {
        // popup probably closed
      }
    })
      .then((result) => sendResponse({ ok: true, ...result }))
      .catch((err) => {
        console.error('export failed:', err);
        sendResponse({ ok: false, error: err?.message || String(err) });
      });

    return true; // async sendResponse
  });
})();
