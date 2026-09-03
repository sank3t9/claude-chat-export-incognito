# Privacy

Claude Chat Exporter converts Claude.ai conversations to Markdown and downloads
them locally.

The extension does not operate a developer-controlled backend, collect
analytics, use telemetry, or store conversation data in extension storage.

## Data the extension reads

The extension accesses conversation content only when you click the "Export"
button on an active `claude.ai` tab.

For named chats, it makes an authenticated same-origin request to Claude's own
conversation endpoint using your existing Claude session. This request retrieves
the conversation title and message content already stored by Claude.

For Claude incognito/unsaved chats, or when the named-chat request is
unavailable, the extension reads the conversation displayed in the page DOM.

## Data handling

Conversation content is processed locally in your browser to generate the
Markdown export.

The extension does not send conversation content to the extension developer or
to developer-controlled or third-party analytics services. Named-chat
extraction communicates only with Claude's own `claude.ai` service.

The generated Markdown file is created as a `Blob` in your browser and saved
using Firefox's downloads API.

## Permissions

| Permission | Why |
|---|---|
| `activeTab` | Access the active Claude tab only after you click the extension button. |
| `downloads` | Save the generated Markdown file locally. |
| `https://claude.ai/*` | Read displayed conversations and access Claude's same-origin conversation endpoint. |

## Source

<https://github.com/sank3t9/claude-chat-export-incognito>