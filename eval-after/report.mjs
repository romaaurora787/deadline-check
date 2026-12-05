// node eval-after/report.mjs -> eval-after/ACCURACY-AFTER.md
// Inputs: eval-after/accuracy-results-after.jsonl (run.mjs), eval-after/work/realrepos.jsonl (realrepos.mjs),
// eval-after/realrepo-verdicts.json (hand-checked sample), and the original labels/causes (read-only).
import { readFileSync, writeFileSync, existsSync } from "node:fs";

const read = f => readFileSync(f, "utf8").trim().split("\n").filter(Boolean).map(JSON.parse);
const R = read("eval-after/accuracy-results-after.jsonl");
const ERR = new Map(readFileSync("../specfaro-scan/eval/work/errors.txt", "utf8").trim().split("\n").map(l => { const [i, code] = l.split("|"); return [+i, code]; }));

function wilson(x, n, z = 1.96) {
  if (!n) return null;
  const p = x / n, d = 1 + z * z / n, c = (p + z * z / (2 * n)) / d, h = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d;
  return [p, Math.max(0, c - h), Math.min(1, c + h)];
}
const pct = v => (100 * v).toFixed(1);
const fmt = (x, n) => { const w = wilson(x, n); return w ? `${pct(w[0])}% [${pct(w[1])}, ${pct(w[2])}]` : "n/a"; };
function tally(rows, f) {
  const t = { n: rows.length, TP: 0, FP: 0, FN: 0, TN: 0 };
  for (const r of rows) { if (r.label === "unsure") continue; const live = r.label === "live", fl = f(r); t[live ? (fl ? "TP" : "FN") : (fl ? "FP" : "TN")]++; }
  return t;
}
const B = r => r.before_flagged, A = r => r.flagged, AL = r => r.flagged_any;
const P = t => fmt(t.TP, t.TP + t.FP), Rc = t => fmt(t.TP, t.TP + t.FN);
const GROUPS = [["**All**", () => true], ["AI models (S1-S4, S9)", r => [1, 2, 3, 4, 9].includes(r.stratum)], ["Non-model (S5-S8)", r => [5, 6, 7, 8].includes(r.stratum)],
  ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map(s => [`S${s}`, r => r.stratum === s])];
const row = ([name, sel]) => {
  const rows = R.filter(sel), b = tally(rows, B), a = tally(rows, A), l = tally(rows, AL);
  return `| ${name} | ${rows.length} | ${b.TP}/${b.FP}/${b.FN} | ${P(b)} | ${Rc(b)} | ${a.TP}/${a.FP}/${a.FN} | ${P(a)} | ${Rc(a)} | ${l.TP}/${l.FP}/${l.FN} | ${P(l)} | ${Rc(l)} |`;
};

const live = r => r.label === "live", known = r => r.label !== "unsure";
const regress = R.filter(r => known(r) && live(r) && r.before_flagged && !r.flagged);
const gained = R.filter(r => known(r) && live(r) && !r.before_flagged && r.flagged);
const newFP = R.filter(r => known(r) && !live(r) && !r.before_flagged && r.flagged);
const fps = R.filter(r => known(r) && !live(r) && r.flagged), fns = R.filter(r => known(r) && live(r) && !r.flagged);
const listedOnLive = R.filter(r => known(r) && live(r) && !r.flagged && r.flagged_any);
// One-line reason for every remaining error (written after reading each line in its file).
const WHY = {
  "JoelGMSec/AIkido/AIkido.py:704": "CONTEXT: a real model value inside a fake JSON response body; only data flow shows nothing is sent.",
  "RayBytes/ChatMock/gui.py:369": "CONTEXT: \"o3\" is a reasoning-compat mode name in a combo box that equals a model ID.",
  "sferarc/vscode-ai-gateway/src/models.ts:19": "A set of capability tags; only o1 and o3 look like model IDs, below the 3-ID catalogue threshold.",
  "jfgonsalves/parakeet-diarized/api.py:278": "CONTEXT: a local server advertising \"whisper-1\" in its own /v1/models response.",
  "callbacked/keyless-gpt-wrapper-api/tts.py:9": "CONTEXT: request-schema default of a wrapper that never calls OpenAI.",
  "tituslhy/glowing-engine/vn.py:34": "A triple-quoted string passed as an argument (Annotated[..., \"\"\"...\"\"\"]): treated as a value string, not a docstring, on purpose (value strings can carry live payloads).",
  "taracodlabs/aiden/api/server.ts:2026": "NEW (data): gemini-1.5-pro is now tracked; it sits in a `models: [...]` list of an onboarding card, and a `models` key keeps a literal out of the catalogue rule.",
  "ma-compbio/TissueAgent/src/models.py:166": "Model registry of ModelSpec(...) records; api_model= counts as a model key, so the registry is not treated as a catalogue (recall first).",
  "XDTerminated/hackwashu-2026/server/src/aikeys.ts:212": "CONTEXT: prefixes mapped through a startsWith picker; only one tracked ID in the list.",
  "linengcs/CompassNav/Navigation/src/vlm.py:85": "CONTEXT: attribute only printed; the request uses another attribute.",
};
const name = r => `${r.repo}/${r.path}:${r.line}`;
const item = r => `- [${name(r)}](${r.html_url}#L${r.line}) (S${r.stratum}, \`${r.term}\`, tier ${r.tier ?? r.tier_any ?? "none"}): \`${r.snippet.replace(/`/g, "'").slice(0, 120)}\`. ${WHY[name(r)] ?? "(no reason recorded)"}`;
for (const r of [...fps, ...fns]) if (!WHY[name(r)]) throw new Error("no reason for " + name(r));

