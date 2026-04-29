// receives markdown from the content script and saves it via downloads api.
// using `browser.*` (promise-based) instead of `chrome.*` (callback) because
// firefox's chrome shim sometimes doesn't fire callbacks.
const browserApi = typeof browser !== 'undefined' ? browser : chrome;

function downloadMarkdown({ filename, content }) {
  const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);

  return browserApi.downloads
    .download({
      url,
      filename,
      saveAs: false,
      conflictAction: 'uniquify'
    })
    .then((downloadId) => {
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
      return { ok: true, downloadId };
    })
    .catch((err) => {
      URL.revokeObjectURL(url);
      return { ok: false, error: err?.message || String(err) };
    });
}

browserApi.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg?.type !== 'download') return false;
  downloadMarkdown(msg).then(sendResponse);
  return true;
});
