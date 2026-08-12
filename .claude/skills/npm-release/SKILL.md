---
name: npm-release
description: Publish a new version of react-native-better-awesome-gallery to npm using release-it. Use this whenever the user says "release", "publish", "deploy to npm", "cut a version", "bump the version", "ship vX.Y.Z", or asks how releases work in this repo. Also consult it before ever touching the "version" field in package.json — versioning here goes through release-it, not manual edits.
---

# npm release (release-it)

Releases are driven by `release-it` (config in the `release-it` key of
`package.json`): it derives the bump from conventional commits (angular preset),
updates the changelog, tags `v${version}`, pushes, publishes to npm, and creates
a GitHub release. Never edit `"version"` in package.json by hand and never run
`npm publish` directly — that bypasses the tag + changelog + GitHub release.

## Pre-release checklist

Run through all of these before proposing the release:

1. On `main`, clean working tree, synced with origin (`git status`, `git pull`).
2. CI green on the latest `main` commit: `gh run list --branch main --limit 1`.
3. Local gates: `yarn lint && yarn typescript && yarn test`.
4. E2E when the release contains gesture/animation/source changes: use the
   `e2e-gate` skill.
5. Package sanity: `npm pack --dry-run` — verify `lib/` + `src/` are included
   and no `__tests__` leak in.
6. Auth: `npm whoami` (npm) and `gh auth status` (GitHub release creation).
   Missing auth → stop and ask the user to log in; never handle their tokens.

## Dry run first

```bash
yarn release --dry-run
```

Show the user the version it would pick and the changelog it would generate.
If the conventional-commit-derived bump looks wrong, an explicit bump can be
forced: `yarn release patch|minor|major`.

## Publish — needs explicit user confirmation

Publishing to npm is public and effectively irreversible (unpublish is heavily
restricted). Never run the real release on your own initiative: present the
dry-run result and wait for the user to explicitly confirm, then:

```bash
yarn release
```

release-it is interactive (confirm bump, npm 2FA OTP if enabled) — expect
prompts; the user may need to type the OTP themselves.

## Post-release verification

- `npm view react-native-better-awesome-gallery version` shows the new version.
- The `vX.Y.Z` tag exists and a GitHub release was created
  (`gh release view vX.Y.Z`).
- If any step failed midway (e.g. published to npm but GitHub release missing),
  finish the missing steps manually rather than re-running the whole release.
