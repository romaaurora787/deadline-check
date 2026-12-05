// Every deadline we track, one row each: { cat, who, what, date, days, when, happens, replacement, source }.
// Shared by deadlines.html and the Specfaro site (deadlines section, folders, "closing soon" rail).
import { RULES } from "./rules.js?v=1205mq";
import { DATA } from "./checks-data.js?v=1205mq";
import * as checks from "./checks.js?v=1205mq";
const EOL = checks.EOL_NAME ?? { nodejs: "Node.js", python: "Python", ruby: "Ruby", php: "PHP", go: "Go", dotnet: ".NET" };
const eolCategory = checks.eolCategory ?? (() => "Runtimes"); // ponytail: guards against a stale cached checks.js

export const TODAY = new Date().toISOString().slice(0, 10);
export const days = d => Math.ceil((Date.parse(d + "T00:00:00Z") - Date.parse(TODAY + "T00:00:00Z")) / 864e5);
export const fmt = d => new Date(d + "T00:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
export const host = u => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return u; } };
export const CATS = ["AI models", "Runtimes", "Packages", "Frameworks", "Base images", "GitHub Actions", "Cloud runtimes", "Removed APIs"];

// Extra search words for runtime/package rows: product id, npm package names and squashed forms,
// so "node16", "nodejs 16", "py3.8", "golang", "@angular/core 20" all find their row.
const PKGS = {}; for (const [pkg, [prod]] of Object.entries(checks.NPM ?? {})) (PKGS[prod] ??= []).push(pkg);
const SYN = { nodejs: "node", python: "py", go: "golang", dotnet: "net", "tailwind-css": "tailwind", emberjs: "ember", "react-native": "reactnative", nextjs: "next" };
const eolAlias = (p, cycle) => [p, ...(PKGS[p] ?? []), SYN[p], ...[p, SYN[p]].filter(Boolean).map(x => x + cycle)].join(" ");

const flat = s => s.toLowerCase().replace(/[^a-z0-9]+/g, "");
export const rows = [];
const add = r => rows.push(r);
const MODEL_EFFECT = { fails: "calls fail", reroutes: "silently rerouted to another model", either: "calls fail or are rerouted" };
for (const r of RULES.values()) {
  if (r.tier === "alias" || r.copy) continue;
  add({ cat: "AI models", who: r.provider, what: r.id, date: r.date, replacement: r.replacement ?? "",
    happens: r.regional ? "retired in at least one AWS region (dates vary by region)" : r.via ? `retires on ${r.provider} (direct calls unaffected)` : MODEL_EFFECT[r.effect] ?? "calls fail", source: r.source });
}
for (const [p, cycles] of Object.entries(DATA.eol))
  for (const [cycle, eol] of cycles)
    add({ cat: eolCategory(p), who: EOL[p] ?? p, what: `${EOL[p] ?? p} ${cycle}`, date: eol, happens: "end of life: no more security fixes", replacement: "", source: `https://endoflife.date/${p}`, alias: eolAlias(p, cycle) });
for (const a of DATA.actions) add({ cat: "GitHub Actions", who: "GitHub", what: `${a.uses}@${a.versions.join(", ")}`, date: a.date, happens: a.effect === "fails" ? "jobs using it fail" : "deprecated", replacement: a.replacement ? `${a.uses}@${a.replacement}` : "", source: a.source });
for (const x of DATA.runners) add({ cat: "GitHub Actions", who: "GitHub", what: `runs-on: ${x.label}`, date: x.date, happens: x.effect === "fails" ? "jobs never start" : "deprecated", replacement: x.replacement ?? "", source: x.source });
for (const x of DATA.node) add({ cat: "GitHub Actions", who: "GitHub", what: `using: ${x.runtime}`, date: x.date, happens: x.effect === "fails" ? "actions stop running" : "forced onto a newer Node", replacement: x.replacement ?? "", source: x.source });
const CLOUD = { "aws-lambda": "AWS Lambda", "gcp-functions": "Google Cloud Functions", "azure-functions": "Azure Functions" };
for (const c of DATA.cloud) add({ cat: "Cloud runtimes", who: CLOUD[c.platform] ?? c.platform, what: c.id, date: c.block_update || c.block_create || c.deprecated,
  happens: c.block_update ? "updates to functions blocked" : c.block_create ? "new functions blocked" : "deprecated, no security patches", replacement: c.replacement ?? "", source: c.source });
