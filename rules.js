// Specfaro deadline rules. OpenAI model shutdowns below are copied verbatim from
// https://developers.openai.com/api/docs/deprecations (checked 5 Dec 2026, 10:00 UK).
// Shared by the scan page (browser) and the GitHub Action (node scan.mjs).

import { EXTRA } from "./providers.js?v=1205mq";
import { checkLine, CHECK_FILES } from "./checks.js?v=1205mq";

export const SOURCE = "https://developers.openai.com/api/docs/deprecations";

// [shutdown date, model IDs, recommended replacement, manual?]
const TABLE = [
  ["2026-12-11", ["gpt-5", "gpt-5-2025-08-07"], "gpt-6.2-sol"],
  ["2026-12-11", ["gpt-5-mini", "gpt-5-mini-2025-08-07"], "gpt-6.1-terra"],
  ["2026-12-11", ["gpt-5-nano", "gpt-5-nano-2025-08-07"], "gpt-6-luna"],
  ["2026-12-11", ["gpt-5-pro", "gpt-5-pro-2025-10-06"], "gpt-6.2-sol (reasoning.mode: pro, Responses API)", true],
  ["2026-12-11", ["o3", "o3-2025-04-16"], "gpt-6.2-sol"],
  ["2026-12-11", ["o3-pro", "o3-pro-2025-06-10"], "gpt-6.2-sol (reasoning.mode: pro, Responses API)", true],
  ["2027-01-06", ["tts-1", "tts-1-hd", "gpt-4o-mini-tts", "gpt-4o-mini-tts-2025-03-20", "gpt-4o-mini-tts-2025-12-15"], "gpt-realtime-2.1-mini", true],
  ["2027-01-14", ["gpt-4o-2024-08-06", "gpt-4o-2024-11-20", "gpt-4o-mini-2024-07-18", "gpt-4.1-2025-04-14", "gpt-4.1-mini-2025-04-14"], "gpt-6-luna"],
  ["2027-01-20", ["gpt-realtime", "gpt-realtime-2025-08-28", "gpt-4o-realtime"], "gpt-realtime-2.1", true],
  ["2027-01-20", ["gpt-realtime-mini", "gpt-realtime-mini-2025-12-15", "gpt-4o-mini-realtime"], "gpt-realtime-2.1-mini", true],
  ["2027-01-20", ["gpt-audio", "gpt-audio-2025-08-28", "gpt-4o-audio", "gpt-audio-mini", "gpt-audio-mini-2025-12-15", "gpt-4o-mini-audio"], "gpt-audio-1.5", true],
  ["2027-01-20", ["gpt-4o-mini-transcribe-2025-03-20"], "gpt-4o-mini-transcribe-2025-12-15"],
  ["2027-02-01", ["gpt-5.5-cyber-preview"], "the most capable cyber model available to you", true],
  ["2027-02-10", ["gpt-image-2", "gpt-image-2-2026-04-21"], "gpt-image-2.6-sunburst or gpt-image-2.6-flare", true],
  ["2027-02-26", ["whisper-1", "gpt-4o-transcribe", "gpt-4o-mini-transcribe", "gpt-4o-mini-transcribe-2025-12-15", "gpt-4o-transcribe-diarize"], "gpt-live-transcribe or gpt-transcribe", true],
  ["2027-04-01", ["gpt-5.3-codex"], "gpt-6.2-sol"],
  ["2027-04-01", ["gpt-5.4-nano", "gpt-5.4-nano-2026-03-17"], "gpt-6-luna"],
  ["2027-04-01", ["gpt-5.1", "gpt-5.1-2025-11-13"], "gpt-6.2-sol"],
  ["2027-06-01", ["gpt-realtime-2"], "gpt-realtime-2.1"],
  ["2027-06-01", ["gpt-live-1"], "gpt-live-1.1"],
];
// Aliases OpenAI does not list; they may point at a retiring snapshot. Never "breaks".
const ALIASES = ["gpt-4o", "gpt-4o-mini", "gpt-4.1", "gpt-4.1-mini"];

// effect: what a call does after the date. fails = API error, reroutes = silently served by the
// replacement, either = the provider says it may do both. tier: breaks = fails by Fri 11 Dec
// (including already retired), upcoming = fails later, reroute = keeps working on another model.
const tierOf = (date, effect) => effect === "reroutes" ? "reroute" : date <= "2026-12-11" ? "breaks" : "upcoming";

