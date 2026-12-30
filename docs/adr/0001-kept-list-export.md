# 0001 — The Kept list leaves the browser as plain text

## Context

Kept names are stored only in the visitor's `localStorage`, with no account and no server.
Before this, a person could copy one name at a time, and a list with its meanings could not
be sent to a friend or a client.

## Decision

The Kept view offers **Copy list** and **Download list**. Both call the same function,
`formatKeptList` in `src/lib/keptList.ts`, which writes one plain-text document: a dated
header, then each name with its pronunciation, meaning, roots (with their language and
gloss), how it was formed, and close spellings, then a short attribution line. Download
saves it as `archis-kept-names-YYYY-MM-DD.txt`; nothing leaves the device.

The stored data (`archis.favorites.v1`) and the per-name copy action are unchanged.

## Why

- Plain text pastes cleanly into messages, email and documents and opens on any machine
  without an app, which is what sharing with a friend or client needs.
- One formatter behind both actions means the copied and downloaded lists cannot drift.
- No server and no new dependency: the browser already holds the names.

Markdown was considered and left out until a real need shows up; plain text is the format
every reader can open.
