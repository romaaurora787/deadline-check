// Non-model checks: runtime end-of-life, GitHub Actions, cloud function runtimes, pinned API
// versions and removed API fields. Each returns hits shaped like model hits (rules.js), with a
// ready-made `message`, a `category` and a `source`. None of them ever counts as "alias".
import { DATA } from "./checks-data.js?v=1205p";
import { MORE_FILES, moreHits, moreCoverage, mergeCoverage } from "./checks-more.js?v=1205p";

const TODAY = () => new Date().toISOString().slice(0, 10);
const fmtDays = date => Math.ceil((Date.parse(date + "T00:00:00Z") - Date.now()) / 864e5);
const dys = d => `${d} day${d === 1 ? "" : "s"}`;

// --- runtime end-of-life (endoflife.date) ---------------------------------------------------
export const EOL_NAME = { nodejs: "Node.js", python: "Python", ruby: "Ruby", php: "PHP", go: "Go", dotnet: ".NET" };
// npm packages with dated end-of-life cycles on endoflife.date (purl pkg:npm/...): package -> [product, name].
export const NPM = { "@adonisjs/core": ["adonisjs", "AdonisJS"], angular: ["angularjs", "AngularJS"],
  bootstrap: ["bootstrap", "Bootstrap"], "ember-source": ["emberjs", "Ember"], eslint: ["eslint", "ESLint"], express: ["express", "Express"],
  grunt: ["grunt", "Grunt"], "@ionic/core": ["ionic", "Ionic"], "jquery-ui": ["jquery-ui", "jQuery UI"], next: ["nextjs", "Next.js"],
  nuxt: ["nuxt", "Nuxt"], protractor: ["protractor", "Protractor"], quasar: ["quasar", "Quasar"], "react-native": ["react-native", "React Native"],
  renovate: ["renovate", "Renovate"], "@strapi/strapi": ["strapi", "Strapi"], svelte: ["svelte", "Svelte"], tailwindcss: ["tailwind-css", "Tailwind CSS"],
  vue: ["vue", "Vue"], vuetify: ["vuetify", "Vuetify"] };
