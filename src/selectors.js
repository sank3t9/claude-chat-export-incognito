// dom selectors. update these if claude changes their ui.
window.__CCE = window.__CCE || {};
window.__CCE.SEL = Object.freeze({
  turn: '[data-test-render-count]',

  humanContent: '[data-testid="user-message"]',
  assistantStreaming: '[data-is-streaming]',
  assistantContent: '.font-claude-response',

  chatTitle:
    '[data-testid="chat-title-button"] .truncate, button[data-testid="chat-title-button"] div.truncate',
  srOnlyHeading: 'h2.sr-only',

  codeBlock: 'pre.code-block__code',

  scrollContainer: '[data-autoscroll-container]'
});
