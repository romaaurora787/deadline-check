// eval-coverage/eval.mjs — real-repo coverage eval. Phases: search -> clone+scan -> report.
// Usage: node eval-coverage/eval.mjs [search|run|report|all]
import { execFileSync, execSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { scannable, SKIP_DIRS, SKIP_FILES } from "../rules.js";
import { CHECK_FILES } from "../checks.js";

const ROOT = new URL("..", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
const EV = join(ROOT, "eval-coverage"), WORK = join(EV, "work"), BASE = join(EV, "base"), RES = join(EV, "repos");
mkdirSync(WORK, { recursive: true }); mkdirSync(RES, { recursive: true });
const CACHE_FILE = join(EV, "search-cache.json"), LOG = join(EV, "eval-log.md");
const cache = existsSync(CACHE_FILE) ? JSON.parse(readFileSync(CACHE_FILE, "utf8")) : {};
const saveCache = () => writeFileSync(CACHE_FILE, JSON.stringify(cache, null, 2));
const log = s => { console.log(s); writeFileSync(LOG, (existsSync(LOG) ? readFileSync(LOG, "utf8") : "") + s + "\n"); };
const T0 = Date.now();
const sleep = ms => new Promise(r => setTimeout(r, ms));

const FAMILIES = {
  dotnet: { queries: ['"<TargetFramework>net6.0</TargetFramework>" extension:csproj', '"FROM mcr.microsoft.com/dotnet/sdk:6.0" filename:Dockerfile', '"dotnet-version: 6.0" path:.github/workflows'] },
  go: { queries: ['"go 1.22" filename:go.mod', '"go-version: 1.21" path:.github/workflows', '"toolchain go1.23" filename:go.mod'] },
  aws: { queries: ['"\\"aws-sdk\\":" filename:package.json', '"require(\'aws-sdk\')" language:JavaScript'] },
  runners: { queries: ['"runs-on: ubuntu-18.04" path:.github/workflows', '"runs-on: macos-11" path:.github/workflows', '"runs-on: windows-2016" path:.github/workflows'] },
  docker: { queries: ['"FROM debian:bullseye" filename:Dockerfile', '"FROM ubuntu:20.04" filename:Dockerfile', '"FROM node" "bullseye" filename:Dockerfile', '"FROM amazonlinux:2" filename:Dockerfile'] },
  k8s: { queries: ['"apiVersion: extensions/v1beta1" "kind: Ingress" language:YAML', '"apiVersion: policy/v1beta1" language:YAML', '"apiVersion: batch/v1beta1" language:YAML'] },
  frameworks: { queries: ['"\\"@angular/core\\": \\"^19" filename:package.json', '"Django==4.2" filename:requirements.txt', '"spring-boot-starter-parent" "3.5" filename:pom.xml', '"rails (8.0" filename:Gemfile.lock'] },
  decl: { queries: ['"\\"node\\": \\"18.x\\"" filename:package.json', 'NODE_VERSION filename:netlify.toml', '"\\"php\\": \\"^7.4\\"" filename:composer.json', '"ruby \\"2.7" filename:Gemfile'] },
  maps: { queries: ['"google.maps.visualization.HeatmapLayer"', '"google.maps.drawing.DrawingManager"', '"google.maps.KmlLayer"'] },
  java: { queries: ['"FROM eclipse-temurin:24" filename:Dockerfile', '"container-registry.oracle.com/java/jdk" filename:Dockerfile', '"-oracle" filename:.sdkmanrc'] },
};

const SKIP_PATH = /(^|\/)(node_modules|vendor|third_party)\//;

// ---- search ----
async function search() {
  for (const [fam, f] of Object.entries(FAMILIES)) {
    f.items = [];
    for (const q of f.queries) {
      if (!(q in cache)) {
        await sleep(7100);
        try {
          const out = execFileSync("gh", ["api", "-X", "GET", "search/code", "-f", `q=${q}`, "-f", "per_page=30"], { encoding: "utf8", timeout: 60000 });
          cache[q] = JSON.parse(out);
          log(`search ok: ${q} (${cache[q].items?.length ?? 0} items)`);
        } catch (e) {
          log(`search FAILED: ${q} — ${String(e.stderr ?? e.message).slice(0, 300)}`);
          cache[q] = { error: String(e.stderr ?? e.message).slice(0, 300), items: [] };
        }
        saveCache();
      }
      const res = cache[q];
      f.items.push((res.items ?? []).filter(i => !i.repository?.fork && !SKIP_PATH.test(i.path))
        .map(i => ({ repo: i.repository.full_name, path: i.path, q })));
    }
  }
  return FAMILIES;
}

// ---- clone + scan ----
const repoDir = full => join(WORK, full.replace("/", "__"));
function clone(full) {
  const dir = repoDir(full);
  if (existsSync(dir)) return { ok: true, dir, cached: true };
  try {
    execFileSync("git", ["clone", "--depth", "1", `https://github.com/${full}`, dir], { timeout: 120000, stdio: "pipe" });
  } catch (e) { return { ok: false, err: `clone failed: ${String(e.message).slice(0, 200)}` }; }
  const mb = +execFileSync("du", ["-sm", dir], { encoding: "utf8" }).split("\t")[0];
  if (mb > 1536) { rmSync(dir, { recursive: true, force: true }); return { ok: false, err: `too big (${mb} MB)` }; }
  return { ok: true, dir };
}
const hitKey = h => `${h.path}|${h.line}|${h.category}|${h.id}`;
function scan(dir, scanner) {
  // scan.mjs exits 1 when it finds "breaks" hits — that is a valid scan, not a failure.
  try {
    const out = execFileSync("node", [scanner, dir, "--json"], { encoding: "utf8", timeout: 300000, maxBuffer: 64 * 1024 * 1024, env: { ...process.env, INPUT_FAIL_ON: "never" } });
    return JSON.parse(out);
  } catch (e) {
    try { return JSON.parse(e.stdout); } catch { return { error: String(e.message).slice(0, 300), hits: [] }; }
  }
}
function family(h) {
  if (h.provider === ".NET") return "dotnet";
  if (h.provider === "Go") return "go";
  if (h.id === "aws-sdk (v2)") return "aws";
  if (h.category === "GitHub Actions" && /^runs-on: (ubuntu-18\.04|macos-10\.15|windows-2016|macos-11)$/.test(h.id)) return "runners";
  if (h.category === "Base images") return "docker";
  if (h.provider === "Kubernetes") return "k8s";
  if (h.category === "Frameworks" && /^(Django|Rails|Spring Boot|Angular)$/.test(h.provider)) return "frameworks";
  if (h.category === "Runtimes" && /^(Node\.js|PHP|Ruby)$/.test(h.provider)) return "decl";
  if (h.provider === "Google Maps") return "maps";
  if (/^(Eclipse Temurin|Microsoft Build of OpenJDK|Oracle JDK)$/.test(h.provider)) return "java";
  return "other";
}
function rankStats(dir) {
  const files = [], rank = CHECK_FILES.slice(0, 1).concat(CHECK_FILES.slice(2));
  const walk = d => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      const p = join(d, e.name), rel = p.slice(dir.length + 1).replace(/\\/g, "/");
      if (e.isDirectory()) { if (!SKIP_DIRS.test(rel + "/")) walk(p); }
      else if (e.isFile() && !SKIP_FILES.test(rel) && scannable(rel)) files.push(rel);
    }
  };
  walk(dir);
  return { scannable: files.length, ranked: files.filter(f => rank.some(r => r.test(f))).length };
}
function diffRepo(full) {
  const resFile = join(RES, full.replace("/", "__") + ".json");
  if (existsSync(resFile)) return JSON.parse(readFileSync(resFile, "utf8"));
  const c = clone(full);
  if (!c.ok) return { repo: full, skipped: c.err };
  const dir = c.dir;
  const base = scan(dir, join(BASE, "scan.mjs")), nu = scan(dir, join(ROOT, "scan.mjs"));
  if (base.error || nu.error) return { repo: full, skipped: `scan error base=${base.error} new=${nu.error}` };
  const baseKeys = new Set(base.map(hitKey));
  const nuHits = nu.map(h => ({ ...h, family: family(h) }));
  const result = { repo: full, dir, newHits: nuHits.filter(h => !baseKeys.has(hitKey(h))), baseCount: base.length, newCount: nu.length, ...rankStats(dir) };
  writeFileSync(resFile, JSON.stringify(result));
  return result;
}

