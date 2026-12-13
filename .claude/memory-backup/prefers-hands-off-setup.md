---
name: prefers-hands-off-setup
description: User wants Claude to do setup/deploy steps itself; only hand over steps that truly need their login or card
metadata:
  node_type: memory
  type: feedback
  originSessionId: 9b333411-824d-4750-ae52-9565a648d008
  modified: 2026-10-17T16:50:11.041Z
---

The user is not a developer and asks Claude to "do everything yourself". Minimize their steps: run commands, open the needed terminal/pane for them, and only ask for what needs their Google login, payment card, or a decision.

**Why:** Long step-by-step lists for them to follow caused confusion (e.g. they didn't find the terminal tab for `firebase login`).

**How to apply:** Do it via CLI/browser where allowed; when they must act, give one short action at a time and open the relevant pane/tab. Note: in this Claude desktop app the terminal tab sees a different %APPDATA% than Claude's own shell (global npm tools like firebase.cmd aren't found there) — use `npx.cmd -y firebase-tools ...` in terminal tabs. Related: [[reply-in-ukrainian]].