// How the 77 original errors ended up.
const orig = R.map((r, i) => ({ r, i })).filter(({ r }) => known(r) && live(r) !== r.before_flagged);
const fate = {};
for (const { r, i } of orig) {
  const code = ERR.get(i), k = live(r) ? (r.flagged ? "fixed (now flagged)" : "still missed") : r.flagged ? "still FP" : r.flagged_any ? `listed (${r.listed_why})` : "dropped";
  (fate[code] ??= {})[k] = (fate[code][k] ?? 0) + 1;
}

// Real repos
const RR = existsSync("eval-after/work/realrepos.jsonl") ? read("eval-after/work/realrepos.jsonl") : [];
const V = existsSync("eval-after/realrepo-verdicts.json") ? JSON.parse(readFileSync("eval-after/realrepo-verdicts.json", "utf8")) : [];
const V2 = existsSync("eval-after/realrepo-verdicts-nontest.json") ? JSON.parse(readFileSync("eval-after/realrepo-verdicts-nontest.json", "utf8")) : [];
const vtable = V => `| # | Repo | Line | ID | Before -> after | Verdict | Why |\n|---|---|---|---|---|---|---|\n` +
  V.map((v, i) => `| ${i + 1} | ${v.repo} | ${v.path}:${v.line} | \`${v.id}\` | ${v.before ?? "none"} -> ${v.after ?? "none"}${v.why ? ` (${v.why})` : ""} | ${v.verdict} | ${v.note} |`).join("\n");
const sum = k => RR.reduce((s, r) => s + (r[k] ?? 0), 0);
const vt = V.reduce((m, v) => (m[v.verdict] = (m[v.verdict] ?? 0) + 1, m), {});

const md = `# Specfaro scanner accuracy after the precision fixes

Measured on Sat 5 Dec 2026 with \`scanText(path, text)\` from this branch (\`fix/precision\`), on the same 270 sampled lines, the same cached files and the same blind labels as \`specfaro-scan/eval/ACCURACY.md\` (no relabelling; 4 "unsure" lines excluded). Before = the original results file (commit \`bc4e42e\`). 95% Wilson intervals in brackets.

## Regressions (live lines that were flagged before and are not now)

${regress.length ? regress.map(item).join("\n") : "**None.** Every line that was a true positive before is still flagged with a counted tier (breaks/upcoming/eol/alias/reroute)."}
${listedOnLive.length ? `\nLive lines that are only \"listed\" (shown, not counted): ${listedOnLive.map(name).join(", ")}.` : "No live line is down-tiered to \"listed\"."}

## Headline

