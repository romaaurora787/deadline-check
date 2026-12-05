// Draw 20 hits whose tier changed outside test-like paths from realrepos.jsonl by a stable hash, and fetch
// +/-12 lines of context for each at the scanned commit (gh api, read-only) into ctx-changed-nontest.txt.
import { readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";

const R = readFileSync("eval-after/work/realrepos.jsonl", "utf8").trim().split("\n").map(JSON.parse);
// Second sample: only changes outside test-like paths, where a wrong down-tier would cost recall.
const TESTISH = /(^|\/)(__tests__|__mocks__|__cassettes__|__snapshots__|tests?|spec|e2e|test-data|fixtures?)\/|[._-](spec|test)\.|(^|\/)test_|_test\./;
const SEED = "sample-changed-nontest";
const pool = R.flatMap(r => (r.hits ?? []).filter(h => h.before !== h.after && h.why !== "test file" && !TESTISH.test(h.path)).map(h => ({ repo: r.repo, head: r.head, ...h })));
// Stable pick: the N changed hits with the smallest hash of repo|path|line|id, so a re-run keeps the same sample
// wherever those hits still changed.
const hash = x => { let h = 2166136261; for (const c of x) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h; };
const pick = pool.map((h, i) => [hash(SEED + h.repo + "|" + h.path + "|" + h.line + "|" + h.id), i]).sort((a, b) => a[0] - b[0]).slice(0, 20).map(x => x[1]);
const files = new Map(), out = [];
for (const [n, i] of pick.entries()) {
  const h = pool[i], k = `${h.repo}|${h.head}|${h.path}`;
  if (!files.has(k)) files.set(k, Buffer.from(execFileSync("gh", ["api", `repos/${h.repo}/contents/${h.path.split("/").map(encodeURIComponent).join("/")}?ref=${h.head}`, "--jq", ".content"], { encoding: "utf8", maxBuffer: 1 << 26 }), "base64").toString("utf8").split("\n"));
  const L = files.get(k);
  out.push(`### ${n + 1}. ${h.repo} ${h.path}:${h.line} ${h.id} ${h.before} -> ${h.after}${h.why ? ` (${h.why})` : ""}`,
    ...L.slice(Math.max(0, h.line - 13), h.line + 12).map((l, j) => `${Math.max(0, h.line - 13) + j + 1 === h.line ? ">" : " "}${Math.max(0, h.line - 13) + j + 1}: ${l.slice(0, 200)}`), "");
}
writeFileSync("eval-after/work/sample-changed-nontest.json", JSON.stringify(pick.map(i => { const h = pool[i]; return { repo: h.repo, path: h.path, line: h.line, id: h.id, before: h.before, after: h.after, why: h.why }; }), null, 1));
writeFileSync("eval-after/work/ctx-changed-nontest.txt", out.join("\n"));
console.log(pool.length, "changed hits; sampled 20 (non-test)");
