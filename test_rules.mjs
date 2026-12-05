// Run: node test_rules.mjs
import assert from "node:assert/strict";
import { scanText, scannable, daysLeft } from "./rules.js";

const ids = src => scanText("x.py", src).map(h => h.id);
const one0 = src => scanText("x.py", src)[0];

assert.deepEqual(ids('client.responses.create(model="gpt-5", input=x)'), ["gpt-5"]);
const cfg = (path, src) => scanText(path, src).map(h => h.id);
assert.deepEqual(cfg("x.yaml", "model: gpt-5-mini"), ["gpt-5-mini"]);       // YAML
assert.deepEqual(cfg(".env", "OPENAI_MODEL=o3"), ["o3"]);                  // env
assert.deepEqual(ids("model: gpt-5-mini"), []);                            // unquoted only counts in config files
assert.deepEqual(ids("OPENAI_MODEL=o3"), []);
assert.deepEqual(ids('m = "gpt-5.1"'), ["gpt-5.1"]);                       // not gpt-5
assert.equal(scanText("x", 'm = "gpt-5.1"')[0].tier, "upcoming");
assert.deepEqual(ids('m = "gpt-5-2025-08-07"'), ["gpt-5-2025-08-07"]);
assert.deepEqual(ids('m = "gpt-6.2-sol"'), []);                            // replacement
assert.deepEqual(ids('m = "openai/gpt-5"'), []);                           // router ID, file never names the router
assert.equal(one0('base = "https://api.perplexity.ai"; m = "openai/gpt-5"').provider, "OpenRouter / Perplexity");
assert.deepEqual(ids("o3 = compute(o2)"), []);                             // identifier
assert.deepEqual(ids('m = "gpt-4o"'), ["gpt-4o"]);
assert.equal(scanText("x", 'm = "gpt-4o"')[0].tier, "alias");
assert.equal(scanText("x", 'm = "gpt-5-pro"')[0].manual, true);
assert.deepEqual(ids('["o3", "gpt-5-nano"]'), ["o3", "gpt-5-nano"]);
assert.deepEqual(ids('    "client.chat(model=\\"o3\\")\\n",'), ["o3"]);   // .ipynb JSON
assert.equal(scanText("a.py", '\n\nx = "o3"')[0].line, 3);
assert.deepEqual(ids('if lower.startsWith("o3") || low.hasPrefix("o3")'), []);  // family prefix check
assert.deepEqual(ids('description="o3 is a well-rounded model"'), []);        // prose
assert.deepEqual(cfg("x.yml", "model: gpt-5 # default"), ["gpt-5"]);
assert.deepEqual(ids("model=`gpt-5`"), ["gpt-5"]);

assert.ok(scannable("src/app.ts") && scannable(".env.example") && scannable("cfg/app.yaml"));
assert.ok(!scannable("node_modules/a/b.js") && !scannable("package-lock.json") && !scannable("README.md"));
assert.equal(daysLeft("2026-12-11", new Date("2026-12-05T10:00:00Z")), 6);
console.log("rules ok");

// Other providers (providers.js, generated from checked providers/*.json)
import { RULES, describe } from "./rules.js";
const one = src => scanText("x.py", src)[0];
assert.equal(one('model="claude-sonnet-4-5"').provider, "Anthropic");
assert.equal(one('model="claude-sonnet-4-5"').tier, "breaks");                 // retired 30 Nov 2026
assert.match(describe(one('model="claude-sonnet-4-5"'), new Date("2026-12-05")), /shut down .* calls fail now/);
assert.equal(one('model="claude-opus-4-5"').tier, "upcoming");                 // 22 Jan 2027
assert.equal(one('model: "gemini-4-argon"').tier, "reroute");                 // auto-routes, no error
assert.match(describe(one('model: "gemini-4-argon"'), new Date("2026-12-05")), /will silently route .* gemini-4-carbon/);
assert.equal(one('m = "grok-3"').tier, "reroute");
assert.equal(one('m = "grok-build-0.1"').tier, "breaks");
assert.equal(one('m = "codestral-2508"').effect, "either");
assert.deepEqual(ids('m = "claude-sonnet-5-5"'), []);                          // replacement is not flagged
// A replacement must never itself be a retired ID, or fix.mjs would swap one dead model for another.
for (const r of RULES.values()) if (r.replacement) assert.ok(RULES.get(r.replacement)?.provider !== r.provider || RULES.get(r.replacement).tier === "alias", `${r.id} -> ${r.replacement} is itself retired`);
assert.equal(RULES.get("gemini-2.0-flash").replacement, "gemini-4-hydrogen");  // via gemini-3.6-flash
assert.equal(RULES.get("gemini-2.0-flash").listed, "gemini-3.6-flash");
assert.equal(RULES.get("grok-code-fast-1").replacement, null);                // its target died with no successor
assert.equal(RULES.get("grok-code-fast-1").manual, true);
console.log("providers ok");