| | Precision | Recall | TP / FP / FN |
|---|---|---|---|
| Before | ${P(tally(R, B))} | ${Rc(tally(R, B))} | ${(t => `${t.TP} / ${t.FP} / ${t.FN}`)(tally(R, B))} |
| After (a): counted tiers only (breaks/upcoming/eol/alias/reroute: what fails CI and fills the banner) | **${P(tally(R, A))}** | **${Rc(tally(R, A))}** | ${(t => `${t.TP} / ${t.FP} / ${t.FN}`)(tally(R, A))} |
| After (b): including "listed" (shown under "Also listed", never counted) | ${P(tally(R, AL))} | ${Rc(tally(R, AL))} | ${(t => `${t.TP} / ${t.FP} / ${t.FN}`)(tally(R, AL))} |

Newly found live lines: ${gained.map(r => `${name(r)} (\`${r.term}\`)`).join("; ") || "none"}. New false positives (not flagged before): ${newFP.map(r => `${name(r)} (\`${r.term}\`)`).join("; ") || "none"}.

## Per stratum

Cells are TP/FP/FN, precision, recall.

| Group | n | Before | P before | R before | After (a) | P (a) | R (a) | After (b) | P (b) | R (b) |
|---|---|---|---|---|---|---|---|---|---|---|
${GROUPS.map(row).join("\n")}

- S1: OpenAI retiring IDs; S2: later OpenAI shutdowns + aliases; S3: Anthropic + Google; S4: Bedrock / OpenRouter / Azure; S5: GitHub Actions; S6: runtimes; S7: cloud runtimes; S8: removed APIs; S9: look-alikes (no live lines by construction, so recall is n/a and any flag is an FP).

## What happened to the 77 original errors

| Cause | Outcome |
|---|---|
${Object.entries(fate).sort().map(([c, o]) => `| ${c} | ${Object.entries(o).map(([k, v]) => `${v} ${k}`).join(", ")} |`).join("\n")}

"dropped" = no hit at all (comment, key, comparison, prefix list, unquoted text in code, call-shape rules). "listed" = still shown, under "Also listed (catalogues, not calls)", never counted.

## Every remaining false positive and false negative (precision (a))

${fps.length} FP, ${fns.length} FN.

${[...fps, ...fns].map(item).join("\n")}

## Rules that changed

