// dom selectors. update these if claude changes their ui.
// comma-separated lists are fine — they act as fallbacks (querySelector
// returns the first match in document order). note the extractor also has
// selector-free fallbacks (scroll-container auto-detection, direct message
// queries when the turn wrapper is missing), and named chats export via the
// api without touching these at all — so a ui change mostly affects
// incognito exports.
window.__CCE = window.__CCE || {};
window.__CCE.SEL = Object.freeze({
  turn: '[data-test-render-count]',

  humanContent: '[data-testid="user-message"]',
  assistantStreaming: '[data-is-streaming]',
  // .font-claude-message is the pre-2025 class name, kept as a fallback
  assistantContent: '.font-claude-response, .font-claude-message',

  chatTitle:
    '[data-testid="chat-title-button"] .truncate, button[data-testid="chat-title-button"] div.truncate',
  srOnlyHeading: 'h2.sr-only',

  codeBlock: 'pre.code-block__code',

  scrollContainer: '[data-autoscroll-container]'
});
