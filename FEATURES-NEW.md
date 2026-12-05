# New features (feat/mcp-cli-alerts-cost)

## 1. MCP server — `mcp/server.mjs`

A zero-dependency MCP server over stdio (JSON-RPC 2.0, newline-delimited,
protocol version `2025-06-18`). Handles `initialize`,
`notifications/initialized`, `tools/list`, `tools/call`, `ping`.

Tools:
- `check_model {id, provider?}` — shutdown date, days left, effect, replacement,
  cost change and source URL for a model ID (same `RULES` data as rules.js).
- `scan_text {path, text}` — findings from `scanText`, each with a
  `describe()` message.
- `scan_dir {dir}` — findings for a local directory via `collectHits`.
- `list_deadlines {days?, provider?}` — upcoming deadlines sorted by date
  (default 90 days), from the same `rows.js` data as deadlines.html.

Client config snippets for Claude Code, Cursor and VS Code are in
`mcp/README.md`. Verified by `test_mcp.mjs` (spawns the server, checks
initialize/tools/list and that `check_model gpt-5-mini` returns
`gpt-6.1-terra`).

## 2. CLI + free alerts — `bin/specfaro.mjs`

```
specfaro scan [dir] [--json] [--fail-on breaks|retiring|never]
specfaro check <model-id>
specfaro deadlines [--days N]
specfaro notify --webhook URL [--days N] [--dir D]
```

`"bin": {"specfaro": "bin/specfaro.mjs"}` was added to package.json, so
`npx github:koopatroopa787/deadline-check scan .` works. `--fail-on`:
`breaks` (default) exits 1 on models already shut down or shutting down by
2026-12-11; `retiring` exits 1 on any counted finding; `never` always exits 0.

`notify` POSTs a short summary (upcoming deadlines, or findings in `--dir`)
to a webhook: `hooks.slack.com` gets `{text}`, `discord.com/api/webhooks`
gets `{content}`, anything else a generic JSON body. Uses global `fetch`;
free. Not verified against a live webhook (no URL to test with) — verified
only for payload construction.

`gen-feeds.mjs` writes `feeds/deadlines.json`, `feeds/deadlines.rss`
(RSS 2.0, one item per deadline, link = source URL) and
`feeds/deadlines.ics` (one all-day VEVENT per deadline). Generated files are
committed — subscribe in any RSS reader or calendar for free alerts.

## 3. Cost change per finding — `cost.mjs`, `prices.json`

`costChange(id, replacement)` returns
`{from:{in,out}, to:{in,out}, pctIn, pctOut, source}` (USD per 1M tokens,
standard tier) or `null` when either price is unknown. Prices in
`prices.json` were read off
https://developers.openai.com/api/docs/pricing on 2026-12-05 for gpt-5,
gpt-5-mini, gpt-5-nano, o3, gpt-6.2-sol, gpt-6.1-terra and gpt-6-luna —
each entry carries its `source` URL and `checked` date. Anthropic prices
were not fetched (time box), so Anthropic findings report no cost change.

Shown in: `specfaro scan`/`check` output and `--json`, the MCP `check_model`
and scan results (`cost` field), and a new optional "Cost change" column in
scan.mjs's markdown step summary — the column only appears when at least one
hit has a known price, so existing output is unchanged otherwise.

## 4. More model IDs — deliberately skipped

Checked https://developers.openai.com/api/docs/deprecations: every ID in the
"upcoming deprecations" table is already in `rules.js` TABLE. The page's
"recently shutdown" table lists ~40 retired IDs we don't track (gpt-4,
gpt-3.5-turbo, o1, o4-mini, gpt-image-1, ...). Importing them would mark
long-dead IDs like `"gpt-4"` as `breaks`, which contradicts the expected
verdicts baked into `eval-after/` corpora and would break `test_eval.mjs`.
That needs a decision on how to score already-retired IDs against the eval
fixtures — left for a follow-up rather than rushed in. 0 IDs added.

## Tests

- `test_mcp.mjs`, `test_cli.mjs` — new, both pass.
- `test_fix`, `test_npm`, `test_qa`, `test_repair`, `test_rules`,
  `test_search`, `test_more`, `test_eval` — pass.
- `test_heal.mjs` — fails, but identically on the clean tree before these
  changes (`heal.sh: line 70: WF[*]: unbound variable`, a bash
  incompatibility unrelated to this branch).