- **COMMENT** (\`syntax.js\` \`mask()\`): comments are blanked per language before any check runs: \`#\` (Python, Ruby, YAML/TOML/env, only after whitespace in YAML), \`//\` and \`/* */\` (C-like, PHP), JSDoc \`*\` lines, Python docstrings (a triple-quoted string that is a statement: nothing before it on the line and the previous line does not leave an expression open; triple-quoted values such as \`body = """{"model": "gpt-5"}"""\` still count), \`#\` lines inside notebook cells, leading \`#\` in Dockerfiles, \`#\`/\`;\` in ini/cfg. The masked line feeds the workflow \`runs-on:\` / \`uses:\` checks too.
- **KEY**: a quoted ID followed by \`:\` (not \`::\`) or \`=>\` is skipped, except after a ternary \`?\`. \`"latest-smart" => "o3"\` is still flagged: the ID is the value.
- **CMP**: skipped after \`case\`/\`when\`/\`==\`/\`===\`/\`!=\`/\`!==\`, or before \`==\`/\`!=\`.
- **META**: a quoted ID that is the value of name/label/displayName/title/description/version/family/match/replacement is listed (metadata), not dropped, and stays counted when its object sits under a model/deployment key (Azure ARM \`"model": {"name": "gpt-5-mini"}\`). Not applied in config files.
- **UNQUOTED_CODE**: the unquoted \`[=:] ID\` branch runs only for yaml/yml/env/toml/ini/cfg/conf/properties and Dockerfiles.
- **PREFIX**: skipped when the same bracket literal holds a quoted string ending in \`-\` ("gpt-"), or the literal is a \`startswith((...))\` / \`hasPrefix((...))\` tuple.
- **CATALOGUE** (\`syntax.js\` \`literals()\`): a quoted ID that is a member (element, or value after \`key:\`/\`key=\`/\`key =>\`) of a list, dict, tuple, enum or type union that, with its nested member literals, holds 3+ distinct model IDs (tracked IDs, our replacements, or strings shaped like a model ID) is listed when no key in it, nor its own key, names the model used (model, models, *_model, model_id, deployment*, engine, llm, default*, fallback*). Never a catalogue: code blocks (function/if/switch bodies, so \`return "gpt-5"\` stays counted), call arguments at top level, lists looped over (\`for m in [...]\`, \`[...].forEach/map\`), alias maps (\`sonnet: "claude-..."\` with an identifier key), and variable names (a variable called \`models\` is not a key).
- **TESTFILE**: model IDs in \`*.spec.*\`/\`*.test.*\` (js/ts), \`test_*.py\`, \`*_test.py\`/\`*_test.go\` are listed.
- **VERTEX**: \`"claude-sonnet-4-5@20250929"\` is reported under \`claude-sonnet-4-5\`, as a manual migration (fix.mjs does not rewrite it: the replacement needs its own snapshot date).
- **FILES_SHAPE**: Slack files.upload only as \`.files.upload(\` / \`.files_upload(\`, \`api_call("files.upload"\`, a quoted \`"files.upload"\` followed by keyword arguments (multi-line api_call), or an \`api/files.upload\` URL. \`files_upload_v2\` / \`uploadV2\` are not hits.
- **STRIPE_GET**: \`subscription.get("current_period_end")\` is a hit.
- **NESTED_RUNTIME**: in serverless*/template* YAML, \`key: <runtime id>\` counts when its parent key contains "runtime" (so \`BuildMethod: python3.8\` under \`Metadata:\` does not).
- **DATA_GEMINI15**: 7 Gemini 1.5 IDs added to providers/google.json, each date found on Google's own page and checked by \`tools/verify-mark.mjs\` (a copy of \`../verify-mark.mjs\` that sends \`Accept-Language: en-US\`; without it Google served a translated Vertex page and 22 existing entries failed): gemini-1.5-pro, -flash, -flash-8b (shut down 29 Sep 2025, ai.google.dev changelog, which names no replacement, so they are manual), and -pro-001/-flash-001 (24 May 2025), -pro-002/-flash-002 (24 Sep 2025) from the Vertex retired-models table with its replacements. gemini-1.5-flash-8b-001 is on neither page and was left out.
- **"listed" tier**: shown in the page under a collapsed "Also listed (catalogues, not calls)" group and in the Action's step summary in a \`<details>\` block, annotated as \`notice\`; never in the banner, the CTA cards, the fail-on check or fix.mjs.

## Real-repo check

The 25 repos with the most "breaks" hits in \`specfaro-scan/eval/prevalence-results.jsonl\`, shallow-cloned (\`--depth 1 --filter=blob:limit=1m\`) on 5 Dec 2026 into \`eval-after/work/repos/\` and deleted after scanning. Both scanners (before = commit \`dfd7e13\`, after = this branch) read the same checkout, so a difference is the rules, not the repo moving.

| Repo | breaks (prevalence run) | breaks before | breaks after | counted before | counted after | listed after | dropped | new |
|---|---|---|---|---|---|---|---|---|
${RR.map(r => `| ${r.repo} | ${r.prevalence_breaks} | ${r.breaks_before ?? "clone failed"} | ${r.breaks_after ?? ""} | ${r.counted_before ?? ""} | ${r.counted_after ?? ""} | ${r.listed_after ?? ""} | ${r.dropped ?? ""} | ${r.new_after ?? ""} |`).join("\n")}
| **Total** | ${sum("prevalence_breaks")} | ${sum("breaks_before")} | ${sum("breaks_after")} | ${sum("counted_before")} | ${sum("counted_after")} | ${sum("listed_after")} | ${sum("dropped")} | ${sum("new_after")} |

"counted" = any tier except listed. "dropped" = hit before, no hit after. "new" = no hit before, hit after.

### Hand check of ${V.length} random hits that changed tier

Drawn by a stable hash of repo|path|line|id (\`eval-after/work/sample-changed.mjs\`) from every hit whose tier changed, read in its file. Question: was the line really not live (so the new tier is right)?

Verdicts: ${Object.entries(vt).map(([k, v]) => `${v} ${k}`).join(", ") || "none yet"}.

${vtable(V)}

Most changed hits are in test files (cassettes, snapshots, unit tests), so a uniform sample is mostly those. Because a wrong down-tier outside tests is what would cost recall, a second sample of ${V2.length} was drawn only from changes outside test-like paths (\`eval-after/work/sample-changed-nontest.mjs\`, seed 7).

Verdicts: ${Object.entries(V2.reduce((m, v) => (m[v.verdict] = (m[v.verdict] ?? 0) + 1, m), {})).map(([k, v]) => `${v} ${k}`).join(", ") || "none yet"}.

${vtable(V2)}

**What the hand check changed.** The check ran four times; each wrong down-tier it found was fixed with a general rule and everything was re-run.
- Run 1 (non-test sample): values of model-name -> snapshot alias maps were listed as catalogues although the value is the ID sent (\`model_map = {'gpt-4o-mini': 'gpt-4o-mini-2024-07-18', ...}\`, Ghy0501/MCITlib \`eval_math.py\` x2; \`'claude-3.7-sonnet': 'claude-3-7-sonnet-20250219'\`, learningeconomy/LearnCard \`providers.ts\`). Fix: alias maps keyed by a model name are not catalogues (commit "Alias maps keyed by a model name are not catalogues"). Data: \`eval-after/work/realrepos-run1.jsonl\`.
- Run 2 (non-test sample): \`ModelSpec { name: "gemini-3.1-flash-lite-preview", display_name: "Gemini 3.1 Flash Lite" }\` (LongLeo287/OmniClaw \`models.rs\`) was listed as metadata although \`name\` is the API ID there. Fix: \`name\` is not metadata when its object has its own display_name/label/title (commit "META: name is the model ID when ..."). Data: \`eval-after/work/realrepos-run2.jsonl\`.
- Run 2 (uniform sample) also showed that a test-file down-tier can hide a real call made by an end-to-end test (google/adk-js \`tests/e2e/tools/load_artifacts_tool_test.ts\`, \`model: 'gemini-2.5-flash'\`, which an e2e run sends to Gemini). That is the TESTFILE rule working as specified (tests are listed, not counted); it is reported as "live, test only" when it shows up in a sample below.
- Run 3 (non-test sample): \`"evalGemini": "yarn eval -- --model=gemini-2.5-flash"\` in a package.json script (VeerMuchandi/rad-skills, 10 such lines) had been dropped by the config-files-only rule for unquoted IDs. Fix: an unquoted ID after a \`--flag=\` counts in any file (commit "Unquoted IDs also count after a command-line flag"). A full audit of run 3 (\`eval-after/work/audit-dropped.mjs\`: every hit outside tests that went to no hit and is not plainly a comment, quoted key or comparison, 45 lines) found no other live line: the rest were docstrings, help text, a YAML string inside a Rust \`#[test]\`, and a startswith tuple. Data: \`eval-after/work/realrepos-run3.jsonl\`.
- Every number and verdict in this section is from run 4, after all three fixes. Samples are picked by a stable hash so they are reproducible; picks that were already read in run 3 keep that verdict, new picks were read in run 4.

## Files

- \`eval-after/run.mjs\` -> \`eval-after/accuracy-results-after.jsonl\` (same matching as the original run.mjs; \`flagged\` = counted tier, \`flagged_any\` includes listed)
- \`eval-after/report.mjs\` -> this file
- \`eval-after/gen-fixtures.mjs\` -> \`test_eval.mjs\` (the 77 original errors as fixtures)
- \`eval-after/realrepos.mjs\` -> \`eval-after/work/realrepos.jsonl\` (every hit with both tiers; runs 1-3 kept alongside; local only, about 4 MB each, see \`eval-after/.gitignore\`)
- \`eval-after/realrepo-verdicts.json\`, \`eval-after/realrepo-verdicts-nontest.json\` (hand check), \`eval-after/work/verdicts-by-hit.json\` (every verdict, by hit)
- \`eval-after/work/sample-changed.mjs\`, \`eval-after/work/sample-changed-nontest.mjs\` (samples + context fetch), \`eval-after/work/audit-dropped.mjs\` (dropped-hit audit), \`eval-after/work/quick.mjs\` (quick tally)
`;
writeFileSync("eval-after/ACCURACY-AFTER.md", md);
console.log("written;", regress.length, "regressions,", fps.length, "FP,", fns.length, "FN");
