// Specfaro deadline rules. OpenAI model shutdowns below are copied verbatim from
// https://developers.openai.com/api/docs/deprecations (checked 5 Dec 2026, 10:00 UK).
// Shared by the scan page (browser) and the GitHub Action (node scan.mjs).

import { EXTRA } from "./providers.js?v=1205p";
import { checkLine, CHECK_FILES } from "./checks.js?v=1205p";
import { langOf, mask, literals } from "./syntax.js?v=1205p";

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

// An ID counts when it is a whole quoted string ("gpt-5", 'o3', \"o3\" in .ipynb JSON), or, in
// config files only, an unquoted value after `=` / `:` (env, YAML, TOML) ending at a space, comma,
// bracket or line end. So "gpt-5" hits, while "gpt-5.1", "gpt-5-mini", "openai/gpt-5", "o3 is a
// model" (prose) and a variable called o3 do not. Prefix checks (startsWith("o3"), hasPrefix("o3"))
// name a model family, not a call, so they are skipped. Vertex AI's snapshot form
// "claude-sonnet-4-5@20250929" is reported under the base ID (group 3 / 5 holds the @date).
export const matcher = ids => {
  const alt = ids.join("|");
  return new RegExp(`(?<!(?:[Ww]ith|[Pp]refix)\\(\\s*)(?:(["'\`])(${alt})(@\\d{8})?(?=\\\\?\\1)|[=:]\\s*(${alt})(@\\d{8})?(?=[\\s,;)\\]}]|$))`, "gm");
};
const ids = [...RULES.keys()].sort((a, b) => b.length - a.length).map(s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
const PATTERN = matcher(ids);
// Model names a catalogue may hold: every tracked ID, every replacement we suggest, and any string
// shaped like a model ID (catalogues mostly list current models we do not track).
const KNOWN_IDS = new Set([...RULES.keys(), ...[...RULES.values()].flatMap(r => [r.replacement, r.listed]).filter(Boolean)]);
const MODEL_SHAPE = /^(?:(?:us|eu|apac|global)\.)?(?:[\w.-]+\/)?(?:gpt-|chatgpt-|o[1-9](?:-|$)|claude-|gemini-|gemma-|llama-?\d|mistral-|mixtral-|codestral-|magistral-|ministral-|pixtral-|grok-|command-|deepseek-|qwen\d|text-embedding-|tts-|whisper-|dall-e-|sonar|(?:amazon|anthropic|meta|cohere|ai21|mistral|deepseek|qwen|openai)\.)[\w.:@-]*$/i;
const KNOWN = v => KNOWN_IDS.has(v) || MODEL_SHAPE.test(v);

// Unquoted IDs only count in config files; code always quotes the string it sends.
const CONFIG_FILE = /\.(ya?ml|env|toml|ini|cfg|conf|properties)$|(^|\/)\.env[\w.-]*$|(^|\/)Dockerfile[^/]*$|\.dockerfile$/i;
// Model IDs in tests are fixtures more often than calls: shown, never counted.
const TEST_FILE = /\.(spec|test)\.[cm]?[jt]sx?$|(^|\/)test_[^/]+\.py$|_test\.(py|go|[cm]?[jt]sx?)$|_spec\.rb$|(^|\/)(__tests__|__mocks__|tests?|spec|e2e)\//;
// A quoted ID that is the value of a display or metadata field names a model, it does not send it.
const META = /(?<![\w.$-])["']?(name|label|display_?name|title|description|version|family|match|replacement)["']?\s*(?:[:=]|=>)\s*$/i;

// Why a quoted/unquoted ID match is not a call: "skip" drops it, a listedWhy string down-tiers it.
function judge(m, code, config, lit) {
  const quoted = m[1] !== undefined;
  const before = code.slice(0, m.index), after = code.slice(m.index + m[0].length).replace(/^\\?["'`]/, "");
  // unquoted: config files, or a command-line flag anywhere ("yarn eval --model=gpt-5" in package.json scripts)
  if (!quoted) return config || (/--[\w-]+$/.test(before) && m[0][0] === "=") ? null : "skip";
  if (/^\s*(?::(?!:)|=>)/.test(after) && !/\?\s*$/.test(before)) return "skip";                   // KEY: "gpt-5": {...}
  if (/(?:\b(?:case|when)|[!=]==?)\s*$/.test(before) || /^\s*[!=]==?/.test(after)) return "skip";  // CMP: == "o3", case "o3":
  if (lit?.prefix) return "skip";                                                                  // PREFIX: ("gpt-", "o3")
  if (config) return null;
  if (lit?.cat) return "catalogue";
  const meta = before.match(META)?.[1].toLowerCase();
  if (meta && !lit?.ownProt && !(meta === "name" && lit?.labelled)) return "metadata"; // { name: "gemini-..", display_name: "Gemini .." }: name is the ID
  return null;
}

export const EXTENSIONS = /\.(py|ipynb|js|mjs|cjs|jsx|ts|tsx|mts|cts|go|rb|java|kt|cs|php|rs|swift|ya?ml|json|toml|ini|cfg|env|env\.example|env\.sample)$/i;
export const SKIP_DIRS = /(^|\/)(node_modules|vendor|dist|build|\.next|\.venv|venv|site-packages|__pycache__|\.git)\//;
export const SKIP_FILES = /(^|\/)(package-lock\.json|yarn\.lock|pnpm-lock\.yaml|poetry\.lock|composer\.lock|Cargo\.lock)$/;

export const scannable = path => (EXTENSIONS.test(path) || CHECK_FILES.some(r => r.test(path))) && !SKIP_DIRS.test(path) && !SKIP_FILES.test(path);

export function scanText(path, text) {
  const hits = [];
  const lines = text.split("\n");
  // Platform model IDs only count in files that name the platform (see gen-providers.mjs).
  const memo = {}, names = n => memo[n] ??= new RegExp(n, "i").test(text);
  // Comments and docstrings are blanked (same length), so no check ever reads them.
  const lang = langOf(path, text), code = mask(lang, lines), config = CONFIG_FILE.test(path), test = TEST_FILE.test(path);
  let lits, offset = 0;
  const litAt = o => (lits ??= config || lang === "ipynb" ? new Map() : literals(lang, code.join("\n"), KNOWN)).get(o);

  lines.forEach((line, i) => {
    const start = offset;
    offset += line.length + 1;
    if (line.length > 2000) return; // ponytail: minified/data lines skipped, they are not hand-written calls
    const at = { path, line: i + 1, snippet: line.trim().slice(0, 160) };
    for (const m of code[i].matchAll(PATTERN)) {
      const r = RULES.get(m[2] ?? m[4]), snap = m[3] ?? m[5];
      if (r.needs && !names(r.needs)) continue;
      const why = judge(m, code[i], config, m[1] !== undefined && litAt(start + m.index)) ?? (test ? "test file" : null);
      if (why === "skip") continue;
      hits.push({ ...at, category: "AI models", ...r, ...(snap && { snapshot: snap, manual: true }), ...(why && { tier: "listed", listedAs: r.tier, listedWhy: why }) });
    }
    for (const h of checkLine(path, code[i], text, i)) hits.push({ ...at, ...h });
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
