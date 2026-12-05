#!/usr/bin/env node
// deadline-check scanner. Used by action.yml (node $GITHUB_ACTION_PATH/scan.mjs)
// and locally: node scan.mjs [dir] [--json]
import { readdirSync, readFileSync, statSync, appendFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { pathToFileURL } from "node:url";
import { scannable, scanText, daysLeft, describe, SKIP_DIRS } from "./rules.js";
import { costChange } from "./cost.mjs";

const MAX_BYTES = 1024 * 1024; // skip files over 1 MB

// Walk dir, return hits[] from scanText. Paths are relative to dir, "/" separated.
export function collectHits(dir) {
  const hits = [];
  const walk = d => {
    for (const e of readdirSync(d, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const p = join(d, e.name);
      const rel = relative(dir, p).split(sep).join("/");
      if (e.isDirectory()) {
        if (!SKIP_DIRS.test(rel + "/")) walk(p);
      } else if (e.isFile() && scannable(rel) && statSync(p).size <= MAX_BYTES) {
        hits.push(...scanText(rel, readFileSync(p, "utf8")));
      }
    }
  };
  walk(dir);
  return hits;
}

const message = h => `${describe(h)} Source: ${h.source}`;

const fmtCost = c => c ? `$${c.from.in}/$${c.from.out} → $${c.to.in}/$${c.to.out} per 1M` : "";
const table = (hits, tier) => {
  const cost = hits.some(h => costChange(h.id, h.replacement));
  const md = cost
    ? ["| File | Line | Provider | Model | Tier | Date | Replace with | Cost change |", "|---|---|---|---|---|---|---|---|"]
    : ["| File | Line | Provider | Model | Tier | Date | Replace with |", "|---|---|---|---|---|---|---|"];
  for (const h of hits)
    md.push(`| ${h.path} | ${h.line} | ${h.provider} | \`${h.id}\` | ${tier(h)} | ${h.date ?? "—"} | ${h.replacement ?? "see source"} |${cost ? ` ${fmtCost(costChange(h.id, h.replacement))} |` : ""}`);
  return md;
};

function summary(hits) {
  const md = ["## deadline-check", "", `OpenAI shuts down gpt-5 and o3 in ${daysLeft("2026-12-11")} days. Also checks Anthropic, Google, Mistral, xAI and Cohere.`, ""];
  const counted = hits.filter(h => h.tier !== "listed"), listed = hits.filter(h => h.tier === "listed");
  if (counted.length) md.push(...table(counted, h => h.tier));
  else md.push("No retired or retiring model IDs found.");
  if (listed.length)
    md.push("", `<details><summary>Also listed (catalogues, not calls): ${listed.length}</summary>`, "", ...table(listed, h => `listed (${h.listedWhy})`), "</details>");
  return md.join("\n") + "\n";
}

function main() {
  const args = process.argv.slice(2);
  const json = args.includes("--json");
  const dir = args.find(a => !a.startsWith("--")) || process.env.GITHUB_WORKSPACE || ".";
  const failOn = process.env.INPUT_FAIL_ON || "breaks";

  const hits = collectHits(dir);
  hits.sort((a, b) => a.path.localeCompare(b.path) || a.line - b.line);

  if (json) {
    console.log(JSON.stringify(hits, null, 2));
  } else {
    for (const h of hits)
      console.log(`::${h.tier === "breaks" ? "error" : h.tier === "listed" ? "notice" : "warning"} file=${h.path},line=${h.line}::${message(h)}`);
    const c = t => hits.filter(h => h.tier === t).length;
    console.log(`${hits.length} hit(s): ${c("breaks")} breaks, ${c("upcoming")} upcoming, ${c("reroute")} reroute, ${c("eol")} end-of-life, ${c("alias")} alias, ${c("listed")} listed (not counted)`);
  }

  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary(hits));

  if (failOn === "breaks" && hits.some(h => h.tier === "breaks")) process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
