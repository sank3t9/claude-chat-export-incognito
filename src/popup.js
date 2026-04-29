const browserApi = typeof browser !== 'undefined' ? browser : chrome;

const btn = document.getElementById('export-btn');
const statusEl = document.getElementById('status');
const hintEl = document.getElementById('hint');

function setStatus(text, kind = '') {
  statusEl.textContent = text;
  statusEl.className = kind;
}

async function getActiveTab() {
  const [tab] = await browserApi.tabs.query({ active: true, currentWindow: true });
  return tab;
}

function isClaudeUrl(url) {
  return typeof url === 'string' && /^https:\/\/claude\.ai(\/|$)/.test(url);
}

async function init() {
  const tab = await getActiveTab();
  if (!isClaudeUrl(tab?.url)) {
    btn.disabled = true;
    hintEl.textContent = 'This page is not claude.ai. Open a Claude chat to export it.';
  }
}

browserApi.runtime.onMessage.addListener((msg) => {
  if (msg?.type === 'progress' && msg.message) {
    setStatus(msg.message);
  }
});

btn.addEventListener('click', async () => {
  btn.disabled = true;
  setStatus('Starting...');

  try {
    const tab = await getActiveTab();
    if (!isClaudeUrl(tab?.url)) {
      throw new Error('Not on a claude.ai tab.');
    }

    const result = await browserApi.tabs.sendMessage(tab.id, { type: 'export' });

    if (!result || !result.ok) {
      throw new Error(result?.error || 'Export failed.');
    }

    setStatus(
      `Done.\n${result.humans} human · ${result.assistants} Claude\nSaved: ${result.filename}`,
      'success'
    );
  } catch (err) {
    setStatus(`Error: ${err.message || err}`, 'error');
  } finally {
    btn.disabled = false;
  }
});

init();