const FWN = { django: "Django", rails: "Rails", "spring-boot": "Spring Boot", angular: "Angular" };
const FWA = { angular: "@angular/core", "spring-boot": "springboot spring-boot-starter-parent" }; // search words, like eolAlias
for (const f of DATA.frameworks ?? []) add({ cat: "Frameworks", who: FWN[f.product] ?? f.product, what: `${FWN[f.product] ?? f.product} ${f.id}`, alias: `${f.product} ${FWA[f.product] ?? ""}`, date: f.eol,
  happens: "end of open-source support (paid support may exist)", replacement: f.replacement ?? "", source: f.source });
for (const l of DATA.libraries ?? []) add({ cat: "Frameworks", who: "AWS", what: l.name, date: l.eol,
  happens: "end of support: no more updates or security fixes", replacement: l.replacement ?? "", source: l.source });
const DIST = { debian: "Debian", ubuntu: "Ubuntu", alpine: "Alpine Linux", amazonlinux: "Amazon Linux", centos: "CentOS" };
const imgWhat = i => i.distro === "debian" ? `Debian ${i.version} (${i.id})` : i.distro === "ubuntu" ? `Ubuntu ${i.id}`
  : i.distro === "alpine" ? `Alpine ${i.id.replace(/^v/, "")}` : i.distro === "centos" ? "CentOS Linux 7" : i.id.replace(/\b\w/g, c => c.toUpperCase());
for (const i of DATA.images ?? []) add({ cat: "Base images", who: DIST[i.distro] ?? i.distro, what: imgWhat(i), date: i.eol,
  happens: "end of life: no more free security fixes", replacement: i.replacement ?? "", source: i.source });
const JDKV = { temurin: "Eclipse Temurin", "microsoft-openjdk": "Microsoft Build of OpenJDK", "oracle-jdk": "Oracle JDK" };
const JDKW = { temurin: "Temurin", "microsoft-openjdk": "Microsoft OpenJDK", "oracle-jdk": "Oracle JDK" };
for (const j of DATA.jdks ?? []) add({ cat: "Runtimes", who: JDKV[j.vendor] ?? j.vendor, what: `${JDKW[j.vendor] ?? j.vendor} ${j.id}`, date: j.eol,
  happens: j.vendor === "oracle-jdk" ? "Premier Support ended (Extended Support is paid)" : "end of support", replacement: j.replacement ?? "", source: j.source });
for (const k of DATA.k8s ?? []) add({ cat: "Removed APIs", who: "Kubernetes", what: `${k.id} ${k.kinds.join("/")}`, date: k.removed,
  happens: `not served since Kubernetes ${k.removed_in}`, replacement: k.replacement ?? "", source: k.source });
for (const f of DATA.fields) add({ cat: "Removed APIs", who: f.api, what: f.name, date: f.date,
  happens: f.kind === "shutdown" ? "calls fail" : `breaks when you upgrade to ${f.since}`, replacement: f.replacement ?? "", source: f.source });

// When-bucket for each row, used by the tag, the stat tiles and the "When" filter.
for (const r of rows) {
  r.days = r.date ? days(r.date) : null;
  r.when = r.date == null ? "upgrade" : r.days < 0 ? "passed" : r.days <= 30 ? "soon" : r.days <= 183 ? "near" : "later";
  const d = r.date ? new Date(r.date + "T00:00:00Z") : null;
  r.text = [r.cat, r.who, r.what, r.happens, r.replacement, r.alias, host(r.source), r.date ?? "upgrade no date",
    d && fmt(r.date), d && d.toLocaleDateString("en-GB", { month: "long", timeZone: "UTC" })].filter(Boolean).join(" ").toLowerCase();
  r.flat = flat(r.text);
}

// Search used by deadlines.html and the site's deadlines section: every word must match, either as typed
// or with punctuation squashed ("gpt5" finds gpt-5, "node 18" and "node18" find Node.js 18).
// Exact and prefix matches on the ID come first, then the usual soonest-first order.
export function search(list, q) {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return list;
  const hits = list.filter(r => words.every(w => r.text.includes(w) || (flat(w) && r.flat.includes(flat(w)))));
  const fq = flat(q), score = r => { const w = r.what.toLowerCase(), f = flat(w);
    return (f === fq ? 0 : f.startsWith(fq) ? 100 : 200) - words.filter(x => w.includes(x) || (flat(x) && f.includes(flat(x)))).length; };
  return hits.map((r, i) => [score(r), i, r]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => x[2]);
}
// Upcoming first (soonest at the top), then ones already passed (most recent first), then undated.
const rank = r => r.date == null ? [2, ""] : r.days >= 0 ? [0, r.date] : [1, String(-r.days).padStart(6, "0")];
rows.sort((a, b) => { const [x, dx] = rank(a), [y, dy] = rank(b); return x - y || dx.localeCompare(dy) || a.what.localeCompare(b.what); });
