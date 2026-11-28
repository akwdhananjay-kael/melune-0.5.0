# Browser tests

End-to-end checks that drive the built app in Chromium (Playwright). They are separate from `npm test` because they need a browser.

```
node build.mjs                       # they test dist/
npm i -g playwright && npx playwright install chromium
node tests/browser/run-all.mjs       # everything, one suite at a time
node tests/browser/c2.test.mjs       # or one suite
```
Needs `python3` (serves `dist/`) and ports 8765–8772, 8790 free.

| Suite | Covers |
|---|---|
| a1, a2 | import, tags, playback, queue, EQ, persistence, delete-all |
| b1 | catalogue ids, rights, provider search/playback (against `mockprov.mjs`, a stand-in provider) |
| c2 | accounts and sync against the real server in `server/`: sign-up, first sync, conflicts, offline, merge dialog, 401, delete |
| c3 | statistics computed from real listening events |
| pwa | installable web app: manifest, offline shell, API never cached, server-address prefill |
| a11y | every route at 390 px and 1280 px: names, labels, target sizes, overflow |
| p3 | mascots and credits, appearance options, region and quality wiring, shelf persistence, queue save, offline notice |
| p4 | official icon assets, credit names, pure black default, glass on/off (computed styles and real pixels), settings, persistence, fallbacks |
| crawl | clicks every control at 390 px and 1280 px and fails on any error |
| tags.test.mjs | tag reader on fixture files: `node tests/browser/tags.test.mjs tests/browser/audio` |

`a1` reports one failure in sandboxes without internet: it blocks the Google Fonts request. That is the network, not the app.
Fixture audio in `audio/` and `audio2/` is generated sine tones created for these tests.
