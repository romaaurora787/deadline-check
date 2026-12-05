# Specfaro scanner accuracy after the precision fixes

Measured on Sat 5 Dec 2026 with `scanText(path, text)` from this branch (`fix/precision`), on the same 270 sampled lines, the same cached files and the same blind labels as `specfaro-scan/eval/ACCURACY.md` (no relabelling; 4 "unsure" lines excluded). Before = the original results file (commit `bc4e42e`). 95% Wilson intervals in brackets.

## Regressions (live lines that were flagged before and are not now)

**None.** Every line that was a true positive before is still flagged with a counted tier (breaks/upcoming/eol/alias/reroute).
No live line is down-tiered to "listed".

## Headline

| | Precision | Recall | TP / FP / FN |
|---|---|---|---|
| Before | 64.5% [57.7, 70.8] | 96.3% [91.7, 98.4] | 131 / 72 / 5 |
| After (a): counted tiers only (breaks/upcoming/eol/alias/reroute: what fails CI and fills the banner) | **93.2% [87.9, 96.2]** | **100.0% [97.3, 100.0]** | 136 / 10 / 0 |
| After (b): including "listed" (shown under "Also listed", never counted) | 76.4% [69.7, 82.0] | 100.0% [97.3, 100.0] | 136 / 42 / 0 |

Newly found live lines: ramonqu7/vertex-ai-proxy/src/types.ts:96 (`claude-sonnet-4-5`); AbhishekKantharia/datasciencetutor/app.py:20 (`gemini-1.5-pro`); jocall3/mostBadassRepo/gemini.ts:27 (`gemini-1.5-pro`); mju-likelion/lionqueen/serverless.yml:11 (`nodejs16.x`); cptunderpantsmoons/Axiom-Suite/stripe_server.py:108 (`current_period_end`). New false positives (not flagged before): taracodlabs/aiden/api/server.ts:2026 (`gemini-1.5-pro`).

## Per stratum

Cells are TP/FP/FN, precision, recall.

| Group | n | Before | P before | R before | After (a) | P (a) | R (a) | After (b) | P (b) | R (b) |
|---|---|---|---|---|---|---|---|---|---|---|
| **All** | 270 | 131/72/5 | 64.5% [57.7, 70.8] | 96.3% [91.7, 98.4] | 136/10/0 | 93.2% [87.9, 96.2] | 100.0% [97.3, 100.0] | 136/42/0 | 76.4% [69.7, 82.0] | 100.0% [97.3, 100.0] |
| AI models (S1-S4, S9) | 150 | 35/66/3 | 34.7% [26.1, 44.3] | 92.1% [79.2, 97.3] | 38/10/0 | 79.2% [65.7, 88.3] | 100.0% [90.8, 100.0] | 38/42/0 | 47.5% [36.9, 58.3] | 100.0% [90.8, 100.0] |
| Non-model (S5-S8) | 120 | 96/6/2 | 94.1% [87.8, 97.3] | 98.0% [92.9, 99.4] | 98/0/0 | 100.0% [96.2, 100.0] | 100.0% [96.2, 100.0] | 98/0/0 | 100.0% [96.2, 100.0] | 100.0% [96.2, 100.0] |
| S1 | 30 | 6/18/0 | 25.0% [12.0, 44.9] | 100.0% [61.0, 100.0] | 6/3/0 | 66.7% [35.4, 87.9] | 100.0% [61.0, 100.0] | 6/9/0 | 40.0% [19.8, 64.3] | 100.0% [61.0, 100.0] |
| S2 | 30 | 11/15/0 | 42.3% [25.5, 61.1] | 100.0% [74.1, 100.0] | 11/3/0 | 78.6% [52.4, 92.4] | 100.0% [74.1, 100.0] | 11/8/0 | 57.9% [36.3, 76.9] | 100.0% [74.1, 100.0] |
| S3 | 30 | 10/8/3 | 55.6% [33.7, 75.4] | 76.9% [49.7, 91.8] | 13/1/0 | 92.9% [68.5, 98.7] | 100.0% [77.2, 100.0] | 13/6/0 | 68.4% [46.0, 84.6] | 100.0% [77.2, 100.0] |
| S4 | 30 | 8/18/0 | 30.8% [16.5, 50.0] | 100.0% [67.6, 100.0] | 8/3/0 | 72.7% [43.4, 90.3] | 100.0% [67.6, 100.0] | 8/15/0 | 34.8% [18.8, 55.1] | 100.0% [67.6, 100.0] |
| S5 | 30 | 24/2/0 | 92.3% [75.9, 97.9] | 100.0% [86.2, 100.0] | 24/0/0 | 100.0% [86.2, 100.0] | 100.0% [86.2, 100.0] | 24/0/0 | 100.0% [86.2, 100.0] | 100.0% [86.2, 100.0] |
| S6 | 30 | 30/0/0 | 100.0% [88.6, 100.0] | 100.0% [88.6, 100.0] | 30/0/0 | 100.0% [88.6, 100.0] | 100.0% [88.6, 100.0] | 30/0/0 | 100.0% [88.6, 100.0] | 100.0% [88.6, 100.0] |
| S7 | 30 | 26/0/1 | 100.0% [87.1, 100.0] | 96.3% [81.7, 99.3] | 27/0/0 | 100.0% [87.5, 100.0] | 100.0% [87.5, 100.0] | 27/0/0 | 100.0% [87.5, 100.0] | 100.0% [87.5, 100.0] |
| S8 | 30 | 16/4/1 | 80.0% [58.4, 91.9] | 94.1% [73.0, 99.0] | 17/0/0 | 100.0% [81.6, 100.0] | 100.0% [81.6, 100.0] | 17/0/0 | 100.0% [81.6, 100.0] | 100.0% [81.6, 100.0] |
| S9 | 30 | 0/7/0 | 0.0% [0.0, 35.4] | n/a | 0/0/0 | n/a | n/a | 0/4/0 | 0.0% [0.0, 49.0] | n/a |