export const RULES = new Map();
for (const [date, ids, replacement, manual] of TABLE)
  for (const id of ids) RULES.set(id, { id, date, replacement, manual: !!manual, provider: "OpenAI", source: SOURCE, effect: "fails", tier: tierOf(date, "fails") });
for (const id of ALIASES) RULES.set(id, { id, date: null, replacement: "pin a current model", manual: false, provider: "OpenAI", source: SOURCE, tier: "alias" });
for (const e of EXTRA) if (!RULES.has(e.id)) RULES.set(e.id, { ...e, manual: !e.replacement, tier: e.via || e.regional ? "eol" : tierOf(e.date, e.effect) });

// Provider pages name the replacement that was current when they wrote it, and some of those are
// now retiring too (gemini-2.0-flash -> gemini-3.6-flash, itself gone 28 Jan). Follow each chain to
// a model with no shutdown, so we never suggest moving from one dying model to another.
for (const r of RULES.values()) {
  if (r.tier === "alias") continue;
  let rep = r.replacement;
  // Same provider only: Azure retiring claude-sonnet-5 says nothing about Anthropic's own API.
  const dead = id => RULES.get(id)?.provider === r.provider && RULES.get(id).tier !== "alias";
  for (const seen = new Set([r.id]); rep && dead(rep) && !seen.has(rep); ) seen.add(rep), rep = RULES.get(rep).replacement;
  if (rep !== r.replacement) Object.assign(r, { listed: r.replacement, replacement: dead(rep) ? null : rep, manual: r.manual || !rep || dead(rep) });
}

export const PROVIDERS = [...new Set([...RULES.values()].flatMap(r => r.provider.split(" / ")))];

// One sentence per hit, shared by the scan page and the Action.
export function describe(h, now = new Date()) {
  if (h.message) return h.message; // checks.js hits carry their own sentence
  if (h.tier === "alias") return `${h.id} is not on OpenAI's list; check which snapshot it points to.`;
  if (h.regional) return `${h.provider} retires ${h.id} ${daysLeft(h.date, now) > 0 ? "from" : "since"} ${h.date} in at least one AWS region; dates differ by region, so check yours on the source page.${h.replacement ? ` Suggested: ${h.replacement}.` : ""}`;
  if (h.via) return `If you call ${h.id} through ${h.provider}: it ${daysLeft(h.date, now) > 0 ? "retires there on" : "was retired there on"} ${h.date}.${h.replacement ? ` ${h.provider} suggests ${h.replacement}.` : ""} Direct calls to the model maker are not affected.`;
  const d = daysLeft(h.date, now), soon = d > 0, fix = h.replacement ? `Replace with ${h.replacement}.` : "No single replacement; see the source.";
  if (h.effect === "reroutes")
    return `${h.provider} ${soon ? "will silently route" : "silently routes"} ${h.id} to ${h.replacement ?? "another model"} ${soon ? `from ${h.date} (${dys(d)})` : `since ${h.date}`}: model, price and behaviour change with no error. Pin the new model on purpose.`;
  const verb = h.effect === "either" ? (soon ? "fail or be rerouted" : "fail or are rerouted") : "fail";
  return (soon ? `${h.provider} shuts down ${h.id} on ${h.date} (${dys(d)}); calls will ${verb}.` : `${h.provider} shut down ${h.id} on ${h.date}; calls ${verb} now.`) + " " + fix;
}

