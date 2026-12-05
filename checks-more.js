// Extra deadline checks added on top of checks.js: project-file runtime pins (.NET, Go),
// Docker base-image OS EOL, removed Kubernetes apiVersions, web framework EOL and vendor
// JDK EOL. moreHits() is called from checkLine() with eolHit injected so there is no
// import cycle; hits look exactly like checks.js hits.
import { DATA } from "./checks-data.js?v=1205mq";

const fmtDays = date => Math.ceil((Date.parse(date + "T00:00:00Z") - Date.now()) / 864e5);
// Comment lines in every file type we scan: #, //, <!--, /*, block-comment middles, SQL --.
const COMMENT = /^\s*(#|\/\/|<!--|\/\*|\*(\s|$)|--\s)/;

// New file types to rank early in the scan (appended to CHECK_FILES in checks.js).
const DOCKERFILE = /(^|\/)(Dockerfile|Containerfile)[^/]*$|\.dockerfile$/i;
const WORKFLOW = /\.github\/workflows\/.+\.ya?ml$/;
const K8S_DIR = /(^|\/)(k8s|kube|kubernetes|manifests?|deploy|deployments?|charts?|helm|kustomize)\/.*\.ya?ml$/i;
export const MORE_FILES = [
  /\.(cs|fs|vb)proj$/, /(^|\/)Directory\.Build\.props$/, /(^|\/)global\.json$/,
  /(^|\/)go\.mod$/,
  DOCKERFILE,
  /(^|\/)package\.json$/, /(^|\/)composer\.json$/,
  /(^|\/)[\w.-]*requirements[^/]*\.txt$/, /(^|\/)requirements\/[^/]+\.txt$/, /(^|\/)Pipfile$/,
  /(^|\/)pyproject\.toml$/, /(^|\/)setup\.cfg$/,
  /(^|\/)Gemfile(?:\.lock)?$/,
  /(^|\/)pom\.xml$/, /(^|\/)build\.gradle(?:\.kts)?$/,
  /(^|\/)netlify\.toml$/, /(^|\/)vercel\.json$/, /(^|\/)\.sdkmanrc$/,
  K8S_DIR,
];

const eol = (hit, out) => { if (hit) out.push(hit); };

// --- .NET: TargetFramework(s), global.json SDK, dotnet Docker images, setup-dotnet ----
const DOTNET_PROJ = /\.(cs|fs|vb)proj$|(^|\/)Directory\.Build\.props$/;
function dotnetHits(path, line, text, eolHit) {
  const out = [];
  if (DOTNET_PROJ.test(path)) {
    const m = line.match(/<TargetFrameworks?>([^<]+)<\/TargetFrameworks?>/);
    if (m) {
      const seen = new Set();
      for (let t of m[1].split(";")) {
        t = t.trim().split("-")[0].trim(); // net8.0-windows -> net8.0
        const v = t.match(/^net(?:coreapp)?(\d+\.\d+)$/)?.[1]; // skips netstandard*, net4x, $(...)
        if (v && !seen.has(v)) { seen.add(v); eol(eolHit("dotnet", v), out); }
      }
    }
  } else if (/(^|\/)global\.json$/.test(path)) {
    if (text.includes('"sdk"')) {
      const m = line.match(/"version"\s*:\s*"(\d+\.\d+)\./);
      if (m) eol(eolHit("dotnet", m[1]), out);
    }
  } else if (DOCKERFILE.test(path)) {
    if (line.includes("{{")) return out;
    const m = line.match(/^\s*FROM\s+(?:--platform=\S+\s+)?mcr\.microsoft\.com\/dotnet\/(?:core\/)?(?:sdk|aspnet|runtime|runtime-deps):(\d+\.\d+)/);
    if (m) eol(eolHit("dotnet", m[1]), out);
  } else if (WORKFLOW.test(path)) {
    const m = line.match(/\bdotnet-version:\s*['"]?(\d+\.\d+)/);
    if (m) eol(eolHit("dotnet", m[1]), out);
  } else if (/(^|\/)\.tool-versions$/.test(path)) {
    const m = line.match(/^\s*dotnet(?:-core)?\s+(\d+\.\d+)/);
    if (m) eol(eolHit("dotnet", m[1]), out);
  }
  return out;
}

// --- Go: go.mod go/toolchain lines, setup-go -------------------------------------------------
const GO_MOD = /(^|\/)go\.mod$/;
function goHits(path, line, text, eolHit) {
  const out = [];
  if (GO_MOD.test(path)) {
    let m = line.match(/^go\s+(\d+\.\d+)/);
    if (m) {
      const h = eolHit("go", m[1]);
      if (h) { h.message += " Note: go.mod's go line is the minimum Go version the module supports, not necessarily the one you build with."; out.push(h); }
    }
    m = line.match(/^toolchain\s+go(\d+\.\d+)/);
    if (m) eol(eolHit("go", m[1]), out);
  } else if (WORKFLOW.test(path)) {
    const m = line.match(/\bgo-version:\s*['"]?v?(\d+\.\d+)/);
    if (m) eol(eolHit("go", m[1]), out);
  }
  return out;
}

// --- AWS SDK for JavaScript v2 --------------------------------------------------------------
const PKG_JSON = /(^|\/)package\.json$/;
const CODE_JS = /\.(js|mjs|cjs|jsx|ts|tsx|mts|cts)$/i;
let lastPkgText, lastPkg;
const pkgDeps = text => {
  if (text !== lastPkgText) { lastPkgText = text; try { const j = JSON.parse(text); lastPkg = { ...(j.dependencies ?? {}), ...(j.devDependencies ?? {}) }; } catch { lastPkg = null; } }
  return lastPkg;
};
const awsSdkLib = () => (DATA.libraries ?? []).find(l => l.id === "aws-sdk");
const AWS_SDK_MSG = l => `AWS SDK for JavaScript v2 reached end of support on ${l.eol}: no more updates or security fixes. It keeps working for now. Move to ${l.replacement}.`;
const awsSdkHit = l => ({ category: "Frameworks", provider: "AWS", id: "aws-sdk (v2)", date: l.eol, tier: "eol", effect: "unsupported", replacement: l.replacement, source: l.source, message: AWS_SDK_MSG(l) });
function awsSdkHits(path, line, text) {
  const l = awsSdkLib();
  if (!l || fmtDays(l.eol) > 183) return [];
  if (PKG_JSON.test(path)) {
    const deps = pkgDeps(text);
    if (!deps || deps["aws-sdk"] == null) return [];
    const want = new RegExp(`"aws-sdk"\\s*:\\s*"${String(deps["aws-sdk"]).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}"`);
    return want.test(line) ? [awsSdkHit(l)] : [];
  }
  if (CODE_JS.test(path)) {
    const m = line.match(/require\(\s*['"]aws-sdk(?:\/[\w\/.-]+)?['"]\s*\)|\bfrom\s+['"]aws-sdk(?:\/[\w\/.-]+)?['"]|\bimport\s+['"]aws-sdk['"]/);
    return m ? [awsSdkHit(l)] : [];
  }
  return [];
}

// --- Docker OS base images -------------------------------------------------------------------
const UBU = { bionic: "18.04", focal: "20.04", jammy: "22.04" };
const DISTRO_PROVIDER = { debian: "Debian", ubuntu: "Ubuntu", alpine: "Alpine Linux", amazonlinux: "Amazon Linux", centos: "CentOS" };
const imgName = e => e.distro === "debian" ? `Debian ${e.version} (${e.id})`
  : e.distro === "ubuntu" ? `Ubuntu ${e.id}` : e.distro === "alpine" ? `Alpine ${e.id.replace(/^v/, "")}`
  : e.distro === "centos" ? "CentOS Linux 7" : e.id.replace(/\b\w/g, c => c.toUpperCase()); // "amazon linux 2" -> "Amazon Linux 2"
function imageEntry(name, tag) {
  const D = DATA.images ?? [];
  let distro = null, key = null, m;
  if (name === "debian") { if (m = tag.match(/^(stretch|buster|bullseye|bookworm|9|10|11|12)(?:[-.]|$)/)) distro = "debian", key = m[1]; }
  else if (name === "ubuntu") { if (m = tag.match(/^(18\.04|20\.04|22\.04|bionic|focal|jammy)\b/)) distro = "ubuntu", key = UBU[m[1]] ?? m[1]; }
  else if (name === "alpine") { if (m = tag.match(/^3\.(1[7-9]|2[0-2])\b/)) distro = "alpine", key = `v3.${m[1]}`; }
  else if (name === "amazonlinux") { if (/^2(?![0-9])/.test(tag)) distro = "amazonlinux", key = "amazon linux 2"; }
  else if (name === "centos") { if (/^(?:centos)?7\b/.test(tag)) distro = "centos", key = "centos linux 7"; }
  if (!distro) { // variant tags on any image: node:18-bullseye, x:1.0-alpine3.18
    if (m = tag.match(/-(stretch|buster|bullseye|bookworm)(?:-slim)?\b/)) distro = "debian", key = m[1];
    else if (m = tag.match(/-alpine3\.(1[7-9]|2[0-2])\b/)) distro = "alpine", key = `v3.${m[1]}`;
  }
  return distro ? D.find(i => i.distro === distro && (i.id === key || i.version === key)) ?? null : null;
}
function baseImageHits(path, line, text) {
  if (!DOCKERFILE.test(path) || line.includes("{{")) return [];
  const m = line.match(/^\s*FROM\s+(?:--platform=\S+\s+)?(\S+)/i);
  if (!m) return [];
  let img = m[1].replace(/\$\{?(\w+)\}?/g, (s, v) => text.match(new RegExp(`^\\s*ARG\\s+${v}=(\\S+)`, "m"))?.[1] ?? s);
  if (img.includes("$")) return [];
  img = img.split("@")[0].replace(/^(?:[\w.-]+(?::\d+)?\/)+/, ""); // registry/path prefix -> name:tag
  const parts = img.split(":"), name = parts[0].toLowerCase(), tag = (parts[1] ?? "latest").toLowerCase();
  const e = imageEntry(name, tag);
  if (!e || fmtDays(e.eol) > 183) return [];
  const d = fmtDays(e.eol), disp = imgName(e);
  const ended = e.distro === "debian" || e.distro === "ubuntu" ? "free security support" : null;
  const last = text.split("\n").filter(l => /^\s*FROM\s/i.test(l)).pop() === line;
  return [{ category: "Base images", provider: DISTRO_PROVIDER[e.distro], id: disp, date: e.eol, tier: "eol", effect: "unsupported", replacement: e.replacement, source: e.source,
    message: `${disp} ${ended ? `${ended} ${d > 0 ? "ends" : "ended"} on ${e.eol}${d > 0 ? ` (${d} days)` : ""} (paid extended support exists)` : `${d > 0 ? "reaches end of life" : "reached end of life"} on ${e.eol}${d > 0 ? ` (${d} days)` : ""}`}. Move to ${e.replacement}.${last ? "" : " This looks like a build stage; the image you ship may differ."}` }];
}

// --- Kubernetes removed apiVersions -------------------------------------------------------------
const YAML = /\.ya?ml$/;
// Precompute each apiVersion line's document kind and Helm guard once per file text; an
// occurrence counter then maps each same-content line to its real index (scanText calls us
// in line order, and the counter wraps so re-scanning the same text still works).
function k8sPrecompute(text) {
  const lines = text.split("\n");
  const seps = lines.map((l, i) => /^---\s*$/.test(l) ? i : -1).filter(i => i >= 0);
  const docKind = i => {
    const s = seps.filter(x => x < i).pop() ?? -1, e = seps.find(x => x > i) ?? lines.length;
    for (let j = s + 1; j < e; j++) { const k = lines[j].match(/^kind:\s*["']?(\w+)/); if (k) return k[1]; }
    return null;
  };
  return lines.map((line, i) => {
    const m = line.match(/^apiVersion:\s*["']?([\w./-]+)["']?\s*(#.*)?$/);
    let hit = null;
    if (m) {
      let skip = line.includes("{{");
      for (let p = i - 1; p >= 0 && !skip; p--) {
        if (!lines[p].trim()) continue;
        skip = (lines[p].includes("{{") && /Capabilities|semverCompare|KubeVersion/.test(lines[p])) || /\{\{-?\s*else\b/.test(lines[p]);
        break;
      }
      const kind = docKind(i);
      const e = !skip && kind && (DATA.k8s ?? []).find(k => k.id === m[1] && k.kinds.includes(kind));
      if (e) hit = { category: "Removed APIs", provider: "Kubernetes", id: `${e.id} ${kind}`, date: e.removed, tier: "eol", effect: "fails", replacement: e.replacement, source: e.source,
        message: `${e.id} ${kind} is not served since Kubernetes ${e.removed_in}${e.removed ? ` (released ${e.removed})` : ""}; applying it fails on any cluster at ${e.removed_in} or later. Use ${e.replacement}.` };
    }
    return { i, line, hit };
  }).filter(r => /^apiVersion:/.test(r.line));
}
// Memoized per-text occurrence lookup: rows = per-line results, counts = consumed occurrences.
const occurrence = (cache, text, compute, line) => {
  if (cache.text !== text) { cache.text = text; cache.rows = compute(text); cache.counts = new Map(); }
  const idxs = cache.rows.filter(r => r.line === line).map(r => r.i);
  if (!idxs.length) return null;
  const k = cache.counts.get(line) ?? 0;
  cache.counts.set(line, k + 1);
  return cache.rows.find(r => r.i === idxs[k % idxs.length]);
};
const k8sCache = {};
function k8sHits(path, line, text) {
  if (!YAML.test(path) || path.includes(".github/workflows/") || /(^|\/)(third_party|vendor)\//.test(path)) return [];
  if (!/^kind:/m.test(text)) return [];
  const r = occurrence(k8sCache, text, k8sPrecompute, line);
  return r?.hit ? [r.hit] : [];
}

// --- Web frameworks (Django, Rails, Spring Boot, Angular) ---------------------------------------
const FW_NAME = { django: "Django", rails: "Rails", "spring-boot": "Spring Boot", angular: "Angular" };
const fwEntry = (product, cycle) => (DATA.frameworks ?? []).find(f => f.product === product && String(f.id) === String(cycle));
function fwHit(e) {
  if (!e) return null;
  const d = fmtDays(e.eol);
  if (d > 183) return null;
  const name = FW_NAME[e.product] ?? e.product;
  return { category: "Frameworks", provider: name, id: `${name} ${e.id}`, date: e.eol, tier: "eol", effect: "unsupported", replacement: e.replacement, source: e.source,
    message: `${name} ${e.id} open-source support ${d > 0 ? `ends on ${e.eol} (${d} days)` : `ended on ${e.eol}`} (paid support may exist). Move to ${e.replacement}.` };
}
const REQ_TXT = /(^|\/)[\w.-]*requirements[^/]*\.txt$|(^|\/)requirements\/[^/]+\.txt$|(^|\/)setup\.cfg$/;
const PY_META = /(^|\/)Pipfile$|(^|\/)pyproject\.toml$/;
const pomCache = {};
function pomPrecompute(text) {
  const lines = text.split("\n");
  return lines.map((line, i) => {
    let hit = null;
    if (/<artifactId>spring-boot-(?:starter-parent|dependencies)<\/artifactId>/.test(line)) {
      let seg = "";
      for (let j = i; j < lines.length && !(j > i && /<\/parent>|<\/dependency>/.test(lines[j])); j++) seg += lines[j] + "\n";
      hit = fwHit(fwEntry("spring-boot", seg.match(/<version>(\d+\.\d+)/)?.[1]));
    }
    return { i, line, hit };
  }).filter(r => r.hit !== undefined && /<artifactId>spring-boot-(?:starter-parent|dependencies)<\/artifactId>/.test(r.line));
}
function frameworkHits(path, line, text) {
  const out = [];
  if (REQ_TXT.test(path) || PY_META.test(path)) {
    let v = line.match(/^\s*[Dd]jango\s*(?:\[[^\]]*\])?\s*==\s*(\d+\.\d+)/)?.[1]
         ?? line.match(/^\s*[Dd]jango\s*(?:\[[^\]]*\])?\s*~=\s*(\d+\.\d+)\.\d+/)?.[1]; // ~= needs 3 parts
    if (!v && PY_META.test(path)) v = line.match(/["']?[Dd]jango["']?\s*(?:=\s*)?["'](?:==)?\s*(\d+\.\d+)(?:\.\d+)?["']/)?.[1]
      ?? line.match(/["']?[Dd]jango["']?\s*(?:=\s*)?["']~=\s*(\d+\.\d+)\.\d+["']/)?.[1] // ^X.Y allows newer minors
      ?? line.match(/["'][Dd]jango\s*(?:\[[^\]]*\])?\s*(?:==\s*(\d+\.\d+)|~=\s*(\d+\.\d+)\.\d+)[\d.*]*["']/)?.slice(1).find(Boolean); // PEP 621 "Django==4.2.7"
    eol(fwHit(fwEntry("django", v)), out);
  } else if (/(^|\/)Gemfile\.lock$/.test(path)) {
    eol(fwHit(fwEntry("rails", line.match(/^ {4}rails \((\d+\.\d+)\./)?.[1])), out);
  } else if (/(^|\/)Gemfile$/.test(path)) {
    eol(fwHit(fwEntry("rails", line.match(/^\s*gem\s+['"]rails['"]\s*,\s*['"](?:~>\s*|=\s*)?(\d+\.\d+)\.\d+/)?.[1])), out);
  } else if (/(^|\/)pom\.xml$/.test(path)) {
    const r = occurrence(pomCache, text, pomPrecompute, line);
    eol(r?.hit ?? null, out);
  } else if (/(^|\/)build\.gradle(?:\.kts)?$/.test(path)) {
    const v = line.match(/id\s*\(?\s*["']org\.springframework\.boot["']\s*\)?\s*version\s*["'](\d+\.\d+)/)?.[1]
           ?? line.match(/spring-boot-gradle-plugin:(\d+\.\d+)/)?.[1];
    eol(fwHit(fwEntry("spring-boot", v)), out);
  } else if (PKG_JSON.test(path)) {
    const deps = pkgDeps(text);
    const spec = deps?.["@angular/core"];
    if (spec != null && !/[><*|]/.test(spec) && !/latest|workspace:/.test(spec)) {
      const v = spec.match(/^[\^~]?(\d+)\./)?.[1];
      if (v && new RegExp(`"@angular/core"\\s*:\\s*"${spec.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}"`).test(line))
        eol(fwHit(fwEntry("angular", v)), out);
    }
  }
  return out;
}

// --- Node/PHP/Ruby version declarations ---------------------------------------------------------
// A constraint only fires when every cycle it allows is EOL-or-within-window: exact pins or
// ranges confined to one cycle family. Lower bounds, unions and wildcards never fire.
const esc = s => String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const allEol = (product, cycles, eolHit) => cycles.length > 0 && cycles.every(c => eolHit(product, c));
function declHits(path, line, text, eolHit) {
  const out = [];
  if (PKG_JSON.test(path)) {
    let j; try { j = JSON.parse(text); } catch { j = null; }
    const spec = j?.engines?.node;
    if (spec != null) {
      const m = String(spec).match(/^[\^~]?v?(\d+)(?:\.(?:\d+|x))*$/);
      if (m && (line.includes('"engines"') || text.indexOf('"engines"') < text.indexOf(line))
        && new RegExp(`"node"\\s*:\\s*"${esc(spec)}"`).test(line))
        eol(eolHit("nodejs", m[1]), out);
    }
  } else if (/(^|\/)netlify\.toml$/.test(path)) {
    const m = line.match(/^\s*NODE_VERSION\s*=\s*["']v?(\d+)/);
    if (m) eol(eolHit("nodejs", m[1]), out);
  } else if (/(^|\/)vercel\.json$/.test(path)) {
    const m = line.match(/"nodeVersion"\s*:\s*"(\d+)/);
    if (m) eol(eolHit("nodejs", m[1]), out);
  } else if (/(^|\/)composer\.json$/.test(path)) {
    let j; try { j = JSON.parse(text); } catch { j = null; }
    const specs = [j?.require?.php, j?.config?.platform?.php].filter(s => typeof s === "string");
    for (const spec of specs) {
      const cycle = phpAllowed(spec, eolHit);
      if (cycle && new RegExp(`"php"\\s*:\\s*"${esc(spec)}"`).test(line)) eol(eolHit("php", cycle), out);
    }
  } else if (/(^|\/)Gemfile$/.test(path)) {
    const m = line.match(/^\s*ruby\s+['"](~>\s*)?(\d+\.\d+)(\.\d+)?['"]/);
    if (m) {
      let cycles = [m[2]];
      if (m[1] && !m[3]) cycles = (DATA.eol.ruby ?? []).map(([c]) => c).filter(c => c.startsWith(m[2].split(".")[0] + ".") && c >= m[2]);
      const cycle = allEol("ruby", cycles, eolHit) ? cycles.sort().pop() : null;
      if (cycle) eol(eolHit("ruby", cycle), out);
    }
  }
  return out;
}
// The cycle a composer php constraint collapses to, or null. `^7.2`/`~7.2` allow every 7.x >= 7.2
// (fire only if all are EOL, report the highest); `~8.1.0`/`8.1.*`/`8.1`/`8.1.0` pin cycle 8.1.
function phpAllowed(spec, eolHit) {
  const t = spec.trim();
  if (!/^[~^]?v?\d+\.\d+(?:\.\d+|\.\*)?$/.test(t)) return null; // skips >=, ||, bare *, spaces, commas
  const nums = t.replace(/^[~^]v?/, "").replace(/\.\*$/, "").split(".");
  const base = `${nums[0]}.${nums[1]}`;
  const range = t.startsWith("^") || (t.startsWith("~") && nums.length === 2);
  if (!range) return eolHit("php", base) ? base : null;
  const allowed = (DATA.eol.php ?? []).map(([c]) => c).filter(c => c.startsWith(nums[0] + ".") && c >= base);
  return allEol("php", allowed, eolHit) ? allowed.sort().pop() : null;
}

// --- Vendor JDK images and pins (Temurin, Microsoft OpenJDK, Oracle JDK) -------------------------
const JDK_VENDOR = { temurin: "Eclipse Temurin", "microsoft-openjdk": "Microsoft Build of OpenJDK", "oracle-jdk": "Oracle JDK" };
const JDK_SHORT = { temurin: "Temurin", "microsoft-openjdk": "Microsoft OpenJDK", "oracle-jdk": "Oracle JDK" };
function jdkHit(vendor, n) {
  const e = (DATA.jdks ?? []).find(j => j.vendor === vendor && j.id === n);
  if (!e || fmtDays(e.eol) > 183) return null;
  const msg = vendor === "oracle-jdk"
    ? `Oracle Premier Support for JDK ${n} ${fmtDays(e.eol) > 0 ? "ends" : "ended"} on ${e.eol} (Extended Support is paid). Move to ${e.replacement}.`
    : `${JDK_VENDOR[vendor]} ${n} ${fmtDays(e.eol) > 0 ? "reaches end of support" : "reached end of support"} on ${e.eol}. Move to ${e.replacement}.`;
  return { category: "Runtimes", provider: JDK_VENDOR[vendor], id: `${JDK_SHORT[vendor]} ${n}`, date: e.eol, tier: "eol", effect: "unsupported", replacement: e.replacement, source: e.source, message: msg };
}
const SDKMAN_V = { tem: "temurin", ms: "microsoft-openjdk", oracle: "oracle-jdk" };
const TOOLV_V = { temurin: "temurin", microsoft: "microsoft-openjdk", oracle: "oracle-jdk" };
function jdkHits(path, line, text) {
  const out = [];
  if (DOCKERFILE.test(path)) {
    if (line.includes("{{")) return out;
    let v, vendor;
    if (v = line.match(/^\s*FROM\s+(?:--platform=\S+\s+)?(?:[\w.-]+\/)*eclipse-temurin:(\d+)/)) vendor = "temurin";
    else if (v = line.match(/^\s*FROM\s+(?:--platform=\S+\s+)?mcr\.microsoft\.com\/openjdk\/jdk:(\d+)/)) vendor = "microsoft-openjdk";
    else if (v = line.match(/^\s*FROM\s+(?:--platform=\S+\s+)?container-registry\.oracle\.com\/java\/jdk:(\d+)/)) vendor = "oracle-jdk";
    if (v) eol(jdkHit(vendor, v[1]), out);
  } else if (/(^|\/)\.sdkmanrc$/.test(path)) {
    const m = line.match(/^java=(\d+)[\w.]*-(tem|ms|oracle)\b/);
    if (m) eol(jdkHit(SDKMAN_V[m[2]], m[1]), out);
  } else if (/(^|\/)\.tool-versions$/.test(path)) {
    const m = line.match(/^java\s+(temurin|microsoft|oracle)-(\d+)/);
    if (m) eol(jdkHit(TOOLV_V[m[1]], m[2]), out);
  }
  return out;
}

const MORE_RULES = [dotnetHits, goHits, awsSdkHits, baseImageHits, k8sHits, frameworkHits, declHits, jdkHits];

export function moreHits(path, line, text, eolHit) {
  if (COMMENT.test(line)) return [];
  const out = [];
  for (const r of MORE_RULES) out.push(...r(path, line, text, eolHit));
  return out;
}

// Rows for coverage() in checks.js, one per new data family that shipped.
export function moreCoverage() {
  const rows = [];
  const uniq = a => [...new Set(a.filter(Boolean))];
  const FW_NAME = { django: "Django", rails: "Rails", "spring-boot": "Spring Boot", angular: "Angular" };
  const JDK_VENDOR = { temurin: "Eclipse Temurin", "microsoft-openjdk": "Microsoft Build of OpenJDK", "oracle-jdk": "Oracle JDK" };
  const fw = DATA.frameworks ?? [], libs = DATA.libraries ?? [];
  if (fw.length + libs.length)
    rows.push({ category: "Frameworks", count: fw.length + libs.length,
      what: [...uniq(fw.map(f => FW_NAME[f.product] ?? f.product)), ...libs.map(l => l.name)].join(", "),
      sources: uniq([...fw.map(f => f.source), ...libs.map(l => l.source)]) });
  if (DATA.images?.length)
    rows.push({ category: "Base images", count: DATA.images.length,
      what: uniq(DATA.images.map(i => i.distro)).join(", "), sources: uniq(DATA.images.map(i => i.source)) });
  if (DATA.jdks?.length)
    rows.push({ category: "Runtimes", count: DATA.jdks.length,
      what: uniq(DATA.jdks.map(j => JDK_VENDOR[j.vendor] ?? j.vendor)).join(", "), sources: uniq(DATA.jdks.map(j => j.source)) });
  if (DATA.k8s?.length)
    rows.push({ category: "Removed APIs", count: DATA.k8s.length,
      what: "Kubernetes apiVersions no longer served", sources: uniq(DATA.k8s.map(k => k.source)) });
  return rows;
}

export function mergeCoverage(rows) {
  const out = [];
  for (const r of rows) {
    const x = out.find(c => c.category === r.category);
    if (x) { x.count += r.count; x.what = [x.what, r.what].filter(Boolean).join(", "); x.sources = [...new Set([...x.sources, ...r.sources])]; }
    else out.push({ ...r });
  }
  return out;
}