- S1: OpenAI retiring IDs; S2: later OpenAI shutdowns + aliases; S3: Anthropic + Google; S4: Bedrock / OpenRouter / Azure; S5: GitHub Actions; S6: runtimes; S7: cloud runtimes; S8: removed APIs; S9: look-alikes (no live lines by construction, so recall is n/a and any flag is an FP).

## What happened to the 77 original errors

| Cause | Outcome |
|---|---|
| CATALOGUE | 26 listed (catalogue), 2 still FP |
| CMP | 3 dropped |
| COMMENT | 9 dropped, 1 still FP |
| CONTEXT | 6 still FP |
| DATA_GEMINI15 | 2 fixed (now flagged) |
| FILES_SHAPE | 4 dropped |
| KEY | 13 dropped |
| META | 3 listed (catalogue), 1 listed (metadata) |
| NESTED_RUNTIME | 1 fixed (now flagged) |
| PREFIX | 1 dropped |
| STRIPE_GET | 1 fixed (now flagged) |
| TESTFILE | 1 listed (catalogue) |
| UNQUOTED_CODE | 2 dropped |
| VERTEX | 1 fixed (now flagged) |

"dropped" = no hit at all (comment, key, comparison, prefix list, unquoted text in code, call-shape rules). "listed" = still shown, under "Also listed (catalogues, not calls)", never counted.

## Every remaining false positive and false negative (precision (a))

10 FP, 0 FN.