// ---- run ----
async function run() {
  await search();
  const used = new Set(), picked = {};
  for (const [fam, f] of Object.entries(FAMILIES)) {
    picked[fam] = [];
    const merged = [];
    for (let i = 0; merged.length < 500; i++) {
      let any = false;
      for (const items of f.items) if (items[i]) { merged.push(items[i]); any = true; }
      if (!any) break;
    }
    for (const it of merged) {
      if (picked[fam].length >= 5) break;
      if (used.has(it.repo)) continue;
      log(`${fam}: trying ${it.repo} (via ${it.q})`);
      const r = diffRepo(it.repo);
      if (r.skipped) { log(`${fam}: SKIP ${it.repo}: ${r.skipped}`); continue; }
      used.add(it.repo); picked[fam].push({ repo: it.repo, q: it.q, ...r });
      log(`${fam}: cloned ${it.repo} — ${r.newHits.length} new hits`);
    }
    f.repos = picked[fam];
  }
  // prevalence: keep going down the list until 10 repos clone successfully; retry failures once
  const prevLines = readFileSync(join(ROOT, "..", "specfaro-scan", "eval", "prevalence-results.jsonl"), "utf8").trim().split("\n");
  const prev = [];
  for (const l of prevLines) {
    if (prev.filter(r => !r.skipped).length >= 10) break;
    const full = JSON.parse(l).repo;
    log(`prevalence: trying ${full}`);
    let r = diffRepo(full);
    if (r.skipped) { // retry once: drop any partial clone and try again
      rmSync(repoDir(full), { recursive: true, force: true });
      log(`prevalence: retry ${full}`);
      r = diffRepo(full);
    }
    if (r.skipped) { log(`prevalence: SKIP ${full}: ${r.skipped}`); prev.push({ repo: full, skipped: r.skipped }); continue; }
    prev.push(r); log(`prevalence: cloned ${full} — ${r.newHits.length} new hits`);
  }
  writeFileSync(join(RES, "picked.json"), JSON.stringify({ picked, prev }, null, 2));
  return { picked, prev };
}