// Non-model checks (checks.js)
const at = (path, src) => scanText(path, src).map(h => `${h.category}|${h.id}|${h.tier}`);
const W = ".github/workflows/ci.yml";
assert.deepEqual(at(W, "    runs-on: ubuntu-20.04"), ["GitHub Actions|runs-on: ubuntu-20.04|breaks"]);
assert.deepEqual(at(W, "      - uses: actions/upload-artifact@v3"), ["GitHub Actions|actions/upload-artifact@v3|breaks"]);
assert.deepEqual(at(W, "      - uses: actions/upload-artifact@v4"), []);
assert.deepEqual(at(W, "      - uses: actions/upload-artifact@v3.1.2"), ["GitHub Actions|actions/upload-artifact@v3|breaks"]);
assert.deepEqual(at(W, "          node-version: 16"), ["Runtimes|Node.js 16|eol"]);
assert.deepEqual(at(W, "          node-version: 26"), []);
assert.deepEqual(at("Dockerfile", "FROM python:3.8-slim AS base"), ["Runtimes|Python 3.8|eol"]);
assert.deepEqual(at("Dockerfile", "FROM node:26-alpine"), []);
assert.deepEqual(at(".nvmrc", "v14.21.3"), ["Runtimes|Node.js 14|eol"]);
assert.deepEqual(at("serverless.yml", "  runtime: nodejs18.x"), ["Cloud runtimes|nodejs18.x|eol"]);
assert.deepEqual(at("app.py", "runs-on: ubuntu-20.04"), []);                  // workflow rules only in workflows
assert.ok(scannable("Dockerfile") && scannable(".nvmrc") && scannable("infra/main.tf") && scannable(".github/workflows/x.yml"));
console.log("checks ok");

// Platforms (Bedrock, Azure, routers) and removed APIs
assert.equal(one('modelId: "anthropic.claude-3-haiku-20240307-v1:0"').provider, "Amazon Bedrock");
assert.equal(one('modelId: "anthropic.claude-3-haiku-20240307-v1:0"').tier, "eol");             // region-dependent: warn only
assert.match(describe(one('modelId: "anthropic.claude-3-haiku-20240307-v1:0"')), /at least one AWS region/);
assert.equal(one('id = "us.anthropic.claude-3-haiku-20240307-v1:0"').provider, "Amazon Bedrock");   // cross-region profile
assert.equal(one('model="claude-sonnet-4-5"').provider, "Anthropic");                             // direct list wins over Vertex/Foundry
const az = RULES.get("codex-mini");
assert.equal(az.provider, "Azure OpenAI");
assert.deepEqual(ids('m = "codex-mini"'), []);                                  // not an Azure file
assert.equal(scanText("x.py", 'client = AzureOpenAI()\nm = "codex-mini"')[0]?.provider, "Azure OpenAI");
assert.equal(az.tier, "eol"); assert.match(describe(az), /through Azure|through Google Vertex/);
const fld = (path, src) => scanText(path, src).filter(h => h.category === "Removed APIs").map(h => h.tier);
assert.deepEqual(fld("a.py", "import openai\nr = openai.ChatCompletion.create(model=m)"), ["eol"]);
assert.deepEqual(fld("a.py", "import stripe\nend = subscription.current_period_end"), ["eol"]);
assert.deepEqual(fld("a.py", "end = subscription.current_period_end"), []);                     // not a Stripe file
assert.deepEqual(fld("a.js", "const slack = new WebClient(t);\nawait slack.files.upload({ file })"), ["breaks"]);
assert.deepEqual(fld("a.js", "gtag('config', 'UA-12345678-1')"), ["breaks"]);
console.log("platforms + removed APIs ok");