- [JoelGMSec/AIkido/AIkido.py:704](https://github.com/JoelGMSec/AIkido/blob/f463e6bbb72da91dda51073c84677bb69e241931/AIkido.py#L704) (S1, `gpt-5-nano`, tier breaks): `'model': 'gpt-5-nano',`. CONTEXT: a real model value inside a fake JSON response body; only data flow shows nothing is sent.
- [RayBytes/ChatMock/gui.py:369](https://github.com/RayBytes/ChatMock/blob/a26ef0a115db4d5822fbeab4fde36715b76bce41/gui.py#L369) (S1, `o3`, tier breaks): `self.compat.addItems(["think-tags", "legacy", "o3", "current"])`. CONTEXT: "o3" is a reasoning-compat mode name in a combo box that equals a model ID.
- [sferarc/vscode-ai-gateway/src/models.ts:19](https://github.com/sferarc/vscode-ai-gateway/blob/ba114b5ad4d121d013a6aacd7b52760843261ca4/src/models.ts#L19) (S1, `o3`, tier breaks): `const REASONING_TAGS = new Set(["reasoning", "o1", "o3", "extended-thinking", "extended_thinking"]);`. A set of capability tags; only o1 and o3 look like model IDs, below the 3-ID catalogue threshold.
- [jfgonsalves/parakeet-diarized/api.py:278](https://github.com/jfgonsalves/parakeet-diarized/blob/6abadfdca15ca439ad7877db073caa7397499782/api.py#L278) (S2, `whisper-1`, tier upcoming): `id="whisper-1",`. CONTEXT: a local server advertising "whisper-1" in its own /v1/models response.
- [callbacked/keyless-gpt-wrapper-api/tts.py:9](https://github.com/callbacked/keyless-gpt-wrapper-api/blob/d78e43658030350f573ca58f7aa37205d2087ce4/tts.py#L9) (S2, `tts-1`, tier upcoming): `model: str = "tts-1"`. CONTEXT: request-schema default of a wrapper that never calls OpenAI.
- [tituslhy/glowing-engine/vn.py:34](https://github.com/tituslhy/glowing-engine/blob/a37a498c54cbc3c21c33bf940b4ba326573e113f/vn.py#L34) (S2, `gpt-4o`, tier alias): `For e.g. {'model':'gpt-4o'}"""`. A triple-quoted string passed as an argument (Annotated[..., """..."""]): treated as a value string, not a docstring, on purpose (value strings can carry live payloads).
- [taracodlabs/aiden/api/server.ts:2026](https://github.com/taracodlabs/aiden/blob/370420470ad567d91b0bb05a11a963cff810a27f/api/server.ts#L2026) (S3, `gemini-1.5-pro`, tier breaks): `{ id: 'gemini',     label: 'Gemini',          subtitle: 'Free tier available · fast',                 url: 'https://aist`. NEW (data): gemini-1.5-pro is now tracked; it sits in a `models: [...]` list of an onboarding card, and a `models` key keeps a literal out of the catalogue rule.
- [ma-compbio/TissueAgent/src/models.py:166](https://github.com/ma-compbio/TissueAgent/blob/7c9160808a5e212190ce34d093ac195a9187c9a8/src/models.py#L166) (S4, `openai/gpt-5`, tier breaks): `api_model="openai/gpt-5",`. Model registry of ModelSpec(...) records; api_model= counts as a model key, so the registry is not treated as a catalogue (recall first).
- [XDTerminated/hackwashu-2026/server/src/aikeys.ts:212](https://github.com/XDTerminated/hackwashu-2026/blob/b73a5add85a1a3c202101f3623126a9811a8a2a9/server/src/aikeys.ts#L212) (S4, `openai/gpt-5`, tier breaks): `const known = ["anthropic/claude-sonnet", "anthropic/claude-opus", "openai/gpt-5", "google/gemini-2.5-flash", "deepseek/`. CONTEXT: prefixes mapped through a startsWith picker; only one tracked ID in the list.
- [linengcs/CompassNav/Navigation/src/vlm.py:85](https://github.com/linengcs/CompassNav/blob/bfa24ec927455768c228adbc4eaca7af05bf1f9b/Navigation/src/vlm.py#L85) (S4, `o4-mini`, tier eol): `self.model_name = "o4-mini"`. CONTEXT: attribute only printed; the request uses another attribute.

## Rules that changed

- **COMMENT** (`syntax.js` `mask()`): comments are blanked per language before any check runs: `#` (Python, Ruby, YAML/TOML/env, only after whitespace in YAML), `//` and `/* */` (C-like, PHP), JSDoc `*` lines, Python docstrings (a triple-quoted string that is a statement: nothing before it on the line and the previous line does not leave an expression open; triple-quoted values such as `body = """{"model": "gpt-5"}"""` still count), `#` lines inside notebook cells, leading `#` in Dockerfiles, `#`/`;` in ini/cfg. The masked line feeds the workflow `runs-on:` / `uses:` checks too.
- **KEY**: a quoted ID followed by `:` (not `::`) or `=>` is skipped, except after a ternary `?`. `"latest-smart" => "o3"` is still flagged: the ID is the value.
- **CMP**: skipped after `case`/`when`/`==`/`===`/`!=`/`!==`, or before `==`/`!=`.
- **META**: a quoted ID that is the value of name/label/displayName/title/description/version/family/match/replacement is listed (metadata), not dropped, and stays counted when its object sits under a model/deployment key (Azure ARM `"model": {"name": "gpt-5-mini"}`). Not applied in config files.
- **UNQUOTED_CODE**: the unquoted `[=:] ID` branch runs only for yaml/yml/env/toml/ini/cfg/conf/properties and Dockerfiles.
- **PREFIX**: skipped when the same bracket literal holds a quoted string ending in `-` ("gpt-"), or the literal is a `startswith((...))` / `hasPrefix((...))` tuple.
- **CATALOGUE** (`syntax.js` `literals()`): a quoted ID that is a member (element, or value after `key:`/`key=`/`key =>`) of a list, dict, tuple, enum or type union that, with its nested member literals, holds 3+ distinct model IDs (tracked IDs, our replacements, or strings shaped like a model ID) is listed when no key in it, nor its own key, names the model used (model, models, *_model, model_id, deployment*, engine, llm, default*, fallback*). Never a catalogue: code blocks (function/if/switch bodies, so `return "gpt-5"` stays counted), call arguments at top level, lists looped over (`for m in [...]`, `[...].forEach/map`), alias maps (`sonnet: "claude-..."` with an identifier key), and variable names (a variable called `models` is not a key).
- **TESTFILE**: model IDs in `*.spec.*`/`*.test.*` (js/ts), `test_*.py`, `*_test.py`/`*_test.go` are listed.
- **VERTEX**: `"claude-sonnet-4-5@20250929"` is reported under `claude-sonnet-4-5`, as a manual migration (fix.mjs does not rewrite it: the replacement needs its own snapshot date).
- **FILES_SHAPE**: Slack files.upload only as `.files.upload(` / `.files_upload(`, `api_call("files.upload"`, a quoted `"files.upload"` followed by keyword arguments (multi-line api_call), or an `api/files.upload` URL. `files_upload_v2` / `uploadV2` are not hits.
- **STRIPE_GET**: `subscription.get("current_period_end")` is a hit.
- **NESTED_RUNTIME**: in serverless*/template* YAML, `key: <runtime id>` counts when its parent key contains "runtime" (so `BuildMethod: python3.8` under `Metadata:` does not).
- **DATA_GEMINI15**: 7 Gemini 1.5 IDs added to providers/google.json, each date found on Google's own page and checked by `tools/verify-mark.mjs` (a copy of `../verify-mark.mjs` that sends `Accept-Language: en-US`; without it Google served a translated Vertex page and 22 existing entries failed): gemini-1.5-pro, -flash, -flash-8b (shut down 29 Sep 2025, ai.google.dev changelog, which names no replacement, so they are manual), and -pro-001/-flash-001 (24 May 2025), -pro-002/-flash-002 (24 Sep 2025) from the Vertex retired-models table with its replacements. gemini-1.5-flash-8b-001 is on neither page and was left out.
- **"listed" tier**: shown in the page under a collapsed "Also listed (catalogues, not calls)" group and in the Action's step summary in a `<details>` block, annotated as `notice`; never in the banner, the CTA cards, the fail-on check or fix.mjs.

## Real-repo check

The 25 repos with the most "breaks" hits in `specfaro-scan/eval/prevalence-results.jsonl`, shallow-cloned (`--depth 1 --filter=blob:limit=1m`) on 5 Dec 2026 into `eval-after/work/repos/` and deleted after scanning. Both scanners (before = commit `dfd7e13`, after = this branch) read the same checkout, so a difference is the rules, not the repo moving.

| Repo | breaks (prevalence run) | breaks before | breaks after | counted before | counted after | listed after | dropped | new |
|---|---|---|---|---|---|---|---|---|
| braintrustdata/braintrust-sdk-javascript | 1164 | 1164 | 24 | 6850 | 28 | 6815 | 7 | 0 |
| google-gemini/gemini-cli | 670 | 667 | 138 | 730 | 178 | 508 | 93 | 49 |
| haseeb-heaven/open-agent | 616 | 612 | 186 | 709 | 238 | 433 | 86 | 48 |
| google/adk-js | 612 | 609 | 16 | 658 | 21 | 681 | 11 | 55 |
| Twigpine/openclaude | 597 | 579 | 70 | 2060 | 274 | 1654 | 141 | 9 |
| LongLeo287/OmniClaw | 444 | 402 | 102 | 634 | 206 | 362 | 77 | 11 |
| VeerMuchandi/rad-skills | 325 | 321 | 273 | 362 | 300 | 46 | 18 | 2 |
| WHQ25/super-one | 289 | 286 | 10 | 389 | 27 | 347 | 15 | 0 |
| GenAIwithMS/OpenGPT | 230 | 211 | 4 | 714 | 13 | 660 | 42 | 1 |
| wandb/weave | 180 | 175 | 3 | 1240 | 19 | 1111 | 138 | 28 |
| VeriTeknik/pluggedin-app | 124 | 124 | 114 | 162 | 134 | 10 | 23 | 5 |
| daintreehq/daintree | 63 | 62 | 6 | 80 | 17 | 52 | 11 | 0 |
| cortexkit/antigravity-auth | 52 | 52 | 4 | 89 | 13 | 62 | 15 | 1 |
| 666-gy/Yan-Agent | 52 | 52 | 7 | 127 | 19 | 104 | 4 | 0 |
| OpenMOSS/ScienceEvolve | 48 | 48 | 35 | 114 | 89 | 6 | 23 | 4 |
| opsknight-labs/OpsKnight | 48 | 47 | 8 | 150 | 49 | 102 | 1 | 2 |
| Ghy0501/MCITlib | 33 | 33 | 33 | 479 | 425 | 0 | 54 | 0 |
| Minglink/DeepSeek-Harness-Desktop | 26 | 22 | 15 | 22 | 15 | 0 | 7 | 0 |
| MCG-NJU/VideoChat3 | 25 | 25 | 25 | 76 | 60 | 4 | 16 | 4 |
| mondoohq/cnspec | 24 | 24 | 24 | 70 | 70 | 0 | 0 | 0 |
| learningeconomy/LearnCard | 21 | 19 | 14 | 46 | 27 | 10 | 11 | 2 |
| Nexilume-AI/nexus-cloud | 12 | 12 | 1 | 19 | 2 | 17 | 0 | 0 |
| udecode/plate | 10 | 10 | 3 | 32 | 25 | 6 | 1 | 0 |
| konveyor/editor-extensions | 10 | 10 | 8 | 56 | 26 | 26 | 4 | 0 |
| najeed/ai-agent-eval-harness | 9 | 9 | 7 | 10 | 8 | 0 | 2 | 0 |
| **Total** | 5684 | 5575 | 1130 | 15878 | 2283 | 13016 | 800 | 221 |

"counted" = any tier except listed. "dropped" = hit before, no hit after. "new" = no hit before, hit after.

### Hand check of 30 random hits that changed tier

Drawn by a stable hash of repo|path|line|id (`eval-after/work/sample-changed.mjs`) from every hit whose tier changed, read in its file. Question: was the line really not live (so the new tier is right)?

Verdicts: 30 correct (not live).

| # | Repo | Line | ID | Before -> after | Verdict | Why |
|---|---|---|---|---|---|---|
| 1 | braintrustdata/braintrust-sdk-javascript | e2e/scenarios/ai-sdk-instrumentation/__snapshots__/ai-sdk-v4-latest-auto-hook.span-tree.json:122 | `gpt-5.4-nano-2026-03-17` | upcoming -> listed (test file) | correct (not live) | recorded span-tree snapshot in e2e/__snapshots__. |
| 2 | braintrustdata/braintrust-sdk-javascript | e2e/scenarios/langgraph-sdk-instrumentation/__cassettes__/langgraph-sdk-v2-latest.cassette.json:171 | `gpt-5.4-nano-2026-03-17` | upcoming -> listed (test file) | correct (not live) | recorded API response in an e2e cassette. |
| 3 | 666-gy/Yan-Agent | test/vendor-adapters.test.cjs:112 | `gemini-3-pro-preview` | breaks -> listed (test file) | correct (not live) | test case table [flag, model] in a .test.cjs file. |
| 4 | haseeb-heaven/open-agent | packages/core/src/telemetry/billingEvents.test.ts:175 | `gemini-3-pro-preview` | breaks -> listed (test file) | correct (not live) | event constructor in a unit test. |
| 5 | VeriTeknik/pluggedin-app | lib/agents/opencode-config.ts:219 | `gpt-4o` | alias -> listed (catalogue) | correct (not live) | DEFAULT_MODELS picker catalogue of {id, name, provider} records. |
| 6 | Twigpine/openclaude | src/services/api/openaiShim/requestExecutor.integration.test.ts:2177 | `openai/gpt-5-mini` | breaks -> listed (test file) | correct (not live) | env var set inside an integration test whose request is captured by a mock. |
| 7 | Twigpine/openclaude | src/commands/model/model.test.tsx:1136 | `mistral-medium-latest` | upcoming -> listed (metadata) | correct (not live) | expected picker option label in a .test.tsx assertion. |
| 8 | braintrustdata/braintrust-sdk-javascript | e2e/scenarios/mistral-instrumentation/__snapshots__/mistral-v3.span-tree.json:768 | `codestral-2508` | upcoming -> listed (test file) | correct (not live) | recorded span-tree snapshot in e2e/__snapshots__. |
| 9 | braintrustdata/braintrust-sdk-javascript | e2e/scenarios/livekit-instrumentation/__cassettes__/livekit-v1-recovered.cassette.json:1055 | `gpt-audio-mini` | upcoming -> listed (catalogue) | correct (not live) | entry of a recorded /v1/models list response (catalogue). |
| 10 | google/adk-js | core/test/tools/built_in_tool_test.ts:229 | `gemini-2.5-flash` | breaks -> listed (test file) | correct (not live) | request built for a stubbed built-in tool in a unit test. |
| 11 | Twigpine/openclaude | src/integrations/discoveryService.test.ts:1266 | `gpt-4o` | alias -> listed (test file) | correct (not live) | mocked /models response in a unit test. |
| 12 | braintrustdata/braintrust-sdk-javascript | e2e/scenarios/cloudflare-think-instrumentation/__cassettes__/cloudflare-think-v0-13-ai6-auto.cassette.json:602 | `gpt-5-nano-2025-08-07` | breaks -> listed (test file) | correct (not live) | recorded API response in an e2e cassette. |
| 13 | braintrustdata/braintrust-sdk-javascript | e2e/scenarios/ai-sdk-instrumentation/__cassettes__/ai-sdk-v7-latest.cassette.json:3207 | `gpt-5.4-nano-2026-03-17` | upcoming -> listed (test file) | correct (not live) | recorded API response in an e2e cassette. |
| 14 | braintrustdata/braintrust-sdk-javascript | e2e/scenarios/openai-instrumentation/__snapshots__/openai-v7-wrapped.span-tree.json:678 | `gpt-4o-mini-2024-07-18` | upcoming -> listed (test file) | correct (not live) | recorded span-tree snapshot in e2e/__snapshots__. |
| 15 | wandb/weave | tests/integrations/dspy/cassettes/dspy_test/test_dspy_language_models.yaml:4 | `gpt-4o-mini` | alias -> listed (test file) | correct (not live) | recorded response in a tests/ VCR cassette. |
| 16 | braintrustdata/braintrust-sdk-javascript | e2e/scenarios/mistral-instrumentation/__cassettes__/mistral-v1.cassette.json:818 | `codestral-2508` | upcoming -> listed (test file) | correct (not live) | recorded API response in an e2e cassette. |
| 17 | wandb/weave | tests/integrations/langchain/langchain_test.py:528 | `gpt-4o-mini` | alias -> listed (test file) | correct (not live) | test-only call (fake API key fallback; weave replays these from cassettes). |
| 18 | braintrustdata/braintrust-sdk-javascript | e2e/scenarios/openrouter-instrumentation/__snapshots__/openrouter-v1-latest.span-tree.json:35 | `gpt-4o-mini-2024-07-18` | upcoming -> listed (test file) | correct (not live) | recorded span-tree snapshot in e2e/__snapshots__. |
| 19 | braintrustdata/braintrust-sdk-javascript | e2e/scenarios/langgraph-auto-instrumentation/__snapshots__/langgraph-v1-latest.log-payloads.json:201 | `gpt-5-nano` | breaks -> listed (test file) | correct (not live) | recorded log payload snapshot in e2e/__snapshots__. |
| 20 | braintrustdata/braintrust-sdk-javascript | e2e/scenarios/livekit-instrumentation/__cassettes__/livekit-v1-recovered.cassette.json:285 | `gpt-4o-2024-11-20` | upcoming -> listed (catalogue) | correct (not live) | entry of a recorded /v1/models list response (catalogue). |
| 21 | wandb/weave | sdks/node/src/__tests__/genai/tool.test.ts:57 | `gpt-4o` | alias -> listed (test file) | correct (not live) | genai tool unit test in __tests__/. |
| 22 | braintrustdata/braintrust-sdk-javascript | e2e/scenarios/ai-sdk-instrumentation/__snapshots__/ai-sdk-v5-latest-auto-hook.span-tree.json:5338 | `gpt-5.4-nano-2026-03-17` | upcoming -> listed (test file) | correct (not live) | recorded span-tree snapshot in e2e/__snapshots__. |
| 23 | braintrustdata/braintrust-sdk-javascript | e2e/scenarios/ai-sdk-instrumentation/__snapshots__/ai-sdk-v5-latest-wrapped.span-tree.json:459 | `gpt-5.4-nano-2026-03-17` | upcoming -> listed (test file) | correct (not live) | recorded span-tree snapshot in e2e/__snapshots__. |
| 24 | wandb/weave | tests/integrations/openai_agents/openai_agents_otel_test.py:1284 | `gpt-4o` | alias -> listed (test file) | correct (not live) | OpenAI client with a fake httpx transport in a test. |
| 25 | braintrustdata/braintrust-sdk-javascript | e2e/scenarios/ai-sdk-instrumentation/__cassettes__/ai-sdk-v7-latest.cassette.json:2519 | `gpt-5.4-nano-2026-03-17` | upcoming -> listed (test file) | correct (not live) | recorded API response in an e2e cassette. |
| 26 | WHQ25/super-one | apps/cli/src/provider/resolve-service.ts:243 | `gpt-5.1` | upcoming -> listed (catalogue) | correct (not live) | stale offline fallback picker list (DEFAULT_CODEX_MODELS) of {id, name} records. |
| 27 | braintrustdata/braintrust-sdk-javascript | e2e/scenarios/livekit-instrumentation/__snapshots__/livekit-v1-recovered.span-tree.json:1525 | `gpt-4o-mini-tts` | upcoming -> listed (test file) | correct (not live) | recorded span-tree snapshot in e2e/__snapshots__. |
| 28 | LongLeo287/OmniClaw | ecosystem/skills/pipecat_friday/scripts/friday_agent.py:22 | `whisper-1` | upcoming -> none | correct (not live) | # comment above the setting; the WHISPER_MODEL = "whisper-1" line below is still counted. |
| 29 | braintrustdata/braintrust-sdk-javascript | e2e/scenarios/google-genai-instrumentation/__snapshots__/google-genai-v1-latest-auto-hook.span-tree.json:115 | `gemini-2.5-flash-image` | upcoming -> listed (test file) | correct (not live) | recorded span-tree snapshot in e2e/__snapshots__. |
| 30 | braintrustdata/braintrust-sdk-javascript | e2e/scenarios/openai-instrumentation/__cassettes__/openai-v7.cassette.json:220 | `gpt-4o-mini-2024-07-18` | upcoming -> listed (test file) | correct (not live) | recorded API response in an e2e cassette. |

Most changed hits are in test files (cassettes, snapshots, unit tests), so a uniform sample is mostly those. Because a wrong down-tier outside tests is what would cost recall, a second sample of 20 was drawn only from changes outside test-like paths (`eval-after/work/sample-changed-nontest.mjs`, seed 7).

Verdicts: 20 correct (not live).

| # | Repo | Line | ID | Before -> after | Verdict | Why |
|---|---|---|---|---|---|---|
| 1 | VeerMuchandi/rad-skills | adk_developer/examples/live/live_bidi_streaming_multi_agent/agent.py:36 | `gemini-2.5-flash-native-audio-preview-12-2025` | upcoming -> none | correct (not live) | commented-out alternative (# model=...); the live model= line above is still counted. |
| 2 | Twigpine/openclaude | src/integrations/gateways/opencode.ts:75 | `deepseek-v4-flash` | reroute -> listed (catalogue) | correct (not live) | gateway picker catalogue of {id, label, endpointPath} records. |
| 3 | google-gemini/gemini-cli | packages/core/src/config/defaultModelConfigs.ts:536 | `gemini-3-pro-preview` | breaks -> none | correct (not live) | key of a model-resolution config; its default: value on the next line is still counted. |
| 4 | learningeconomy/LearnCard | apps/learn-card-app/public/locales/en/translation.json:4654 | `o3` | breaks -> none | correct (not live) | i18n string key "o3" (option 3 of a questionnaire), not a model. |
| 5 | wandb/weave | sdks/node/src/genai/api.ts:48 | `gpt-4o` | alias -> none | correct (not live) | JSDoc @example. |
| 6 | Twigpine/openclaude | .env.example:217 | `gpt-4o` | alias -> none | correct (not live) | commented-out .env example line. |
| 7 | Twigpine/openclaude | src/utils/model/modelOptions.ts:455 | `gpt-5.3-codex` | upcoming -> listed (catalogue) | correct (not live) | model picker options {value, label, description}. |
| 8 | Twigpine/openclaude | .env.example:303 | `gpt-4o-mini` | alias -> none | correct (not live) | comment with an example JSON value. |
| 9 | Twigpine/openclaude | src/utils/model/copilotModels.ts:212 | `gpt-4.1` | alias -> listed (catalogue) | correct (not live) | model metadata catalogue (id, name, family, limits) keyed by ID. |
| 10 | LongLeo287/OmniClaw | ecosystem/skills/atomic_chat/web_app/src/constants/models.ts:188 | `grok-4-fast-reasoning` | reroute -> listed (catalogue) | correct (not live) | supportsStreaming capability list; the sibling models: list stays counted. |
| 11 | LongLeo287/OmniClaw | ecosystem/skills/aperant/apps/desktop/src/shared/constants/models.ts:503 | `grok-4-0709` | reroute -> none | correct (not live) | key of a model-equivalence map; its modelId: value on the next line is still counted. |
| 12 | VeerMuchandi/rad-skills | a2ui_ux_designer/specification/v0_9/eval/src/models.ts:32 | `gpt-5.1` | upcoming -> listed (metadata) | correct (not live) | name: display field next to model: openAI.model("gpt-5.1"), which is still counted. |
| 13 | google/adk-js | samples/code_execution/agent.ts:38 | `gemini-2.5-flash` | breaks -> none | correct (not live) | JSDoc comment explaining the pin; the call elsewhere is still counted. |
| 14 | LongLeo287/OmniClaw | ecosystem/skills/auto_claude/apps/desktop/src/shared/utils/model-display.ts:7 | `o3` | breaks -> none | correct (not live) | JSDoc @example. |
| 15 | LongLeo287/OmniClaw | core/telemetry/cost_tracker.py:39 | `gemini-2.0-flash` | breaks -> none | correct (not live) | key of a pricing table. |
| 16 | LongLeo287/OmniClaw | ecosystem/skills/aperant/apps/desktop/src/shared/types/settings.ts:182 | `gpt-5.3-codex` | upcoming -> none | correct (not live) | // comment listing example IDs. |
| 17 | Twigpine/openclaude | src/integrations/gateways/opencode.ts:66 | `gpt-5.1` | upcoming -> listed (catalogue) | correct (not live) | gateway picker catalogue of {id, label, endpointPath} records. |
| 18 | VeerMuchandi/rad-skills | adk_developer/examples/integrations/gepa/adk_agent.py:231 | `gemini-2.5-flash` | breaks -> none | correct (not live) | Python docstring describing the default. |
| 19 | LongLeo287/OmniClaw | ecosystem/skills/aperant/apps/desktop/src/main/ai/client/types.ts:68 | `gemini-2.5-flash-lite` | breaks -> none | correct (not live) | JSDoc comment listing example IDs. |
| 20 | VeriTeknik/pluggedin-app | db/schema.ts:2973 | `claude-opus-4-5-20251101` | upcoming -> none | correct (not live) | trailing // comment listing example IDs. |

**What the hand check changed.** The check ran four times; each wrong down-tier it found was fixed with a general rule and everything was re-run.
- Run 1 (non-test sample): values of model-name -> snapshot alias maps were listed as catalogues although the value is the ID sent (`model_map = {'gpt-4o-mini': 'gpt-4o-mini-2024-07-18', ...}`, Ghy0501/MCITlib `eval_math.py` x2; `'claude-3.7-sonnet': 'claude-3-7-sonnet-20250219'`, learningeconomy/LearnCard `providers.ts`). Fix: alias maps keyed by a model name are not catalogues (commit "Alias maps keyed by a model name are not catalogues"). Data: `eval-after/work/realrepos-run1.jsonl`.
- Run 2 (non-test sample): `ModelSpec { name: "gemini-3.1-flash-lite-preview", display_name: "Gemini 3.1 Flash Lite" }` (LongLeo287/OmniClaw `models.rs`) was listed as metadata although `name` is the API ID there. Fix: `name` is not metadata when its object has its own display_name/label/title (commit "META: name is the model ID when ..."). Data: `eval-after/work/realrepos-run2.jsonl`.
- Run 2 (uniform sample) also showed that a test-file down-tier can hide a real call made by an end-to-end test (google/adk-js `tests/e2e/tools/load_artifacts_tool_test.ts`, `model: 'gemini-2.5-flash'`, which an e2e run sends to Gemini). That is the TESTFILE rule working as specified (tests are listed, not counted); it is reported as "live, test only" when it shows up in a sample below.
- Run 3 (non-test sample): `"evalGemini": "yarn eval -- --model=gemini-2.5-flash"` in a package.json script (VeerMuchandi/rad-skills, 10 such lines) had been dropped by the config-files-only rule for unquoted IDs. Fix: an unquoted ID after a `--flag=` counts in any file (commit "Unquoted IDs also count after a command-line flag"). A full audit of run 3 (`eval-after/work/audit-dropped.mjs`: every hit outside tests that went to no hit and is not plainly a comment, quoted key or comparison, 45 lines) found no other live line: the rest were docstrings, help text, a YAML string inside a Rust `#[test]`, and a startswith tuple. Data: `eval-after/work/realrepos-run3.jsonl`.
- Every number and verdict in this section is from run 4, after all three fixes. Samples are picked by a stable hash so they are reproducible; picks that were already read in run 3 keep that verdict, new picks were read in run 4.

## Files

- `eval-after/run.mjs` -> `eval-after/accuracy-results-after.jsonl` (same matching as the original run.mjs; `flagged` = counted tier, `flagged_any` includes listed)
- `eval-after/report.mjs` -> this file
- `eval-after/gen-fixtures.mjs` -> `test_eval.mjs` (the 77 original errors as fixtures)
- `eval-after/realrepos.mjs` -> `eval-after/work/realrepos.jsonl` (every hit with both tiers; runs 1-3 kept alongside; local only, about 4 MB each, see `eval-after/.gitignore`)
- `eval-after/realrepo-verdicts.json`, `eval-after/realrepo-verdicts-nontest.json` (hand check), `eval-after/work/verdicts-by-hit.json` (every verdict, by hit)
- `eval-after/work/sample-changed.mjs`, `eval-after/work/sample-changed-nontest.mjs` (samples + context fetch), `eval-after/work/audit-dropped.mjs` (dropped-hit audit), `eval-after/work/quick.mjs` (quick tally)
