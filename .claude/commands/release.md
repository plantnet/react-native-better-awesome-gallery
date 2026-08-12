---
description: Release a new version to npm (git tag + GitHub release + npm publish) via release-it
---

Run this repository's release workflow end to end by invoking the `npm-release`
skill and following it exactly: pre-release checklist (clean main, CI green,
lint/typecheck/tests, pack sanity, npm + gh auth), then `yarn release --dry-run`,
present the result to the user, and only run the real `yarn release` after the
user explicitly confirms.

If arguments are given, treat them as the bump type: $ARGUMENTS (one of
`patch`, `minor`, `major`) — pass it to release-it as `yarn release <bump>`.
