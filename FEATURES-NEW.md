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
each entry carries its `source` URL and `checked` date. Extended with
standard-tier per-1M-token prices (checked 2026-12-05) for the Anthropic
models appearing as `id`/`replacement` in `providers/anthropic.json`
(claude-opus-5-5, claude-sonnet-5-5, claude-opus-4-8,
claude-haiku-4-5-20251001, claude-opus-4-5/-20251101,
claude-sonnet-4-5/-20250929, claude-opus-4-1-20250805,
claude-sonnet-4-20250514, claude-opus-4-20250514) from
https://platform.claude.com/docs/en/about-claude/pricing, and for 21
Gemini models from https://ai.google.dev/gemini-api/docs/pricing.
`gemini-2.5-flash-image` was skipped (page shows per-image pricing only);
retired Claude 3.x IDs no longer appear on the pricing page and were
skipped.

Shown in: `specfaro scan`/`check` output and `--json`, the MCP `check_model`
and scan results (`cost` field), and a new optional "Cost change" column in
scan.mjs's markdown step summary — the column only appears when at least one
hit has a known price, so existing output is unchanged otherwise.

## 4. Coverage added

Model-ID coverage before -> after (entries in generated `providers.js`):

| Provider | Before | After |
| --- | --- | --- |
| OpenAI | 0 | 50 |
| Google | 64 | 66 |
| Anthropic | 11 | 11 |
| Mistral | 42 | 42 |
| xAI | 11 | 11 |
| Cohere | 5 | 5 |
| Platforms (Bedrock, Azure, Vertex, OpenRouter, Together, Groq, DeepSeek, Perplexity, Fireworks) | 550* | 530* |
| **Total** | **683** | **715** |

\* Platform entries dedupe against direct provider IDs; new direct OpenAI
IDs (gpt-5, o3, ...) shadowed same-named OpenRouter/Azure entries.

New `providers/openai.json`: 50 upcoming shutdown IDs (alias + dated
snapshots) from OpenAI's own deprecations page — gpt-5 family, o3, o3-pro,
tts-1(-hd), gpt-4o/gpt-4.1 dated snapshots, realtime/audio/transcribe
models, gpt-image-2, whisper-1, gpt-5.3-codex, gpt-5.4-nano, gpt-5.1,
gpt-realtime-2, gpt-live-1. `providers/google.json` gained the two
managed-agent deprecations (deep-research-pro-preview-12-2025,
antigravity-preview-05-2026). Already-shutdown IDs were still excluded.

Sources fetched 2026-12-05:
- https://developers.openai.com/api/docs/deprecations
- https://ai.google.dev/gemini-api/docs/deprecations
- https://cloud.google.com/vertex-ai/generative-ai/docs/learn/model-versions
- https://docs.cloud.google.com/gemini-enterprise-agent-platform/models/deprecations/partner-models
- https://platform.claude.com/docs/en/about-claude/model-deprecations
- https://learn.microsoft.com/en-us/azure/foundry/openai/concepts/model-retirement-schedule
- https://docs.mistral.ai/models
- https://docs.cohere.com/docs/deprecations
- https://console.groq.com/docs/deprecations
- https://docs.together.ai/docs/deprecations
- https://docs.fireworks.ai/updates/changelog
- https://docs.perplexity.ai/docs/resources/changelog
- https://api-docs.deepseek.com/updates
- https://openrouter.ai/api/v1/models
- AWS Bedrock lifecycle pages returned 403 to fetching; existing 57
  Bedrock entries kept unchanged.

Still deliberately skipped: already-retired IDs (e.g. the "recently
shutdown" table on the OpenAI page) — adding dead IDs flips eval verdicts
in `eval-after/` corpora.

## Tests

- `test_mcp.mjs`, `test_cli.mjs` — new, both pass.
- `test_fix`, `test_npm`, `test_qa`, `test_repair`, `test_rules`,
  `test_search`, `test_more`, `test_eval` — pass.
- `test_heal.mjs` — fails, but identically on the clean tree before these
  changes (`heal.sh: line 70: WF[*]: unbound variable`, a bash
  incompatibility unrelated to this branch).
