// Quick tally of eval-after/accuracy-results-after.jsonl: before/after, regressions, remaining errors.
import { readFileSync } from "node:fs";
const R = readFileSync("eval-after/accuracy-results-after.jsonl", "utf8").trim().split("\n").map(JSON.parse);
const t = (rows, f) => { let TP = 0, FP = 0, FN = 0; for (const r of rows) { if (r.label === "unsure") continue; const L = r.label === "live", F = f(r); if (L && F) TP++; else if (!L && F) FP++; else if (L && !F) FN++; } return { TP, FP, FN, P: (TP / (TP + FP)).toFixed(3), R: (TP / (TP + FN)).toFixed(3) }; };
console.log("before", t(R, r => r.before_flagged));
console.log("after strict", t(R, r => r.flagged));
console.log("after any", t(R, r => r.flagged_any));
const L = r => r.label === "live";
for (const r of R) if (r.label !== "unsure" && L(r) && r.before_flagged && !r.flagged) console.log("REGRESS", r.stratum, r.repo, r.path, r.line, r.tier_any, r.listed_why, "|", r.snippet);
for (const r of R) {
  if (r.label === "unsure") continue;
  if (!L(r) && r.flagged) console.log("FP", r.stratum, r.repo, r.path, r.line, r.tier, "|", r.snippet.slice(0, 110));
  if (L(r) && !r.flagged) console.log("FN", r.stratum, r.repo, r.path, r.line, r.tier_any, "|", r.snippet.slice(0, 110));
}