// Precision rules (eval-after/ACCURACY-AFTER.md). tier "listed" = shown, never counted.
const T = (path, src) => scanText(path, src).map(h => `${h.id}:${h.tier}${h.listedWhy ? `(${h.listedWhy})` : ""}`);
const L = (path, src, n) => scanText(path, src).filter(h => h.line === n).map(h => `${h.id}:${h.tier}${h.listedWhy ? `(${h.listedWhy})` : ""}`);
// Must still flag: shapes of real lines confirmed live on 5 Dec 2026.
assert.deepEqual(T("src/GisooConfig.php", "            model: $model ?? Utility::readEnvironment('GISOO_MODEL', 'gpt-5-mini'),"), ["gpt-5-mini:breaks"]);
assert.deepEqual(T("x.rb", "  chat do\n    provider :openai\n    model \"gpt-5\"\n    quiet!\n  end"), ["gpt-5:breaks"]);
assert.deepEqual(L("Helpers.cs", 'model = model switch\n{\n    null => "gpt-5.6-terra",\n    "latest-fast" => "gpt-5.6-terra",\n    "latest-smart" => "o3",\n    "other" => "gpt-5",\n    "cheap" => "gpt-5-mini",\n    _ => model,\n};', 5), ["o3:breaks"]); // value after =>, not a key
assert.deepEqual(L("init.go", 'func defaultInitModelName(provider string) string {\n\tswitch strings.ToLower(provider) {\n\tcase "openai":\n\t\treturn "gpt-5-mini"\n\tcase "anthropic":\n\t\treturn "claude-sonnet-4-5"\n\tcase "gemini":\n\t\treturn "gemini-2.0-flash"\n\t}\n}', 4), ["gpt-5-mini:breaks"]);
assert.deepEqual(L("src/llm.js", "const P = {\n\topenai: {\n\t\tname: 'OpenAI', model: 'gpt-5-mini', envKey: 'K',\n\t},\n\tanthropic: { name: 'A', model: 'claude-sonnet-4-5' },\n\tgoogle: { name: 'G', model: 'gemini-2.0-flash' },\n};", 3), ["gpt-5-mini:breaks"]);
assert.deepEqual(T("config.yaml", 'fallback_model: "o3"\ncheap_model: "gpt-5-mini"\nfuture_model: "gpt-5.1"'), ["o3:breaks", "gpt-5-mini:breaks", "gpt-5.1:upcoming"]);

