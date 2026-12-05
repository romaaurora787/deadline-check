#!/usr/bin/env node
// node fix.mjs <dir> — rewrite retired (tier "breaks", manual: false) model IDs in
// place and print a markdown PR body. manual: true hits are listed, never touched.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { scanText, matcher, SOURCE, RULES } from "./rules.js";
import { collectHits } from "./scan.mjs";

// Same rule as the scanner, restricted to one ID.
const boundary = id => matcher([id.replace(/[.]/g, "\\.")]);

export function fix(dir) {
  const before = collectHits(dir);
  const changes = [];
  // Only model IDs are rewritten; removed APIs (Assistants API etc.) always need a human.
  const auto = h => h.tier === "breaks" && !h.manual && h.category === "AI models";
  const manual = before.filter(h => h.tier === "breaks" && !auto(h));
  const left = new Set(); // lines deliberately left alone, so the sanity check below skips them

  const byFile = new Map();
  for (const h of before) {
    if (!auto(h)) continue;
    if (!byFile.has(h.path)) byFile.set(h.path, []);
    byFile.get(h.path).push(h);
  }

  for (const [rel, hits] of byFile) {
    const file = join(dir, rel);
    const lines = readFileSync(file, "utf8").split("\n");
    for (const h of hits) {
      const oldLine = lines[h.line - 1];
      // A Vertex snapshot ("id@20250929") needs the replacement's own snapshot date: left for a human.
      const newLine = oldLine.replace(boundary(h.id), m => /@\d{8}$/.test(m) ? m : m.replace(h.id, h.replacement));
      if (newLine === oldLine) continue;
      // The replacement can be retired on another platform the same file names (Groq's
      // openai/gpt-oss-120b retires on Together AI): leave that line for a human.
      if (scanText(rel, lines.with(h.line - 1, newLine).join("\n")).some(x => x.line === h.line && x.tier === "breaks" && x.id === h.replacement)) {
        manual.push({ ...h, note: `suggested \`${h.replacement}\` is retiring too (${RULES.get(h.replacement)?.provider ?? "another platform"})` });
        left.add(`${rel}:${h.line}:${h.id}`);
        continue;
      }
      lines[h.line - 1] = newLine;
      changes.push({ path: h.path, line: h.line, id: h.id, replacement: h.replacement, source: h.source });
    }
    writeFileSync(file, lines.join("\n"));
  }

  // Sanity: re-scan rewritten files, confirm no non-manual breaks hit survives.
  for (const [rel] of byFile) {
    const leftover = scanText(rel, readFileSync(join(dir, rel), "utf8"))
      .filter(h => auto(h) && !left.has(`${rel}:${h.line}:${h.id}`));
    if (leftover.length) throw new Error(`still hits after fix in ${rel}: ${JSON.stringify(leftover)}`);
  }

  return { before, after: collectHits(dir), changes, manual };
}

const counts = hits => {
  const c = t => hits.filter(h => h.tier === t).length;
  return `${hits.length} (${c("breaks")} breaks, ${c("upcoming")} upcoming, ${c("reroute")} reroute, ${c("alias")} alias, ${c("listed")} listed)`;
};

export function prBody({ before, after, changes, manual }) {
  const md = [
    "## deadline-check auto-fix", "",
    `Replaced retired model IDs with the replacements their providers recommend. Sources: ${[...new Set(changes.map(c => c.source))].join(", ") || SOURCE}`, "",
    `- Hits before: **${counts(before)}**`,
    `- Hits after: **${counts(after)}**`, "",
  ];
  if (changes.length) {
    md.push("### Rewritten", "", "| File | Line | Was | Now |", "|---|---|---|---|");
    for (const c of changes) md.push(`| ${c.path} | ${c.line} | \`${c.id}\` | \`${c.replacement}\` |`);
    md.push("");
  }
  if (manual.length) {
    md.push("### Needs a human", "", "| File | Line | What | Note |", "|---|---|---|---|");
    for (const h of manual)
      md.push(`| ${h.path} | ${h.line} | \`${h.id}\` | ${h.note ?? (h.category !== "AI models" ? h.message : h.provider === "OpenAI" ? "needs a manual migration to the Responses API" : "no single replacement, see the provider's page")} |`);
    md.push("");
  }
  md.push((manual.length ? "This proves no retired model IDs remain apart from the ones listed under Needs a human." : "This proves no retired model IDs remain.")
    + " It does not prove the new model behaves the same; please run your own tests or evals before merging.");
  return md.join("\n") + "\n";
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const dir = process.argv[2];
  if (!dir) {
    console.error("usage: node fix.mjs <dir>");
    process.exit(2);
  }
  process.stdout.write(prBody(fix(dir)));
}
