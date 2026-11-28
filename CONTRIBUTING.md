# Contributing to Melune

Thanks for helping. A few rules keep the project what it is.

## Ground rules
- **No AI features**: no assistants, recommenders, generated content or AI-service integrations. Discovery uses curated lists and simple, explainable rules. Pull requests that add them will be closed.
- **No fake data in production paths.** Demo-catalogue content is labelled as demo. Never fabricate playback, statistics, rights or provider results.
- **Local playback must never depend on a provider or a server.** Accounts stay optional.
- **Respect rights and provider terms.** Provider adapters use official, licensed APIs only: no scraping, no DRM circumvention, no ripping. Rights are stored with a recording and checked before playback; unknown rights mean "not playable".
- **Be honest in the UI and docs** about what is unfinished. Do not ship a button that pretends to work.
- Keep the Part 1 visual identity (midnight navy, restrained cyan, lime playback accents, glass used selectively, reduced-motion support) and accessibility (labels, focus, keyboard, contrast).

## Setup
Node 22.5+ (for `node:sqlite`). There are no npm dependencies to install.
```
node build.mjs                 # bundles the source modules into dist/
npm test                       # unit and server tests
npm run test:browser           # needs Playwright + Chromium; see tests/browser/README.md
npm start                      # the server (MELUNE_STATIC_DIR=dist to also serve the app)
```
Code map: `docs/ARCHITECTURE.md`. Add a test with every behaviour change; bug fixes need a test that failed before.

## Pull requests
Small, focused changes. Describe what changed and how you checked it (which tests, what you clicked). Update docs and CHANGELOG.md. By contributing you agree that your contribution is licensed under the project's licence (see docs/LICENSING.md).

## Reporting security problems
Do not open a public issue. See SECURITY.md.
