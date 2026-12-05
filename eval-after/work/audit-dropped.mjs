// Audit: hits outside test-like paths that went from a tier to no hit, excluding lines that are plainly a
// comment, a quoted key or a comparison. node eval-after/work/audit-dropped.mjs <realrepos jsonl>
import { readFileSync } from "node:fs";
const R = readFileSync(process.argv[2] ?? "eval-after/work/realrepos.jsonl", "utf8").trim().split("\n").map(JSON.parse);
const TESTISH = /(^|\/)(__tests__|__mocks__|__cassettes__|__snapshots__|tests?|spec|e2e|test-data|fixtures?)\/|[._-](spec|test)\.|(^|\/)test_|_test\./;
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const rows = R.flatMap(r => r.hits.filter(h => h.before && !h.after && !TESTISH.test(h.path)).map(h => ({ repo: r.repo, ...h })));
const odd = rows.filter(h => {
  const s = h.snippet, q = `["'\`]${esc(h.id)}(@\\d{8})?["'\`]`;
  return h.category === "AI models" && !/^(#|\/\/|\/\*|\*|<!--)/.test(s) && !new RegExp(`${q}\\s*(:|=>)`).test(s) && !new RegExp(`(case\\s+|when\\s+|[!=]==?\\s*)${q}|${q}\\s*[!=]==?`).test(s);
});
console.log(rows.length, "dropped outside tests;", odd.length, "model hits not plainly comment/key/comparison");
for (const h of odd) console.log(h.repo.split("/")[1], `${h.path.slice(-60)}:${h.line}`, h.id, h.before, "|", h.snippet.slice(0, 120));
const nm = rows.filter(h => h.category !== "AI models");
console.log("non-model dropped:", nm.length);
for (const h of nm) console.log(" ", h.repo.split("/")[1], `${h.path.slice(-50)}:${h.line}`, h.id.slice(0, 40), "|", h.snippet.slice(0, 100));
