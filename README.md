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

## Self-healing pull requests

Set `fix` and the Action opens one **draft** pull request with the fixes:

- `fix: safe` swaps retired model IDs for the replacement the vendor names
  (the same rewrite as `fix.mjs`). No AI, no key.
- `fix: ai` does that, then sends every other `breaks` or end-of-life finding
  (removed APIs, runtimes, base images, packages, Actions) to an AI model, which
  returns small find/replace edits. Without `model-key` it falls back to `safe`
  and says so in the step summary.

An AI edit is kept only if the finding is gone on a rescan, no new deadline
appeared, the change spans 40 lines or fewer, and the file still parses
(`node --check`, `py_compile`, JSON; YAML and TypeScript are only rescanned).
A failed check goes back to the model once with the reason; if it fails again
the file is restored and the finding is listed under "Needs a human". Code from
your repository is never run.

```yaml
name: deadline-self-heal
on:
  schedule:
    - cron: "0 7 * * 1"
  workflow_dispatch:
permissions:
  contents: write
  pull-requests: write
jobs:
  self-heal:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: koopatroopa787/deadline-check@v1
        with:
          fix: ai
          model-key: ${{ secrets.DEEPSEEK_API_KEY }}
```

How it runs: the scan goes first and records its result, then the fix step,
then `fail-on` is enforced, so a failing scan still gets its pull request (the
job stays red until the fix is merged; add `fail-on: none` for a quiet job). It
only runs on the default branch. Commits go to the one branch
`specfaro/self-heal`, authored by
`specfaro-self-heal[bot] <specfaro-self-heal[bot]@users.noreply.github.com>`;
if a pull request from it is already open, the branch is force-updated and that
pull request's description is replaced instead of opening another. The
description is also written to the step summary. Model, push and pull request
errors are reported in the summary and never fail the job. GitHub does not let
the workflow token edit `.github/workflows/`, so fixes there (e.g. a retired
`actions/upload-artifact@v3`) are shown as a diff in the pull request to apply
by hand. In an organisation, also enable Settings > Actions > General > "Allow
GitHub Actions to create and approve pull requests".

Other OpenAI-compatible providers: set `model` and `model-url`, e.g.
`model: gpt-6.2-sol` and `model-url: https://api.openai.com/v1/chat/completions`
with that provider's key in `model-key`. `max-repairs` (default 12) caps the
findings sent per run.

Cost: one to two calls per finding. The demo run
([deadline-demo#2](https://github.com/koopatroopa787/deadline-demo/pull/2))
used 3 calls and about 5.9k tokens.

The pull request is a draft because AI edits can be wrong: review it and run
your tests before merging. With `fix: ai`, the content of each file with a
finding is sent to the model provider you chose. The key is passed only through
the environment, masked in logs, and never written to the pull request, summary
or commit.

## Scan a repo in your browser

No CI? Paste or drop files on the [scan page](index.html) — same rules, runs
fully client-side.