// An ID counts when it is a whole quoted string ("gpt-5", 'o3', \"o3\" in .ipynb JSON), or an
// unquoted value after `=` / `:` (env, YAML, TOML) ending at a space, comma, bracket or line end.
// So "gpt-5" hits, while "gpt-5.1", "gpt-5-mini", "openai/gpt-5", "o3 is a model" (prose) and
// a variable called o3 do not. Prefix checks (startsWith("o3"), hasPrefix("o3")) name a model
// family, not a call, so they are skipped.
// ponytail: a tuple prefix check like startswith(("o1", "o3")) still hits on the second item.
export const matcher = ids => {
  const alt = ids.join("|");
  return new RegExp(`(?<!(?:[Ww]ith|[Pp]refix)\\(\\s*)(?:(["'\`])(${alt})(?=\\\\?\\1)|[=:]\\s*(${alt})(?=[\\s,;)\\]}]|$))`, "gm");
};
const ids = [...RULES.keys()].sort((a, b) => b.length - a.length).map(s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
const PATTERN = matcher(ids);

export const EXTENSIONS = /\.(py|ipynb|js|mjs|cjs|jsx|ts|tsx|mts|cts|go|rb|java|kt|cs|php|rs|swift|ya?ml|json|toml|ini|cfg|env|env\.example|env\.sample)$/i;
export const SKIP_DIRS = /(^|\/)(node_modules|vendor|dist|build|\.next|\.venv|venv|site-packages|__pycache__|\.git)\//;
export const SKIP_FILES = /(^|\/)(package-lock\.json|yarn\.lock|pnpm-lock\.yaml|poetry\.lock|composer\.lock|Cargo\.lock)$/;

export const scannable = path => (EXTENSIONS.test(path) || CHECK_FILES.some(r => r.test(path))) && !SKIP_DIRS.test(path) && !SKIP_FILES.test(path);

export function scanText(path, text) {
  const hits = [];
  const lines = text.split("\n");
  // Platform model IDs only count in files that name the platform (see gen-providers.mjs).
  const memo = {}, names = n => memo[n] ??= new RegExp(n, "i").test(text);

  lines.forEach((line, i) => {
    if (line.length > 2000) return; // ponytail: minified/data lines skipped, they are not hand-written calls
    const at = { path, line: i + 1, snippet: line.trim().slice(0, 160) };
    for (const m of line.matchAll(PATTERN)) {
      const r = RULES.get(m[2] ?? m[3]);
      if (r.needs && !names(r.needs)) continue;
      hits.push({ ...at, category: "AI models", ...r });
    }
    for (const h of checkLine(path, line, text)) hits.push({ ...at, ...h });
  });
  return hits;
}

export function daysLeft(date, now = new Date()) {
  return date ? Math.ceil((Date.parse(date + "T00:00:00Z") - now.getTime()) / 864e5) : null;
}
export const dys = d => `${d} day${d === 1 ? "" : "s"}`;

// Accepts a GitHub repo in about any pasteable form and reduces it to { repo: "owner/repo" },
// or { error } where error is "invalid" (not a repo link), "other-host" (a known non-GitHub
// host) or "account" (a GitHub profile/org page, with owner).
const NOT_REPO = new Set(["settings", "topics", "sponsors", "marketplace", "explore", "notifications", "apps", "features", "collections", "trending", "search", "login", "about", "pricing", "codespaces", "new", "organizations", "enterprise", "security", "site", "events"]);
const OTHER_HOST = /^(?:gitlab\.com|bitbucket\.org|gist\.github\.com|codeberg\.org|dev\.azure\.com|(?:git\.)?sr\.ht)$/i;
export function parseRepo(s) {
  let t = String(s ?? "").trim().replace(/^[<('"`]+/, "").replace(/[>)'"`]+$/, "");
  t = t.split(/[?#]/)[0].replace(/\/+$/, "").replace(/\.git$/i, "");
  if (!t) return { error: "invalid" };
  t = t.replace(/^ssh:\/\/git@/i, "").replace(/^git\+https:\/\//i, "https://")
       .replace(/^git:\/\//i, "").replace(/^git@([^/:]+):/i, "$1/")
       .replace(/^https?:\/\//i, "").replace(/^www\./i, "");
  const seg = t.split("/").filter(Boolean);
  const host = seg[0] ?? "";
  const hosted = host.includes(".");
  let parts = seg;
  if (hosted) {
    if (OTHER_HOST.test(host)) return { error: "other-host" };
    if (!/^(github\.com|raw\.githubusercontent\.com|api\.github\.com)$/i.test(host)) return { error: "invalid" };
    parts = seg.slice(1);
    if (/^api\.github\.com$/i.test(host) && parts[0] === "repos") parts = parts.slice(1);
  }
  if (!parts.length || NOT_REPO.has(parts[0].toLowerCase())) return { error: "invalid" };
  if ((parts[0] === "orgs" || parts[0] === "users") && /^[\w-]+$/.test(parts[1] ?? "")) return { error: "account", owner: parts[1] };
  if (hosted && parts.length === 1) return /^[\w-]+$/.test(parts[0]) ? { error: "account", owner: parts[0] } : { error: "invalid" };
  const [owner, repo] = parts;
  if (!/^[\w-]+$/.test(owner ?? "") || !/^[\w.-]+$/.test(repo ?? "") || repo === "." || repo === "..") return { error: "invalid" };
  return { repo: `${owner}/${repo}` };
}
