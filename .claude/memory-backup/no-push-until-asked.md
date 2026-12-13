---
name: no-push-until-asked
description: Do not commit/push to GitHub after each change — batch work and publish only when the user says so
metadata:
  node_type: memory
  type: feedback
  originSessionId: 9b333411-824d-4750-ae52-9565a648d008
  modified: 2026-10-17T20:20:15.467Z
---

Do not `git push` (and don't commit) after each change. Keep changes local and let the user test on localhost; publish only when they explicitly say «публікуй / закинь на гіт».

**Why:** Every push to `main` auto-deploys to the live shop (succulents-shop-ua.web.app via GitHub Actions, set up 2026-10-17). The user wants to do a batch of edits/refactoring first and decide when it goes live.

**How to apply:** After finishing a change, verify on localhost and report; mention that it's not published yet. When they ask to publish, commit with a clear message and push. Related: [[prefers-hands-off-setup]], [[reply-in-ukrainian]].
