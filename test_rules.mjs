// Run: node test_rules.mjs
import assert from "node:assert/strict";
import { scanText, scannable, daysLeft } from "./rules.js";

const ids = src => scanText("x.py", src).map(h => h.id);

assert.deepEqual(ids('client.responses.create(model="gpt-5", input=x)'), ["gpt-5"]);
assert.deepEqual(ids("model: gpt-5-mini"), ["gpt-5-mini"]);                // YAML
assert.deepEqual(ids("OPENAI_MODEL=o3"), ["o3"]);                          // env
assert.deepEqual(ids('m = "gpt-5.1"'), ["gpt-5.1"]);                       // not gpt-5
assert.equal(scanText("x", 'm = "gpt-5.1"')[0].tier, "upcoming");
assert.deepEqual(ids('m = "gpt-5-2025-08-07"'), ["gpt-5-2025-08-07"]);
assert.deepEqual(ids('m = "gpt-6.2-sol"'), []);                            // replacement
assert.deepEqual(ids('m = "openai/gpt-5"'), []);                           // router prefix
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