// ---- report ----
const mulberry = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const sample = (arr, n) => { const r = mulberry(42), a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a.slice(0, n); };
const ctx = (dir, h) => {
  try {
    const lines = readFileSync(join(dir, h.path), "utf8").split("\n");
    const lo = Math.max(0, h.line - 4), hi = Math.min(lines.length, h.line + 3);
    return lines.slice(lo, hi).map((l, i) => `${lo + i + 1 === h.line ? ">>" : "  "} ${lo + i + 1}: ${l}`).join("\n");
  } catch { return "(context unavailable)"; }
};
const item = (h, dir) => `- \`${h.repo ?? ""}:${h.path}:${h.line}\` — ${h.id} [${h.tier}]\n  ${h.message ?? ""}\n\n\`\`\`\n${ctx(dir, h)}\n\`\`\`\n`;
function report() {
  const { picked, prev } = JSON.parse(readFileSync(join(RES, "picked.json"), "utf8"));
  const byFam = {}, incidental = {};
  for (const [fam, repos] of Object.entries(picked)) {
    for (const r of repos) for (const h of r.newHits) {
      const bucket = h.family === fam ? fam : (incidental[h.family] ??= { hits: [], where: fam });
      (h.family === fam ? (byFam[fam] ??= []) : incidental[h.family].hits).push({ ...h, repo: r.repo, dir: r.dir });
    }
  }
  const famFiles = {};
  for (const fam of Object.keys(FAMILIES)) {
    const hits = byFam[fam] ?? [], shown = hits.length <= 15 ? hits : sample(hits, 15);
    let md = `# Coverage eval — ${fam}\n\n`;
    md += `Repos: ${picked[fam].map(r => `${r.repo} (via \`${r.q}\`)`).join(", ")}\n\n`;
    md += `New hits in this family: ${hits.length}${hits.length > 15 ? ` (showing seeded random sample of 15, seed=42)` : ""}\n\n`;
    md += shown.map(h => item(h, h.dir)).join("\n");
    famFiles[fam] = md;
  }
  for (const [fam, inc] of Object.entries(incidental)) {
    famFiles[fam] = (famFiles[fam] ?? `# Coverage eval — ${fam}\n\n`) + `\n## Found incidentally (in ${inc.where} repos)\n\n` + inc.hits.map(h => item(h, h.dir)).join("\n");
  }
  for (const [fam, md] of Object.entries(famFiles)) writeFileSync(join(EV, `hits-${fam}.md`), md);
  let p = "# Coverage eval — prevalence re-run\n\n";
  for (const r of prev) {
    if (r.skipped) { p += `## ${r.repo}\n\nSKIPPED: ${r.skipped}\n\n`; continue; }
    const counts = {};
    for (const h of r.newHits) counts[h.family] = (counts[h.family] ?? 0) + 1;
    p += `## ${r.repo}\n\nNew hits by family: ${JSON.stringify(counts)} (base ${r.baseCount} -> new ${r.newCount})\n\n`;
    const shown = r.newHits.length <= 15 ? r.newHits : sample(r.newHits, 15);
    if (r.newHits.length > 15) p += `(random sample of 15, seed=42)\n\n`;
    p += shown.map(h => item(h, r.dir)).join("\n");
  }
  writeFileSync(join(EV, "hits-prevalence.md"), p);
  const results = { generated: new Date().toISOString(), wallSeconds: Math.round((Date.now() - T0) / 1000), families: {}, prevalence: {}, others: [] };
  for (const [fam, repos] of Object.entries(picked)) {
    const hits = (byFam[fam] ?? []);
    results.families[fam] = { repos: repos.map(r => ({ repo: r.repo, via: r.q, newHits: r.newHits.filter(h => h.family === fam).length, base: r.baseCount, nu: r.newCount, rankedFirst: r.ranked, scannable: r.scannable })),
      queries: FAMILIES[fam].queries, newHits: hits.length,
      byTier: Object.fromEntries([...new Set(hits.map(h => h.tier))].map(t => [t, hits.filter(h => h.tier === t).length])),
      byId: Object.fromEntries([...new Set(hits.map(h => h.id))].map(i => [i, hits.filter(h => h.id === i).length])) };
  }
  for (const r of prev) {
    if (r.skipped) { results.prevalence[r.repo] = { skipped: r.skipped }; continue; }
    const counts = {}; for (const h of r.newHits) counts[h.family] = (counts[h.family] ?? 0) + 1;
    results.prevalence[r.repo] = { byFamily: counts, newHits: r.newHits.length, rankedFirst: r.ranked, scannable: r.scannable };
  }
  for (const repos of Object.values(picked)) for (const r of repos) for (const h of r.newHits) if (h.family === "other") results.others.push({ repo: r.repo, hit: h });
  writeFileSync(join(EV, "results.json"), JSON.stringify(results, null, 2));
  log(`done in ${results.wallSeconds}s`);
}

const phase = process.argv[2] ?? "all";
if (phase === "search") await search();
else if (phase === "run") await run();
else if (phase === "report") report();
else { await run(); report(); }