const NPM_PRODUCT = new Set(Object.values(NPM).map(([p]) => p));
for (const [p, name] of Object.values(NPM)) EOL_NAME[p] = name;
export const eolCategory = p => NPM_PRODUCT.has(p) ? "Packages" : "Runtimes";
// "^20.1.0" -> newest Angular 20.x cycle; "~4.1.2" / "4.1.2" / "^0.72.4" -> 4.1 / 0.72. Ranges with >=, ||, *, tags, git or
// workspace: are skipped: they don't pin a cycle. ponytail: the lockfile would be exact, but it is often huge or absent.
function npmCycle(product, spec) {
  const m = spec.match(/^\s*([\^~]?)v?(\d+)(?:\.(\d+|x|\*))?(?:\.(?:\d+|x|\*))?(?:[-+][\w.]+)?\s*$/);
  if (!m) return null;
  const [, op, x, y] = m;
  if (y === undefined || y === "x" || y === "*" || (op === "^" && x !== "0"))
    return (DATA.cycles?.[product] ?? []).find(c => c === x || c.startsWith(x + ".")) ?? null; // newest first
  return `${x}.${y}`;
}
function eolHit(product, version) {
  const cycles = DATA.eol[product];
  if (!cycles) return null;
  // Match the longest cycle that prefixes the version: "3.9" for "3.9.18", "18" for "18.19".
  const c = cycles.filter(([cy]) => version === cy || version.startsWith(cy + ".")).sort((a, b) => b[0].length - a[0].length)[0];
  if (!c) return null;
  const [cycle, eol] = c, d = fmtDays(eol);
  if (d > 183) return null; // ponytail: only past EOL or within ~6 months, so results stay actionable
  // Newest released cycle with over a year left; for Node.js, an LTS one.
  const top = DATA.cycles?.[product]?.[0]; // newest cycle; undated means no end announced yet
  const newest = cycles.find(([, e, rel, lts]) => fmtDays(e) > 365 && rel && fmtDays(rel) <= 0 && (product !== "nodejs" || lts))?.[0]
    ?? (NPM_PRODUCT.has(product) && top && !cycles.some(([cy]) => cy === top) ? top : undefined);
  return {
    category: eolCategory(product), provider: EOL_NAME[product], id: `${EOL_NAME[product]} ${cycle}`, date: eol,
    tier: "eol", effect: "unsupported", replacement: newest ? `${EOL_NAME[product]} ${newest}` : null,
    source: `https://endoflife.date/${product}`,
    message: d > 0 ? `${EOL_NAME[product]} ${cycle} reaches end of life on ${eol} (${dys(d)}): no more security fixes.${newest ? ` Move to ${newest}.` : ""}`
                   : `${EOL_NAME[product]} ${cycle} reached end of life on ${eol}: no security fixes since.${newest ? ` Move to ${newest}.` : ""}`,
  };
}
const DOCKER = { node: "nodejs", python: "python", ruby: "ruby", php: "php", golang: "go" };
const RUNTIME_LINE = [
  // Dockerfile: FROM node:18-alpine, FROM python:3.9-slim, FROM docker.io/library/golang:1.21
  { file: /(^|\/)Dockerfile[^/]*$|\.dockerfile$/i, re: /^\s*FROM\s+(?:[\w.-]+\/)*(node|python|ruby|php|golang):v?(\d+(?:\.\d+)?)/i, map: m => [DOCKER[m[1].toLowerCase()], m[2]] },
  { file: /(^|\/)package\.json$/, re: /^\s*"((?:@[\w.-]+\/)?[\w.-]+)"\s*:\s*"([^"]+)"/, map: m => { const n = NPM[m[1]], c = n && npmCycle(n[0], m[2]); return c ? [n[0], c] : []; } },
  { file: /(^|\/)\.(nvmrc|node-version)$/, re: /^\s*v?(\d+)/, map: m => ["nodejs", m[1]] },
  { file: /(^|\/)\.python-version$/, re: /^\s*(\d+\.\d+)/, map: m => ["python", m[1]] },
  { file: /(^|\/)\.ruby-version$/, re: /^\s*(?:ruby-)?(\d+\.\d+)/, map: m => ["ruby", m[1]] },
  { file: /(^|\/)\.tool-versions$/, re: /^\s*(nodejs|python|ruby|php|golang)\s+(\d+(?:\.\d+)?)/, map: m => [DOCKER[m[1]] ?? m[1], m[2]] },
  // GitHub Actions setup-* inputs
  { file: /\.github\/workflows\/.+\.ya?ml$/, re: /\bnode-version:\s*['"]?v?(\d+)(?:\.x)?['"]?\s*(?:#.*)?$/, map: m => ["nodejs", m[1]] },
  { file: /\.github\/workflows\/.+\.ya?ml$/, re: /\bpython-version:\s*['"]?(\d+\.\d+)['"]?\s*(?:#.*)?$/, map: m => ["python", m[1]] },
];

// --- GitHub Actions ---------------------------------------------------------------------------
const WORKFLOW = /\.github\/workflows\/.+\.ya?ml$|(^|\/)action\.ya?ml$/;
function actionHits(line) {
  const out = [];
  const u = line.match(/\buses:\s*['"]?([\w.-]+\/[\w.-]+)(?:\/[\w./-]+)?@v?(\d+)\b/);
  if (u) for (const a of DATA.actions)
    if (a.uses.toLowerCase() === u[1].toLowerCase() && a.versions.some(v => v.replace(/^v/, "") === u[2]))
      out.push({ category: "GitHub Actions", provider: "GitHub", id: `${a.uses}@v${u[2]}`, date: a.date, effect: a.effect, replacement: a.replacement ? `${a.uses}@${a.replacement}` : null, source: a.source, tier: a.effect === "fails" ? "breaks" : "eol",
        message: `${a.uses}@v${u[2]} ${a.effect === "fails" ? (fmtDays(a.date) > 0 ? `stops working on ${a.date}` : `stopped working on ${a.date}; jobs using it fail`) : `is deprecated since ${a.date}`}.${a.replacement ? ` Use ${a.replacement}.` : ""}` });
  const r = line.match(/\bruns-on:\s*\[?\s*['"]?([\w.-]+)['"]?/);
  if (r) for (const x of DATA.runners)
    if (x.label === r[1])
      out.push({ category: "GitHub Actions", provider: "GitHub", id: `runs-on: ${x.label}`, date: x.date, effect: x.effect, replacement: x.replacement, source: x.source, tier: x.effect === "fails" ? "breaks" : "eol",
        message: `The ${x.label} runner ${fmtDays(x.date) > 0 ? `is retired on ${x.date}` : `was retired on ${x.date}; jobs on it never start`}.${x.replacement ? ` Use ${x.replacement}.` : ""}` });
  const n = line.match(/\busing:\s*['"]?(node\d+)['"]?/);
  if (n) for (const x of DATA.node)
    if (x.runtime === n[1])
      out.push({ category: "GitHub Actions", provider: "GitHub", id: `using: ${x.runtime}`, date: x.date, effect: x.effect, replacement: x.replacement, source: x.source, tier: x.effect === "fails" ? "breaks" : "eol",
        message: `Actions on ${x.runtime} ${x.effect === "fails" ? "stop running" : "are forced to a newer Node"} ${fmtDays(x.date) > 0 ? "on" : "since"} ${x.date}.${x.replacement ? ` Use ${x.replacement}.` : ""}` });
  return out;
}

// --- cloud function runtimes (Lambda, Cloud Functions, Azure Functions) -----------------------
const INFRA = /(serverless|template|samconfig|cdk|stack)[^/]*\.(ya?ml|json|ts|js|py)$|\.tf$|\.(ya?ml|json)$/i;
let cloudRe, nestedRe;
const cloudIds = () => DATA.cloud.map(c => c.id.replace(/[.]/g, "\\.")).sort((a, b) => b.length - a.length).join("|");
const cloudRes = () => {
  cloudRe ??= new RegExp(`\\b[Rr]untime["']?\\s*[:=]\\s*(?:\\w+\\.)*['"]?(${cloudIds()})['"]?(?![\\w.])`);
  return cloudRe;
};
function cloudHit(c) {
  const block = c.block_update || c.block_create, dead = block && fmtDays(block) <= 0;
  return { category: "Cloud runtimes", provider: { "aws-lambda": "AWS Lambda", "gcp-functions": "Google Cloud Functions", "azure-functions": "Azure Functions" }[c.platform] ?? c.platform,
    id: c.id, date: block || c.deprecated, effect: block ? "fails" : "unsupported", replacement: c.replacement, source: c.source,
    tier: dead && c.block_update ? "breaks" : "eol",
    message: `${c.id} was deprecated on ${c.deprecated}.${c.block_update ? ` Updates to functions on it are blocked ${fmtDays(c.block_update) > 0 ? "from" : "since"} ${c.block_update}.` : c.block_create ? ` New functions are blocked ${fmtDays(c.block_create) > 0 ? "from" : "since"} ${c.block_create}.` : ""}${c.replacement ? ` Move to ${c.replacement}.` : ""}` };
}
function cloudHits(line) {
  if (!DATA.cloud.length) return [];
  const m = line.match(cloudRes());
  if (!m) return [];
  return DATA.cloud.filter(c => c.id === m[1]).slice(0, 1).map(cloudHit);
}
// serverless.yml / template.yaml: a whole line whose value is an exact runtime ID, nested under a
// runtime key (runtime:\n  defaultLambda: 'nodejs16.x'). Other keys (BuildMethod: python3.8) are not runtimes.
const NESTED_YML = /(^|\/)(serverless|template)[^/]*\.ya?ml$/i;
let nestedText, nestedLines;
function nestedHits(line, text, i) {
  if (!DATA.cloud.length || text == null || i == null) return [];
  nestedRe ??= new RegExp(`^\\s*[\\w-]+:\\s*['"]?(${cloudIds()})['"]?\\s*(?:#.*)?$`);
  const m = line.match(nestedRe);
  if (!m || cloudRes().test(line)) return []; // already reported by the runtime: match
  if (text !== nestedText) nestedText = text, nestedLines = text.split("\n");
  const ind = line.match(/^\s*/)[0].length;
  for (let k = i - 1; k >= 0; k--) {
    const l = nestedLines[k];
    if (!l.trim() || /^\s*#/.test(l) || l.match(/^\s*/)[0].length >= ind) continue;
    if (!/^\s*[\w-]*runtime[\w-]*\s*:/i.test(l)) return [];
    return DATA.cloud.filter(c => c.id === m[1]).slice(0, 1).map(cloudHit);
  }
  return [];
}

// --- pinned API versions and removed fields (regexes come from the research files) -------------
const compiled = new Map();
const re = s => { if (!compiled.has(s)) { try { compiled.set(s, new RegExp(s)); } catch { compiled.set(s, null); } } return compiled.get(s); };
function apiHits(line) {
  const out = [];
  for (const a of DATA.apis) {
    const m = re(a.pattern) && line.match(re(a.pattern));
    if (!m) continue;
    const v = a.versions.find(v => v.version === m[1]);
    if (v && fmtDays(v.until) <= 183)
      out.push({ category: "API versions", provider: a.api, id: `${a.api} ${v.version}`, date: v.until, effect: "fails", replacement: v.replacement, source: v.source,
        tier: fmtDays(v.until) <= 6 ? "breaks" : "upcoming",
        message: `${a.api} ${v.version} ${fmtDays(v.until) > 0 ? `is supported until ${v.until} (${dys(fmtDays(v.until))})` : `stopped being supported on ${v.until}`}.${v.replacement ? ` Move to ${v.replacement}.` : ""}` });
  }
  return out;
}
let lastText, lastNeeds;
const mentions = (needs, text) => { if (text !== lastText) lastText = text, lastNeeds = new Map(); if (!lastNeeds.has(needs)) lastNeeds.set(needs, new RegExp(needs, "i").test(text)); return lastNeeds.get(needs); };
function fieldHits(line, text) {
  const out = [];
  for (const f of DATA.fields) {
    if (!(re(f.pattern) && re(f.pattern).test(line)) || (f.needs && text != null && !mentions(f.needs, text))) continue;
    const shut = f.kind === "shutdown";
    out.push({ category: "Removed APIs", provider: f.api, id: f.name, date: f.date, effect: shut ? "fails" : "unsupported", replacement: f.replacement, source: f.source,
      tier: shut ? "breaks" : "eol",
      message: shut ? `${f.api} shut this down on ${f.date ?? f.since}; calls fail now. Use ${f.replacement}.`
                    : `${f.api} removed this in ${f.since}. It keeps working while you stay on an older version and breaks when you upgrade. Use ${f.replacement}.` });
  }
  return out;
}
const CODE = /\.(py|js|mjs|cjs|jsx|ts|tsx|mts|cts|rb|php|go|java|kt|cs)$/i;

export const CHECK_FILES = [WORKFLOW, INFRA, /(^|\/)Dockerfile[^/]*$|\.dockerfile$/i, /(^|\/)\.(nvmrc|node-version|python-version|ruby-version|tool-versions)$|(^|\/)package\.json$/, ...MORE_FILES];

export function checkLine(path, line, text, i) {
  const out = [];
  for (const r of RUNTIME_LINE) {
    if (!r.file.test(path)) continue;
    const m = line.match(r.re);
    const h = m && eolHit(...r.map(m));
    if (h) out.push(h);
  }
  if (WORKFLOW.test(path)) out.push(...actionHits(line));
  if (INFRA.test(path)) out.push(...cloudHits(line));
  if (NESTED_YML.test(path)) out.push(...nestedHits(line, text, i));
  if (CODE.test(path) || INFRA.test(path)) out.push(...apiHits(line));
  if (CODE.test(path)) out.push(...fieldHits(line, text));
  out.push(...moreHits(path, line, text, eolHit));
  return out;
}

// What the page lists under "What we check": one row per category with its sources.
export function coverage() {
  const uniq = a => [...new Set(a.filter(Boolean))];
  return mergeCoverage([
    ...["Runtimes", "Packages"].map(cat => { const ps = Object.keys(DATA.eol).filter(p => eolCategory(p) === cat);
      return { category: cat, count: ps.reduce((s, p) => s + DATA.eol[p].length, 0), what: ps.map(p => EOL_NAME[p]).join(", ") + (cat === "Packages" ? " (package.json)" : ""), sources: ps.map(p => `https://endoflife.date/${p}`) }; }),
    { category: "GitHub Actions", count: DATA.actions.length + DATA.runners.length + DATA.node.length, what: "official actions, runner images, action Node runtimes", sources: uniq([...DATA.actions, ...DATA.runners, ...DATA.node].map(x => x.source)) },
    { category: "Cloud runtimes", count: DATA.cloud.length, what: uniq(DATA.cloud.map(c => ({ "aws-lambda": "AWS Lambda", "gcp-functions": "Google Cloud Functions", "azure-functions": "Azure Functions" })[c.platform] ?? c.platform)).join(", "), sources: uniq(DATA.cloud.map(c => c.source)) },
    { category: "API versions", count: DATA.apis.reduce((s, a) => s + a.versions.length, 0), what: DATA.apis.map(a => a.api).join(", "), sources: uniq(DATA.apis.flatMap(a => a.versions.map(v => v.source))) },
    { category: "Removed APIs", count: DATA.fields.length, what: uniq(DATA.fields.map(f => f.api)).join(", "), sources: uniq(DATA.fields.map(f => f.source)) },
    ...moreCoverage()].filter(c => c.count));
}
