// Real-repo check: the 25 repos with the most "breaks" hits in specfaro-scan/eval/prevalence-results.jsonl.
// Each is shallow-cloned into eval-after/work/repos/, scanned by the scanner BEFORE this branch
// (commit dfd7e13, extracted to eval-after/work/before/) and AFTER (this folder), then deleted.
// Both scanners read the same checkout, so differences are the rules only.
// node eval-after/realrepos.mjs -> eval-after/work/realrepos.jsonl (one row per repo, every hit with both tiers)
import { readFileSync, writeFileSync, appendFileSync, existsSync, rmSync, chmodSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { collectHits as after } from "../scan.mjs";
import { collectHits as before } from "./work/before/scan.mjs";

const top = JSON.parse(readFileSync("eval-after/work/top25.json", "utf8"));
const OUT = "eval-after/work/realrepos.jsonl";
const done = new Set(existsSync(OUT) ? readFileSync(OUT, "utf8").trim().split("\n").filter(Boolean).map(l => JSON.parse(l).repo) : []);
const writable = d => { for (const e of readdirSync(d)) { const p = join(d, e); try { chmodSync(p, 0o666); } catch {} if (statSync(p).isDirectory()) writable(p); } };
const key = h => `${h.path}|${h.line}|${h.category ?? "AI models"}|${h.id}`;

for (const t of top) {
  if (done.has(t.repo)) continue;
  const dir = join("eval-after/work/repos", t.repo.replace("/", "__"));
  const c = spawnSync("git", ["-c", "core.longpaths=true", "clone", "--quiet", "--depth", "1", "--filter=blob:limit=1m", `https://github.com/${t.repo}.git`, dir], { encoding: "utf8", timeout: 900000 });
  const row = { repo: t.repo, prevalence_breaks: t.breaks, clone_status: c.status, clone_err: (c.stderr || "").trim().split("\n").at(-1)?.slice(0, 200) || null };
  if (existsSync(join(dir, ".git"))) {
    row.head = spawnSync("git", ["-C", dir, "rev-parse", "HEAD"], { encoding: "utf8" }).stdout.trim();
    const B = new Map(before(dir).map(h => [key(h), h])), A = new Map(after(dir).map(h => [key(h), h]));
    row.hits = [...new Set([...B.keys(), ...A.keys()])].map(k => {
      const b = B.get(k), a = A.get(k), h = a ?? b;
      return { path: h.path, line: h.line, category: h.category ?? "AI models", id: h.id, before: b?.tier ?? null, after: a?.tier ?? null, why: a?.listedWhy ?? null, snippet: h.snippet };
    });
    const n = (side, tier) => row.hits.filter(h => h[side] === tier).length;
    Object.assign(row, { breaks_before: n("before", "breaks"), breaks_after: n("after", "breaks"), counted_before: row.hits.filter(h => h.before).length,
      counted_after: row.hits.filter(h => h.after && h.after !== "listed").length, listed_after: n("after", "listed"), dropped: row.hits.filter(h => h.before && !h.after).length, new_after: row.hits.filter(h => !h.before && h.after).length });
  }
  try { writable(dir); rmSync(dir, { recursive: true, force: true, maxRetries: 5 }); } catch (e) { row.rm_error = e.message; }
  appendFileSync(OUT, JSON.stringify(row) + "\n");
  console.log(t.repo, row.breaks_before, "->", row.breaks_after, row.rm_error ?? "");
}
