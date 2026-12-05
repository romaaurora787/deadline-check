// Same as specfaro-scan/eval/run.mjs, pointed at THIS folder's rules.js and the ORIGINAL cached
// files and blind labels (read-only). node eval-after/run.mjs -> eval-after/accuracy-results-after.jsonl
// flagged: a counted hit (tier breaks/upcoming/eol/alias/reroute) on the line, same matching as before.
// flagged_any: any hit including tier "listed" (shown under "Also listed", never counted).
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { scanText } from "../rules.js";

const ORIG = "../specfaro-scan";
const read = f => readFileSync(join(ORIG, f), "utf8").trim().split("\n").map(JSON.parse);
const sample = new Map(read("eval/work/sample.jsonl").map(r => [`${r.repo}|${r.path}|${r.line}`, r]));
const before = new Map(read("eval/accuracy-results.jsonl").map(r => [`${r.repo}|${r.path}|${r.line}`, r]));
const CAT = { 5: "GitHub Actions", 6: "Runtimes", 7: "Cloud runtimes", 8: "Removed APIs" };
const out = [];
for (const lab of read("eval/accuracy-labels.jsonl")) {
  const k = `${lab.repo}|${lab.path}|${lab.line}`, s = sample.get(k), b = before.get(k);
  const hits = scanText(s.path, readFileSync(join(ORIG, s.raw), "utf8")).filter(h => h.line === lab.line);
  const want = s.matchId ?? s.term;
  const match = h => CAT[s.stratum] ? h.category === CAT[s.stratum] : h.id === want || h.id.endsWith("." + want); // us./eu. Bedrock profiles
  const hit = hits.find(h => match(h) && h.tier !== "listed"), any = hit ?? hits.find(match);
  out.push({ ...lab, flagged: !!hit, tier: hit?.tier ?? null, flagged_any: !!any, tier_any: any?.tier ?? null, listed_why: any?.listedWhy ?? null,
    hit_id: any?.id ?? null, before_flagged: b.flagged, before_tier: b.tier, snippet: s.text.slice(0, 160), html_url: s.html_url, raw: s.raw });
}
writeFileSync("eval-after/accuracy-results-after.jsonl", out.map(o => JSON.stringify(o)).join("\n") + "\n");
console.log(out.length, "rows");
