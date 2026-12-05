#!/usr/bin/env node
// deadline-check scanner. Used by action.yml (node $GITHUB_ACTION_PATH/scan.mjs)
// and locally: node scan.mjs [dir] [--json]
import { readdirSync, readFileSync, statSync, appendFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { pathToFileURL } from "node:url";
import { scannable, scanText, daysLeft, SOURCE, SKIP_DIRS } from "./rules.js";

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

function message(h) {
  if (h.tier === "alias")
    return `${h.id} is not on OpenAI's list, check which snapshot it points to. Source: ${SOURCE}`;
  return `${h.id} is shut down by OpenAI on ${h.date} (${daysLeft(h.date)} days). Replace with ${h.replacement}. Source: ${SOURCE}`;
}

function summary(hits) {
  const md = ["## deadline-check", "", `OpenAI shuts down gpt-5 and o3 in ${daysLeft("2026-12-11")} days.`, ""];
  if (hits.length) {
    md.push("| File | Line | Model | Tier | Shut down | Replace with |", "|---|---|---|---|---|---|");
    for (const h of hits)
      md.push(`| ${h.path} | ${h.line} | \`${h.id}\` | ${h.tier} | ${h.date ?? "—"} | ${h.replacement} |`);
  } else {
    md.push("No retiring OpenAI model IDs found.");
  }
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
      console.log(`::${h.tier === "breaks" ? "error" : "warning"} file=${h.path},line=${h.line}::${message(h)}`);
    const c = t => hits.filter(h => h.tier === t).length;
    console.log(`${hits.length} hit(s): ${c("breaks")} breaks, ${c("upcoming")} upcoming, ${c("alias")} alias`);
  }

  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary(hits));

  if (failOn === "breaks" && hits.some(h => h.tier === "breaks")) process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
