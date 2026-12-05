# Private-repo support — end-to-end test

`e2e.mjs` drives headless Chrome (`headless=new`, `--remote-debugging-port=9441`, throwaway
profile `eval-private/.chrome-profile`, deleted after the run) over raw CDP. There is no web
server: `Fetch.enable({patterns:[{urlPattern:"*"}]})` intercepts every request at the Request
stage and answers with `Fetch.fulfillRequest` / `Fetch.continueRequest` / `Fetch.failRequest`:

- `https://specfaro.test/deadline/*` → files served from the worktree (`index.html` for
  `/deadline/` and `/deadline/?...`, query stripped on module imports).
- `api.github.com` / `raw.githubusercontent.com` → fixtures for `acme/private-app`,
  `acme/public-app`, `acme/big-app` (800-file tree). Blob endpoints return raw text when the
  request `Accept` contains `vnd.github.raw`, the base64 JSON envelope otherwise. OPTIONS
  preflights → 204 + `Access-Control-Allow-Headers: Authorization, Accept`. All fixture
  responses carry `Access-Control-Allow-Origin: https://specfaro.test` and
  `Access-Control-Expose-Headers: x-ratelimit-remaining, x-ratelimit-reset`.
- Everything else (fonts, favicon, …) → failed; no real network except the live smoke test.

For the tracking assertion only, the served copy of `index.html` has
`trackUrl: ""` replaced by `trackUrl: "https://track.test/exec"` so the scan POST is
intercepted and its body recorded. The shipped file is unchanged.

## Commands

```
node test_rules.mjs   # rules ok / providers ok / checks ok / platforms + removed APIs ok
node test_fix.mjs     # fix ok
node test_npm.mjs     # npm checks ok
node eval-private/e2e.mjs            # full suite
node eval-private/e2e.mjs --live-only  # live smoke only
```

## Results

| Check | Result | Evidence |
|---|---|---|
| a: anonymous 404 shows private guidance | PASS | `#private` visible, `#wf` contains `actions/checkout@v7` + `koopatroopa787/deadline-check@v1`, token option present, status "It's misspelled, or it's private."; Copy button → clipboard === `<pre>` text (297 chars). Screenshot `a-private-guidance.png` |
| b: token scan via blob API | PASS | 3 `api.github.com` GETs (tree + 2 blobs) all carried `Authorization: Bearer <fake>`; 0 `raw.githubusercontent.com` requests; hits rendered for `@angular/core` (Angular 20 EOL) and `gpt-5`; no `scan2:*` key in localStorage. Screenshot `b-token-scan.png` |
| c: token + tree 401 | PASS | `gh_token` removed from localStorage; status "That token was rejected. It has been removed; try again." |
| d: token + tree 404 | PASS | status "Your token can't see acme/private-app. … Repository access … Contents is Read-only …"; no "misspelled"; `#token` opened and the steps name the scanned repo (`patrepo` = "acme/private-app") |
| e: Forget token | PASS | button visible once a token is stored; click → `gh_token` removed, button hidden, status "Token forgotten." |
| f: private scan leaks nothing | PASS | 0 non-github.com links containing `private-app`; 1 track.test POST, body has `"extra":"private"`, no repo name; across all scenarios every authed request went to `api.github.com` only (fake token never sent elsewhere) |
| g: public repo anonymous | PASS | exactly 1 `api.github.com` request (tree); file contents read from `raw.githubusercontent.com`; hits rendered |
| h: 390px layout | PASS | `#private` open with the workflow snippet; `document.documentElement.scrollWidth` = 390 |
| live: public repo smoke | PASS | real GitHub, no token, `AshutoshViramgama/panda-ui-docs`: 1 api request, 51 raw file reads, 51 files scanned, all-clear banner rendered |

## Request log summary

- Mocked token scan: `api.github.com` GETs = 1 tree + 1 blob per file + 1 OPTIONS preflight
  per request (the `Authorization` header is not CORS-safelisted, so Chrome preflights each
  blob URL — real GitHub behaves the same). Zero requests to `raw.githubusercontent.com`.
- Anonymous scan: 1 tree call, then plain `raw.githubusercontent.com` GETs (no preflight).
- Recorded requests store only method/host/url and whether `Authorization` was present and
  equal to the fake token; no token value is ever printed.

## Timing (mocked, 800-file fixture tree)

Per-blob delay L = 283 ms — the live `api.github.com` tree-call latency measured in this
run (65–290 ms observed across runs). Blob request counts below include the OPTIONS
preflight per blob (2 requests per file):

| MAX_FILES | blob requests | wall time |
|---|---|---|
| 400 | 800 | ~10.3 s |
| 800 | 1600 | ~20.0 s |

Scanning is ~linear in file count at fixed latency (pool of 12 concurrent readers).
**Decision: MAX_FILES stays 400** — at the real measured latency 800 files takes ~20 s
(>15 s), and every blob read costs a CORS preflight on top of the GET.

## Notes / deviations

- The first run's live smoke hit GitHub's real anonymous rate limit (shared network,
  60 req/hr, reset ~15:10); it was rerun after reset and passed.
- `e2e.mjs --live-only` exists to rerun just the live smoke without touching local state.
- The Chrome profile directory `eval-private/.chrome-profile` is deleted by the script's
  `finally` block (verified absent after the run).
