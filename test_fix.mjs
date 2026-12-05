// Run: node test_fix.mjs — self-check for fix.mjs on a temp copy of fixtures/.
import assert from "node:assert/strict";
import { mkdtempSync, cpSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import { scanText } from "./rules.js";

const dir = join(mkdtempSync(join(tmpdir(), "fix-")), "fixtures");
cpSync("fixtures", dir, { recursive: true });
writeFileSync(join(dir, "manual.py"), 'm = "gpt-5-pro"\n');

const out = execFileSync(process.execPath, ["fix.mjs", dir], { encoding: "utf8" });

const broken = readFileSync(join(dir, "broken.py"), "utf8");
assert.ok(broken.includes('model="gpt-6.2-sol"'), "gpt-5 not replaced");
assert.deepEqual(scanText("broken.py", broken).filter(h => h.tier === "breaks" && !h.manual), [],
  "a non-manual breaks hit survived the rewrite");

const up = readFileSync(join(dir, "upcoming.py"), "utf8");
assert.ok(up.includes('"gpt-5.1"'), "upcoming fixture must be untouched");

const man = readFileSync(join(dir, "manual.py"), "utf8");
assert.ok(man.includes('"gpt-5-pro"'), "manual fixture must be untouched");

const clean = readFileSync(join(dir, "clean.py"), "utf8");
assert.ok(clean.includes('"gpt-6.2-sol"'));

assert.ok(out.includes("| File | Line | Was | Now |"), "missing rewrite table");
assert.ok(out.includes("gpt-5-pro"), "manual hit not listed");
assert.ok(out.includes("needs a manual migration to the Responses API"));
assert.ok(out.includes("It does not prove the new model behaves the same; please run your own tests or evals before merging."));
assert.ok(out.includes("Hits before:") && out.includes("Hits after:"), "missing before/after counts");

// Prevalence-study crashes: removed APIs and replacements retiring on another platform the file names go to a human.
const d2 = mkdtempSync(join(tmpdir(), "fix2-"));
writeFileSync(join(d2, "chat.py"), 'from groq import Groq\nfrom together import Together\nMODEL = "llama-3.3-70b-versatile"\n');
writeFileSync(join(d2, "asst.py"), 'import openai\nclient.beta.assistants.create(model="gpt-6.2-sol")\n');
const out2 = execFileSync("node", ["fix.mjs", d2], { encoding: "utf8" });
assert.ok(readFileSync(join(d2, "chat.py"), "utf8").includes('"llama-3.3-70b-versatile"'), "cross-platform chain left alone");
assert.ok(out2.includes("is retiring too (Together AI)") && out2.includes("Assistants API shut down"));

console.log("fix ok");
