// Run: node test_rules.mjs
import assert from "node:assert/strict";
import { scanText, scannable, daysLeft } from "./rules.js";

const ids = src => scanText("x.py", src).map(h => h.id);
const one0 = src => scanText("x.py", src)[0];

assert.deepEqual(ids('client.responses.create(model="gpt-5", input=x)'), ["gpt-5"]);
assert.deepEqual(ids("model: gpt-5-mini"), ["gpt-5-mini"]);                // YAML
assert.deepEqual(ids("OPENAI_MODEL=o3"), ["o3"]);                          // env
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
assert.deepEqual(ids("model: gpt-5 # default"), ["gpt-5"]);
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
assert.equal(one('model: gemini-4-argon').tier, "reroute");                   // auto-routes, no error
assert.match(describe(one('model: gemini-4-argon'), new Date("2026-12-05")), /will silently route .* gemini-4-carbon/);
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
