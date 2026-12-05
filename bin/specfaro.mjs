#!/usr/bin/env node
// specfaro — deadline-check CLI.
//   specfaro scan [dir] [--json] [--fail-on breaks|retiring|never]
//   specfaro check <model-id>
//   specfaro deadlines [--days N]
//   specfaro notify --webhook URL [--days N] [--dir D]
import { RULES, describe, daysLeft, dys } from "../rules.js";
import { collectHits } from "../scan.mjs";
import { rows } from "../rows.js";

let costChange = () => null;
try { ({ costChange } = await import("../cost.mjs")); } catch { /* prices not shipped */ }

const args = process.argv.slice(2);
const cmd = args.shift();
const flag = n => { const i = args.indexOf(n); return i < 0 ? undefined : args[i + 1]; };
const has = n => args.includes(n);
const pos = () => args.find(a => !a.startsWith("--") && args[args.indexOf(a) - 1]?.startsWith("--") === false);

// first positional arg (value not consumed by a --flag)
const positional = () => {
  const takesValue = new Set(["--days", "--fail-on", "--webhook", "--dir"]);
  for (let i = 0; i < args.length; i++) {
    if (args[i].startsWith("--")) { if (takesValue.has(args[i])) i++; continue; }
    return args[i];
  }
};

const costLine = c => c ? `  cost: input $${c.from.in} -> $${c.to.in} (${fmtPct(c.pctIn)}), output $${c.from.out} -> $${c.to.out} (${fmtPct(c.pctOut)}) per 1M tokens (${c.source})` : null;
const fmtPct = p => `${p > 0 ? "+" : ""}${p}%`;

const deadlines = (days, provider) => {
  const p = provider?.toLowerCase();
  return rows.filter(r => r.days != null && r.days >= 0 && r.days <= days && (!p || r.who.toLowerCase().includes(p)));
};

const usage = () => {
  console.error(`usage:
  specfaro scan [dir] [--json] [--fail-on breaks|retiring|never]
  specfaro check <model-id>
  specfaro deadlines [--days N]
  specfaro notify --webhook URL [--days N] [--dir D]`);
  process.exit(2);
};

if (cmd === "scan") {
  const dir = positional() ?? ".";
  const failOn = flag("--fail-on") ?? "breaks";
  const hits = collectHits(dir);
  hits.sort((a, b) => a.path.localeCompare(b.path) || a.line - b.line);
  if (has("--json")) {
    console.log(JSON.stringify(hits.map(h => ({ ...h, cost: costChange(h.id, h.replacement) ?? undefined })), null, 2));
  } else {
    for (const h of hits) {
      console.log(`${h.path}:${h.line} [${h.tier}] ${describe(h)} Source: ${h.source}`);
      const c = costLine(costChange(h.id, h.replacement));
      if (c) console.log(c);
    }
    const c = t => hits.filter(h => h.tier === t).length;
    console.log(`${hits.length} hit(s): ${c("breaks")} breaks, ${c("upcoming")} upcoming, ${c("reroute")} reroute, ${c("eol")} end-of-life, ${c("alias")} alias, ${c("listed")} listed (not counted)`);
  }
  const counted = h => h.tier !== "listed" && h.tier !== "alias";
  if (failOn === "breaks" && hits.some(h => h.tier === "breaks")) process.exitCode = 1;
  else if (failOn === "retiring" && hits.some(counted)) process.exitCode = 1;
  else if (!["breaks", "retiring", "never"].includes(failOn)) { console.error(`unknown --fail-on: ${failOn}`); process.exitCode = 2; }
} else if (cmd === "check") {
  const id = positional();
  if (!id) usage();
  const r = RULES.get(id);
  if (!r) { console.log(`${id} is not on any deprecation list we track.`); process.exit(0); }
  console.log(describe(r));
  console.log(`  provider: ${r.provider}  tier: ${r.tier}  date: ${r.date ?? "—"}${r.date ? ` (${dys(daysLeft(r.date))} left)` : ""}`);
  if (r.replacement) console.log(`  replace with: ${r.replacement}`);
  console.log(`  source: ${r.source}`);
  const c = costLine(costChange(r.id, r.replacement));
  if (c) console.log(c);
} else if (cmd === "deadlines") {
  const days = Number(flag("--days") ?? 90);
  for (const r of deadlines(days))
    console.log(`${r.date}  ${dys(r.days).padStart(9)}  [${r.cat}] ${r.who} — ${r.what}: ${r.happens}${r.replacement ? ` (use ${r.replacement})` : ""}  ${r.source}`);
} else if (cmd === "notify") {
  const url = flag("--webhook");
  if (!url) usage();
  const days = Number(flag("--days") ?? 30);
  const dir = flag("--dir");
  let text;
  if (dir) {
    const hits = collectHits(dir).filter(h => h.tier !== "listed");
    text = `deadline-check: ${hits.length} finding(s) in ${dir}\n` + hits.slice(0, 20).map(h => `• ${h.path}:${h.line} — ${describe(h)}`).join("\n");
  } else {
    const dl = deadlines(days);
    text = `deadline-check: ${dl.length} deadline(s) in the next ${days} days\n` + dl.slice(0, 20).map(r => `• ${r.date} (${dys(r.days)}): ${r.who} ${r.what} — ${r.happens}`).join("\n");
  }
  const host = new URL(url).hostname;
  const body = host === "hooks.slack.com" ? { text }
    : host.endsWith("discord.com") || host.endsWith("discordapp.com") ? { content: text }
    : { text, source: "specfaro" };
  const res = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  console.log(`notify: ${res.status} ${res.statusText}`);
  if (!res.ok) process.exitCode = 1;
} else usage();
