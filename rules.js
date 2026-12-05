// Specfaro deadline rules: OpenAI model shutdowns, copied verbatim from
// https://developers.openai.com/api/docs/deprecations (checked 5 Dec 2026, 10:00 UK).
// Shared by the scan page (browser) and the GitHub Action (node scan.mjs).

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

export const RULES = new Map();
for (const [date, ids, replacement, manual] of TABLE)
  for (const id of ids) RULES.set(id, { id, date, replacement, manual: !!manual, tier: date === "2026-12-11" ? "breaks" : "upcoming" });
for (const id of ALIASES) RULES.set(id, { id, date: null, replacement: "pin a current model", manual: false, tier: "alias" });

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
const ids = [...RULES.keys()].sort((a, b) => b.length - a.length).map(s => s.replace(/[.]/g, "\\."));
const PATTERN = matcher(ids);

export const EXTENSIONS = /\.(py|ipynb|js|mjs|cjs|jsx|ts|tsx|mts|cts|go|rb|java|kt|cs|php|rs|swift|ya?ml|json|toml|ini|cfg|env|env\.example|env\.sample)$/i;
export const SKIP_DIRS = /(^|\/)(node_modules|vendor|dist|build|\.next|\.venv|venv|site-packages|__pycache__|\.git)\//;
export const SKIP_FILES = /(^|\/)(package-lock\.json|yarn\.lock|pnpm-lock\.yaml|poetry\.lock|composer\.lock|Cargo\.lock)$/;

export const scannable = path => EXTENSIONS.test(path) && !SKIP_DIRS.test(path) && !SKIP_FILES.test(path);

export function scanText(path, text) {
  const hits = [];
  const lines = text.split("\n");
  lines.forEach((line, i) => {
    if (line.length > 2000) return; // ponytail: minified/data lines skipped, they are not hand-written calls
    for (const m of line.matchAll(PATTERN)) hits.push({ path, line: i + 1, snippet: line.trim().slice(0, 160), ...RULES.get(m[2] ?? m[3]) });
  });
  return hits;
}

export function daysLeft(date, now = new Date()) {
  return date ? Math.ceil((Date.parse(date + "T00:00:00Z") - now.getTime()) / 864e5) : null;
}