// COMMENT: comment lines, trailing comments, block comments, JSDoc, docstrings, notebook comments
assert.deepEqual(T("a.py", '# llm = ChatOpenAI(model="gpt-5")\nx = 1  # was "o3"'), []);
assert.deepEqual(T("a.ts", '// m = "gpt-5"\n/* "o3" */ const a = 1;\n/**\n * e.g. "gpt-5-mini"\n */\nconst u = "https://x.dev/a"; // "o3"'), []);
assert.deepEqual(T("a.py", 'def f():\n    """Use "gpt-5" or\n    {\'model\': \'o3\'}"""\n    return 1'), []);
assert.deepEqual(T("a.ipynb", '    "# client.chat(model=\\"o3\\")\\n",'), []);
assert.deepEqual(at(W, "  #  runs-on: ubuntu-20.04\n  # - uses: actions/upload-artifact@v3"), []);
// ... but strings that merely contain # or // still count, and value triple-strings are not docstrings
assert.deepEqual(T("a.py", 'm = "gpt-5"  # default'), ["gpt-5:breaks"]);
assert.deepEqual(T("a.ts", 'fetch("https://api.openai.com/v1", { model: "o3" }) // call'), ["o3:breaks"]);
assert.deepEqual(T("a.py", 'body = """{"model": "gpt-5"}"""'), ["gpt-5:breaks"]);
assert.deepEqual(T("a.py", 'r = client.create(\n    input="""\n# heading\nmodel "o3"\n""",\n    model="gpt-5")'), ["o3:breaks", "gpt-5:breaks"]);
assert.deepEqual(at(W, "    runs-on: ubuntu-20.04 # old runner"), ["GitHub Actions|runs-on: ubuntu-20.04|breaks"]);
// KEY: dict / object / hash keys; ternaries are not keys
assert.deepEqual(T("a.py", 'P = {"gpt-5": {"input": 1.25}}\nQ = {\'o3\': 2}'), []);
assert.deepEqual(T("a.php", "$p = ['o3' => 1, \"gpt-5\" => 2];"), []);
assert.deepEqual(T("a.ts", 'const m = big ? "gpt-5" : "gpt-5-mini";'), ["gpt-5:breaks", "gpt-5-mini:breaks"]);
assert.deepEqual(T("a.php", "$m = ['latest-smart' => 'o3'];"), ["o3:breaks"]);
// CMP: comparisons and case labels test a name, they do not choose one
assert.deepEqual(T("a.ts", 'if (m === "o3" || "gpt-5" == m || m != "gpt-5-mini") {}\nswitch (m) { case "o3": break; }'), []);
assert.deepEqual(T("a.rb", 'case m\nwhen "gpt-5" then 1\nend'), []);
assert.deepEqual(T("a.py", 'm = "o3" if fast else "gpt-5"'), ["o3:breaks", "gpt-5:breaks"]);
// META: display / metadata fields down-tier, unless the object sits under a model key (ARM, Azure)
assert.deepEqual(T("a.ts", "{ id: 'openai/o9', name: 'o3', replacement: \"gpt-5\" }"), ["o3:listed(metadata)", "gpt-5:listed(metadata)"]);
assert.deepEqual(T("main.json", '{"model": {"format": "OpenAI", "name": "gpt-5-mini", "version": "2025-08-07"}}'), ["gpt-5-mini:breaks"]);
assert.deepEqual(T("a.py", 'self.name = "o3"\nmodel_name = "gpt-5"'), ["o3:breaks", "gpt-5:breaks"]);
assert.deepEqual(T("models.rs", 'ModelSpec {\n    name: "gemini-2.0-flash".into(),\n    display_name: "Gemini 2.0 Flash".into(),\n}'), ["gemini-2.0-flash:breaks"]); // has its own display field, so name is the ID
// UNQUOTED_CODE: the unquoted value branch is for config files only
assert.deepEqual(T("cli.ts", "  OpenAI:     gpt-5, gpt-5-mini, o3"), []);
assert.deepEqual(T("package.json", '    "evalGpt": "yarn eval -- --model=gpt-5-mini --prompt=x",'), ["gpt-5-mini:breaks"]); // a CLI flag is a call
assert.deepEqual(T("run.py", 'subprocess.run("agent --model=o3 --fast", shell=True)'), ["o3:breaks"]);
assert.deepEqual(T("Dockerfile", "ENV OPENAI_MODEL=o3"), ["o3:breaks"]);
assert.deepEqual(T(".env.example", "MODEL=gpt-5 # default"), ["gpt-5:breaks"]);
// PREFIX: a bracket that also holds "gpt-"-style prefixes, or a startswith((...)) tuple
assert.deepEqual(T("a.py", '    (("gpt-", "chatgpt-", "o1", "o3"), "openai"),\nif m.startswith(("o1", "o3")): pass'), []);
assert.deepEqual(T("a.py", 'args = ["--model", "o3"]'), ["o3:breaks"]);
// CATALOGUE: 3+ model IDs in one literal with no model/default/fallback/deployment key
assert.deepEqual(T("a.py", 'AVAILABLE = [\n    "gpt-5",\n    "o3",\n    "gpt-6.2-sol",\n]'), ["gpt-5:listed(catalogue)", "o3:listed(catalogue)"]);
assert.deepEqual(T("a.ts", "export const M = [{ id: 'gemini-2.0-flash', name: 'A' }, { id: 'gemini-9-x', name: 'B' }, { id: 'gpt-6-luna', name: 'C' }];"), ["gemini-2.0-flash:listed(catalogue)"]);
assert.deepEqual(T("a.ts", "type M =\n  | 'gpt-5'\n  | 'o3'\n  | 'gpt-6-luna';"), ["gpt-5:listed(catalogue)", "o3:listed(catalogue)"]);
assert.deepEqual(T("a.py", 'class M(str, enum.Enum):\n    A = "gpt-5"\n    B = "o3"\n    C = "gpt-6-luna"'), ["gpt-5:listed(catalogue)", "o3:listed(catalogue)"]);
assert.deepEqual(T("a.py", 'LABELS = {"GPT 5": "gpt-5", "o three": "o3", "Luna": "gpt-6-luna"}'), ["gpt-5:listed(catalogue)", "o3:listed(catalogue)"]);
// ... not when a key names the model used, the list is looped over, it is an alias map, or code
assert.deepEqual(T("a.py", 'cfg = {"default": "gpt-5", "options": ["gpt-6-luna", "gpt-6.2-sol"], "x": "o3"}'), ["gpt-5:breaks", "o3:breaks"]);
assert.deepEqual(T("a.py", 'router = Router(fallbacks=["gpt-5", "o3", "gpt-5-mini"])'), ["gpt-5:breaks", "o3:breaks", "gpt-5-mini:breaks"]);
assert.deepEqual(T("a.py", 'for m in ["gpt-5", "o3", "gpt-5-mini"]:\n    client.create(model=m)'), ["gpt-5:breaks", "o3:breaks", "gpt-5-mini:breaks"]);
assert.deepEqual(T("a.js", '["gpt-5", "o3", "gpt-5-mini"].forEach(m => call(m));'), ["gpt-5:breaks", "o3:breaks", "gpt-5-mini:breaks"]);
assert.deepEqual(T("a.ts", "const ALIASES = { sonnet: 'claude-sonnet-4-5', fast: 'gpt-5-mini', smart: 'o3' };"), ["claude-sonnet-4-5:breaks", "gpt-5-mini:breaks", "o3:breaks"]);
// model name -> snapshot resolution maps send the value (found in real repos: model_map[model] -> client)
assert.deepEqual(T("a.py", "model_map = {\n    'gpt-4o': 'gpt-4o-2024-08-06',\n    'gpt-4o-mini': 'gpt-4o-mini-2024-07-18',\n    'gpt-4.1': 'gpt-4.1-2025-04-14',\n}"), ["gpt-4o-2024-08-06:upcoming", "gpt-4o-mini-2024-07-18:upcoming", "gpt-4.1-2025-04-14:upcoming"]);
assert.deepEqual(T("a.ts", "const M = { anthropic: {\n  'claude-4.5-sonnet': 'claude-sonnet-4-5',\n  'claude-4.1-opus': 'claude-opus-4-1-20250805',\n  'claude-4-sonnet': 'claude-sonnet-4-20250514',\n} };"), ["claude-sonnet-4-5:breaks", "claude-opus-4-1-20250805:breaks", "claude-sonnet-4-20250514:breaks"]);
assert.deepEqual(T("a.ts", 'function pick(k) {\n  if (k === "a") return "gpt-5";\n  if (k === "b") return "o3";\n  return "gpt-5-mini";\n}'), ["gpt-5:breaks", "o3:breaks", "gpt-5-mini:breaks"]);
assert.deepEqual(T("a.py", 'a = client.create(model="gpt-5")\nb = client.create(model="o3")\nc = client.create(model="gpt-5-mini")'), ["gpt-5:breaks", "o3:breaks", "gpt-5-mini:breaks"]);
assert.deepEqual(T("a.py", 'models = ["gpt-5", "o3", "gpt-5-mini"]'), ["gpt-5:listed(catalogue)", "o3:listed(catalogue)", "gpt-5-mini:listed(catalogue)"]); // a variable name is not a key
assert.deepEqual(T("a.ts", '["o3", "gpt-5-nano"]'), ["o3:breaks", "gpt-5-nano:breaks"]);   // two IDs are not a catalogue
// TESTFILE: model IDs in test files are listed, never counted; other checks are unchanged
assert.deepEqual(T("src/a.spec.ts", 'expect(m).toBe("gpt-5")'), ["gpt-5:listed(test file)"]);
assert.deepEqual(T("tests/test_app.py", 'MODEL = "o3"'), ["o3:listed(test file)"]);
assert.deepEqual(T("pkg/x_test.go", 'm := "gpt-5"'), ["gpt-5:listed(test file)"]);
assert.deepEqual(T("core/test/models/llm_test.ts", "model: 'gpt-5',"), ["gpt-5:listed(test file)"]);
assert.deepEqual(T("src/__tests__/a.js", 'm = "gpt-5"'), ["gpt-5:listed(test file)"]);
assert.deepEqual(T("src/testing.ts", 'm = "gpt-5"'), ["gpt-5:breaks"]);
assert.deepEqual(T("src/contest/x.ts", 'm = "gpt-5"'), ["gpt-5:breaks"]);
// VERTEX: the @YYYYMMDD snapshot form is reported under the base ID, as a manual migration
assert.deepEqual(T("a.ts", "const m = { sonnet: 'claude-sonnet-4-5@20250929' };"), ["claude-sonnet-4-5:breaks"]);
assert.equal(scanText("a.ts", "m = 'claude-sonnet-4-5@20250929'")[0].manual, true);
// FILES_SHAPE, STRIPE_GET, NESTED_RUNTIME, gemini-1.5
assert.deepEqual(fld("a.py", 'import slack\nr = self.client.api_call(\n    "files.upload", channels=c, file=b\n)'), ["breaks"]);
assert.deepEqual(fld("a.py", '"""The legacy files.upload endpoint is retired."""\nimport slack\nM = [\'files.upload\', \'chat.postMessage\']\nclient.files_upload_v2(file=b)'), []);
assert.deepEqual(fld("a.py", 'import stripe\nend = subscription.get("current_period_end")'), ["eol"]);
assert.deepEqual(at("serverless.yml", "custom:\n  runtime:\n    defaultLambda: 'nodejs16.x'"), ["Cloud runtimes|nodejs16.x|eol"]);
assert.deepEqual(at("template.yaml", "    Metadata:\n      BuildMethod: python3.8\n  F:\n    Properties:\n      Runtime: python3.8"), ["Cloud runtimes|python3.8|eol"]);
assert.deepEqual(T("app.py", 'm = genai.GenerativeModel(model_name="gemini-1.5-pro")'), ["gemini-1.5-pro:breaks"]);
console.log("precision rules ok");
