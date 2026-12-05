# deadline-check

Fails your CI when the code still calls OpenAI models that are being shut down
(next cliff: `gpt-5`, `gpt-5-mini`, `gpt-5-nano`, `gpt-5-pro`, `o3`, `o3-pro` on
**2026-12-11**). Warns on later shutdowns and on aliases like `gpt-4o` that may
point at a retiring snapshot. Data verified against the
[OpenAI deprecations docs](https://developers.openai.com/api/docs/deprecations).

## Usage

```yaml
- uses: actions/checkout@v7
- uses: koopatroopa787/deadline-check@v1
```

Inputs: `fail-on` — `breaks` (default) fails the build on 2026-12-11 shutdowns;
`none` only leaves annotations and a step summary.

## Auto-fix

`node fix.mjs <dir>` rewrites retired model IDs in place (skipping the ones that
need a manual Responses API migration) and prints a ready-to-paste PR body.

## Scan a repo in your browser

No CI? Paste or drop files on the [scan page](index.html) — same rules, runs
fully client-side.
