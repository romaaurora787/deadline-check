// Run: node test_cli.mjs — specfaro CLI, feeds and cost smoke test.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { costChange } from "./cost.mjs";

const run = (a, opts = {}) => {
  try { return { out: execFileSync(process.execPath, ["bin/specfaro.mjs", ...a], { encoding: "utf8" }), code: 0 }; }
  catch (e) { return { out: (e.stdout ?? "") + (e.stderr ?? ""), code: e.status }; }
};

// scan finds the fixture hits and fails on breaks by default.
const s = run(["scan", "fixtures"]);
assert.equal(s.code, 1, "scan fixtures/ should exit 1 (breaks found)");
assert.ok(s.out.includes("gpt-5"), "scan output missing gpt-5");

const sj = run(["scan", "fixtures", "--json"]);
assert.equal(sj.code, 1);
const hits = JSON.parse(sj.out);
assert.ok(hits.some(h => h.id === "gpt-5" && h.tier === "breaks"));

const sn = run(["scan", "fixtures", "--fail-on", "never"]);
assert.equal(sn.code, 0, "--fail-on never should exit 0");

// check prints the replacement and source.
const c = run(["check", "gpt-5-mini"]);
assert.equal(c.code, 0);
assert.ok(c.out.includes("gpt-6.1-terra"), "check missing replacement");
assert.ok(c.out.includes("openai.com"), "check missing source");

const cu = run(["check", "not-a-model"]);
assert.equal(cu.code, 0);
assert.ok(cu.out.includes("not on any deprecation list"));

// deadlines lists upcoming rows.
const d = run(["deadlines", "--days", "30"]);
assert.ok(d.out.includes("gpt-5"), "deadlines missing gpt-5");

// feeds were generated and mention the retiring models.
const feed = JSON.parse(readFileSync("feeds/deadlines.json", "utf8"));
assert.ok(feed.some(r => r.what === "gpt-5" && r.date === "2026-12-11"));
assert.ok(readFileSync("feeds/deadlines.rss", "utf8").includes("gpt-5-mini"));
assert.ok(readFileSync("feeds/deadlines.ics", "utf8").includes("BEGIN:VEVENT"));

// costChange returns either a priced change or null — never invented data.
const cc = costChange("gpt-5-mini", "gpt-6.1-terra");
assert.ok(cc === null || (cc.from && cc.to && cc.source), "bad costChange shape");

console.log("test_cli ok");
