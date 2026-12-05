// End-to-end test of private-repo support in index.html.
// Headless Chrome + CDP only (built-in WebSocket/fetch). No local web server:
// every request is answered through Fetch.fulfillRequest / continueRequest / failRequest.
// Run: node eval-private/e2e.mjs
import { spawn } from "node:child_process";
import { readFileSync, writeFileSync, rmSync, mkdirSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const OUT = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.dirname(OUT);
const PROFILE = path.join(OUT, ".chrome-profile");
const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const FAKE = "github_pat_FAKE_TEST_ONLY";
const ORIGIN = "https://specfaro.test";
const PORT = 9441;
const sleep = ms => new Promise(r => setTimeout(r, ms));

// ---------- CDP plumbing ----------
class CDP {
  constructor(ws) {
    this.ws = ws; this.id = 0; this.pending = new Map(); this.handlers = new Map();
    ws.onmessage = e => {
      const m = JSON.parse(e.data);
      if (m.id && this.pending.has(m.id)) { const { res, rej } = this.pending.get(m.id); this.pending.delete(m.id); m.error ? rej(new Error(m.error.message)) : res(m.result); }
      else if (m.method) for (const h of this.handlers.get(m.method) || []) h(m.params);
    };
  }
  send(method, params = {}) { return new Promise((res, rej) => { const id = ++this.id; this.pending.set(id, { res, rej }); this.ws.send(JSON.stringify({ id, method, params })); }); }
  on(method, fn) { this.handlers.set(method, [...(this.handlers.get(method) || []), fn]); }
}
async function connect(wsUrl) {
  const ws = new WebSocket(wsUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  return new CDP(ws);
}

// ---------- fixtures ----------
const BODIES = {
  "package.json": '{\n  "dependencies": {\n    "@angular/core": "^20.1.0"\n  }\n}\n',
  "src/llm.ts": 'import OpenAI from "openai";\nconst client = new OpenAI();\nexport const ask = msgs => client.chat.completions.create({ model: "gpt-5", messages: msgs });\n',
  "README.md": "# private-app\n",
};
const shaOf = p => "sha-" + p.replace(/\W/g, "");
const treeFor = files => ({ tree: files.map(p => ({ path: p, type: "blob", size: BODIES[p]?.length ?? 20, sha: shaOf(p) })) });
const SMALL_TREE = treeFor(Object.keys(BODIES));
const BIG_FILES = Array.from({ length: 800 }, (_, i) => `src/f${i}.js`).concat(Object.keys(BODIES));
const BIG_TREE = treeFor(BIG_FILES);

// ---------- routing state (mutated per scenario) ----------
let mode = "ok";          // github tree behaviour: ok | 404 | 401
let liveGithub = false;   // continueRequest to the real network
let blobDelay = 0;        // ms delay applied to blob responses (timing runs)
let serveMaxFiles = 0;    // if set, serve index.html with MAX_FILES patched
let trackPatch = false;   // serve index.html with a live trackUrl
const requests = [];      // every paused request: {url, method, auth, ok}
const cors = [
  { name: "Access-Control-Allow-Origin", value: ORIGIN },
  { name: "Access-Control-Expose-Headers", value: "x-ratelimit-remaining, x-ratelimit-reset" },
];

let cdp;
const fulfill = (requestId, code, body = "", ctype = "text/plain", extra = []) =>
  cdp.send("Fetch.fulfillRequest", { requestId, responseCode: code, responseHeaders: [...cors, { name: "Content-Type", value: ctype }, ...extra], body: Buffer.from(body).toString("base64") });

const CT = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".png": "image/png", ".css": "text/css" };
function servePage(requestId, u) {
  let p = decodeURIComponent(u.pathname.replace(/^\/deadline\/?/, ""));
  if (p === "" || p === "/") p = "index.html";
  if (p.includes("..")) return cdp.send("Fetch.failRequest", { requestId, errorReason: "AccessDenied" });
  const f = path.join(ROOT, p);
  if (!existsSync(f)) return cdp.send("Fetch.failRequest", { requestId, errorReason: "FileNotFound" });
  let body = readFileSync(f);
  if (p === "index.html") {
    let html = body.toString();
    if (trackPatch) html = html.replace('trackUrl: ""', 'trackUrl: "https://track.test/exec"'); // test-only: point tracking at a fixture host
    if (serveMaxFiles) html = html.replace("MAX_FILES = 400", `MAX_FILES = ${serveMaxFiles}`);
    body = Buffer.from(html);
  }
  return cdp.send("Fetch.fulfillRequest", { requestId, responseCode: 200, responseHeaders: [{ name: "Content-Type", value: CT[path.extname(f)] || "application/octet-stream" }], body: body.toString("base64") });
}
function serveGithub(requestId, u, req) {
  if (u.host === "track.test") return fulfill(requestId, 200, "{}");
  if (req.method === "OPTIONS") // CORS preflight for the Authorization header
    return fulfill(requestId, 204, "", "text/plain", [
      { name: "Access-Control-Allow-Headers", value: "Authorization, Accept" },
      { name: "Access-Control-Allow-Methods", value: "GET" }]);
  if (u.host === "api.github.com") {
    const m = u.pathname.match(/^\/repos\/([\w.-]+\/[\w.-]+)\/git\/(trees\/HEAD|blobs\/([\w-]+))/);
    if (!m) return fulfill(requestId, 404, "{}");
    if (m[2].startsWith("trees")) {
      if (mode === "404") return fulfill(requestId, 404, '{"message":"Not Found"}', "application/json");
      if (mode === "401") return fulfill(requestId, 401, '{"message":"Bad credentials"}', "application/json");
      return fulfill(requestId, 200, JSON.stringify(m[1] === "acme/big-app" ? BIG_TREE : SMALL_TREE), "application/json");
    }
    const p = Object.keys(BODIES).find(k => shaOf(k) === m[3]) ?? `src/f${m[3].replace(/\D/g, "")}.js`;
    const body = BODIES[p] ?? `// ${p}\n`;
    if (blobDelay) return sleep(blobDelay).then(() => fulfill(requestId, 200, body));
    if ((req.headers.Accept || "").includes("vnd.github.raw")) return fulfill(requestId, 200, body);
    return fulfill(requestId, 200, JSON.stringify({ content: Buffer.from(body).toString("base64"), encoding: "base64" }), "application/json");
  }
  if (u.host === "raw.githubusercontent.com") { // /owner/repo/branch/path
    const p = u.pathname.split("/").slice(4).join("/");
    const body = BODIES[p] ?? `// ${p}\n`;
    return fulfill(requestId, 200, body);
  }
  return cdp.send("Fetch.failRequest", { requestId, errorReason: "ConnectionRefused" });
}
async function onPaused(p) {
  const { requestId, request: req } = p;
  const u = new URL(req.url);
  const authHeader = Object.entries(req.headers).find(([k]) => /^authorization$/i.test(k))?.[1];
  requests.push({ url: req.url, host: u.host, method: req.method, auth: authHeader === `Bearer ${FAKE}` ? true : (authHeader ? "other" : false), body: req.postData });
  try {
    if (u.host === "specfaro.test" && u.pathname === "/favicon.ico") return await fulfill(requestId, 204, "");
    if (u.host === "specfaro.test") return await servePage(requestId, u);
    if (liveGithub && (u.host === "api.github.com" || u.host === "raw.githubusercontent.com"))
      return await cdp.send("Fetch.continueRequest", { requestId });
    if (u.host === "api.github.com" || u.host === "raw.githubusercontent.com" || u.host === "track.test") return await serveGithub(requestId, u, req);
    return await cdp.send("Fetch.failRequest", { requestId, errorReason: "Failed" }); // fonts etc: no real network
  } catch (e) { console.log("route error", req.url, e.message); }
}

// ---------- scenario helpers ----------
const evalJs = expr => cdp.send("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true }).then(r => r.result?.value);
async function until(expr, timeout = 30000, label = expr) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) { if (await evalJs(expr)) return Date.now() - t0; await sleep(150); }
  throw new Error("timeout waiting for " + label);
}
async function nav(url, preScript) {
  if (preScript !== undefined) await cdp.send("Page.addScriptToEvaluateOnNewDocument", { source: preScript });
  await cdp.send("Page.navigate", { url });
  await until(`document.readyState === "complete" && !!document.getElementById("out")`);
}
// Capture a clip in page coordinates (from getBoundingClientRect + scrollY), even below the fold.
const shot = async (name, expr) => {
  const r = JSON.parse(await evalJs(`JSON.stringify(${expr})`));
  writeFileSync(path.join(OUT, name), Buffer.from((await cdp.send("Page.captureScreenshot",
    { format: "png", captureBeyondViewport: true, clip: { x: 0, y: r.y, width: Math.min(1000, r.w), height: r.h, scale: 1 } })).data, "base64"));
};
const SPAN = els => `(() => { const rs = ${els}.map(s => document.querySelector(s).getBoundingClientRect()); const top = Math.min(...rs.map(r => r.top)) + scrollY, bot = Math.max(...rs.map(r => r.bottom)) + scrollY; return { y: Math.max(0, top - 8), w: document.documentElement.scrollWidth, h: bot - top + 16 }; })()`;
const results = [];
const check = (name, ok, evidence) => { results.push([name, ok, evidence]); console.log(`${ok ? "PASS" : "FAIL"} ${name} — ${evidence}`); };
const scanDone = `document.getElementById("out").innerHTML.length > 10 || /can't|failed|limit|rejected/i.test(document.getElementById("status").textContent)`;

// ---------- run ----------
mkdirSync(PROFILE, { recursive: true });
const chrome = spawn(CHROME, ["--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${PROFILE}`, "--no-first-run", "about:blank"], { stdio: "ignore" });
let exitCode = 0;
try {
  let targets;
  for (let i = 0; i < 60; i++) { try { targets = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); break; } catch { await sleep(250); } }
  const page = targets.find(t => t.type === "page");
  cdp = await connect(page.webSocketDebuggerUrl);
  cdp.on("Fetch.requestPaused", p => { onPaused(p); });
  await cdp.send("Fetch.enable", { patterns: [{ urlPattern: "*" }] });
  await cdp.send("Page.enable");
  await cdp.send("Runtime.enable");
  await cdp.send("Network.enable");
  let treeLatency = 0, tSent = 0;
  cdp.on("Network.requestWillBeSent", p => { if (p.request.url.includes("/git/trees/")) tSent = p.timestamp; });
  cdp.on("Network.responseReceived", p => { if (p.response.url.includes("/git/trees/") && tSent) treeLatency = Math.round((p.timestamp - tSent) * 1000); });

  const S = "?repo=";
  const LIVE_ONLY = process.argv.includes("--live-only");
  if (!LIVE_ONLY) {
  // (a) no token, tree 404 -> guidance
  mode = "404"; requests.length = 0;
  await nav(`${ORIGIN}/deadline/${S}acme/private-app`, `localStorage.clear()`);
  await until(`document.getElementById("private").style.display === "block"`);
  const aInfo = await evalJs(`JSON.stringify({priv: getComputedStyle(document.getElementById("private")).display, wf: document.getElementById("wf").textContent, tok: !!document.getElementById("privtoken"), status: document.getElementById("status").textContent})`).then(JSON.parse);
  await evalJs(`navigator.clipboard.writeText = t => { window.__clip = t; return Promise.resolve(); }`);
  await evalJs(`document.getElementById("copywf").click()`);
  await until(`!!window.__clip`);
  const clip = await evalJs(`window.__clip`);
  check("a: 404 no-token guidance", aInfo.priv !== "none" && aInfo.wf.includes("actions/checkout@v7") && aInfo.wf.includes("koopatroopa787/deadline-check@v1") && aInfo.tok && /misspelled, or it's private/.test(aInfo.status) && clip === aInfo.wf,
    `#private=${aInfo.priv}, snippet has checkout@v7, clipboard === pre (${clip.length} chars), status="${aInfo.status}"`);
  await shot("a-private-guidance.png", SPAN(`["#private", "#status"]`));

  // (b)+(f) token scan, trackUrl patched to a fixture host
  mode = "ok"; trackPatch = true; requests.length = 0;
  await nav(`${ORIGIN}/deadline/${S}acme/private-app`, `localStorage.clear(); localStorage.setItem("gh_token", "${FAKE}");`);
  await until(scanDone, 60000, "scan results");
  const b = await evalJs(`JSON.stringify({out: document.getElementById("out").innerText, cache: Object.keys(localStorage).filter(k => k.startsWith("scan2:")), links: [...document.querySelectorAll("#out a[href]")].map(a => a.href)})`).then(JSON.parse);
  const apiReqs = requests.filter(r => r.host === "api.github.com" && r.method === "GET");
  const rawReqs = requests.filter(r => r.host === "raw.githubusercontent.com");
  const trackPosts = requests.filter(r => r.host === "track.test");
  const leaks = b.links.filter(h => h.includes("private-app") && !h.startsWith("https://github.com/"));
  check("b: token scan via blob API", apiReqs.length > 0 && apiReqs.every(r => r.auth === true) && rawReqs.length === 0 && b.out.includes("@angular/core") && b.out.includes("gpt-5") && b.cache.length === 0,
    `${apiReqs.length} api.github.com GETs all-auth=${apiReqs.every(r => r.auth === true)}, ${rawReqs.length} raw, cache=${b.cache.length}, out="${b.out.replace(/\n/g, " ").slice(0, 140)}"`);
  const trackLeak = trackPosts.some(r => (r.body ?? "").includes("private-app"));
  check("f: private scan leaks nothing", leaks.length === 0 && !trackLeak,
    `non-github links containing "private-app": ${leaks.length}; track posts: ${trackPosts.length}, repo name in body: ${trackLeak}`);
  await shot("b-token-scan.png", `(() => { const top = document.getElementById("status").getBoundingClientRect().top + scrollY; const hs = [...document.querySelectorAll("#out .hit")]; const bot = ((hs.at(-1) ?? document.getElementById("out")).getBoundingClientRect().bottom) + scrollY; return { y: Math.max(0, top - 8), w: document.documentElement.scrollWidth, h: bot - top + 16 }; })()`);

  // (c) token + 401
  trackPatch = false; mode = "401"; requests.length = 0;
  await nav(`${ORIGIN}/deadline/${S}acme/private-app`, `localStorage.clear(); localStorage.setItem("gh_token", "${FAKE}");`);
  await until(`document.getElementById("status").textContent.includes("rejected")`);
  check("c: 401 clears token", (await evalJs(`localStorage.getItem("gh_token")`)) === null && (await evalJs(`document.getElementById("status").textContent`)).includes("rejected"),
    `gh_token null, status="${await evalJs(`document.getElementById("status").textContent`)}"`);

  // (d) token + 404
  mode = "404"; requests.length = 0;
  await nav(`${ORIGIN}/deadline/${S}acme/private-app`, `localStorage.clear(); localStorage.setItem("gh_token", "${FAKE}");`);
  await until(`document.getElementById("status").textContent.includes("can't see")`);
  const dStatus = await evalJs(`document.getElementById("status").textContent`);
  const dRepo = await evalJs(`document.getElementById("patrepo").textContent`);
  check("d: token 404 says token can't see", dStatus.includes("can't see") && !/misspelled/i.test(dStatus) && (await evalJs(`document.getElementById("token").style.display`)) === "block" && dRepo === "acme/private-app",
    `status="${dStatus}", #token open, patrepo="${dRepo}"`);

  // (e) forget token
  await evalJs(`localStorage.clear(); localStorage.setItem("gh_token", "${FAKE}")`);
  await nav(`${ORIGIN}/deadline/`, `localStorage.clear(); localStorage.setItem("gh_token", "${FAKE}");`);
  await evalJs(`document.getElementById("privlink").click(); document.getElementById("privtoken").click()`);
  const eVisible = await evalJs(`getComputedStyle(document.getElementById("forget")).display !== "none"`);
  await evalJs(`document.getElementById("forget").click()`);
  check("e: forget token", eVisible && (await evalJs(`localStorage.getItem("gh_token")`)) === null && (await evalJs(`document.getElementById("status").textContent`)) === "Token forgotten.",
    `button visible=${eVisible}, gh_token null, status="Token forgotten."`);

  // token never leaves api.github.com (all recorded requests)
  const badAuth = requests.filter(r => r.host !== "api.github.com" && r.auth);
  check("f2: fake token only to api.github.com", badAuth.length === 0 && requests.filter(r => r.auth === true).length > 0,
    `${requests.filter(r => r.auth === true).length} authed requests, all to api.github.com; authed elsewhere: ${badAuth.length}`);

  // (g) public repo, no token
  mode = "ok"; requests.length = 0;
  await nav(`${ORIGIN}/deadline/${S}acme/public-app`, `localStorage.clear()`);
  await until(scanDone, 60000, "scan results");
  const gApi = requests.filter(r => r.host === "api.github.com" && r.method === "GET"), gRaw = requests.filter(r => r.host === "raw.githubusercontent.com");
  const gOut = await evalJs(`document.getElementById("out").innerText`);
  check("g: public repo anonymous", gApi.length === 1 && gRaw.length >= 2 && gOut.includes("gpt-5"),
    `${gApi.length} api request (tree), ${gRaw.length} raw file reads, out="${gOut.replace(/\n/g, " ").slice(0, 140)}"`);

  // (h) 390px layout with #private open
  mode = "404";
  await cdp.send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await nav(`${ORIGIN}/deadline/${S}acme/missing-app`, `localStorage.clear()`);
  await until(`document.getElementById("private").style.display === "block"`);
  const sw = await evalJs(`document.documentElement.scrollWidth`);
  check("h: 390px no overflow", sw <= 390, `scrollWidth=${sw}`);
  await cdp.send("Emulation.clearDeviceMetricsOverride");
  } // end if (!LIVE_ONLY)

  // live smoke test: real GitHub, anonymous
  liveGithub = true; mode = "ok"; requests.length = 0;
  await nav(`${ORIGIN}/deadline/${S}AshutoshViramgama/panda-ui-docs`, `localStorage.clear()`);
  let liveOk = true, liveOut = "", liveStatus = "";
  try { await until(scanDone, 120000, "live scan"); liveOut = await evalJs(`document.getElementById("out").innerText`); }
  catch (e) { liveOk = false; }
  liveStatus = await evalJs(`document.getElementById("status").textContent`);
  const liveApi = requests.filter(r => r.host === "api.github.com").length, liveRaw = requests.filter(r => r.host === "raw.githubusercontent.com").length;
  const liveScanned = /(\d+) files? on the default branch/.exec(liveOut)?.[1] ?? /(\d+) files/.exec(liveOut)?.[1];
  check("live: public repo smoke", liveOk && liveOut.length > 10 && liveApi >= 1,
    `api requests=${liveApi}, raw requests=${liveRaw}, tree latency=${treeLatency}ms, files scanned=${liveScanned ?? "?"}, status="${liveStatus}", out="${liveOut.replace(/\n/g, " ").slice(0, 140)}"`);
  liveGithub = false;

  // timing: 800-file tree, blobs delayed by measured latency (min 150ms)
  if (!LIVE_ONLY) {
  const L = Math.max(150, treeLatency || 150);
  for (const max of [400, 800]) {
    serveMaxFiles = max; blobDelay = L; mode = "ok"; requests.length = 0;
    const t0 = Date.now();
    await nav(`${ORIGIN}/deadline/${S}acme/big-app`, `localStorage.clear(); localStorage.setItem("gh_token", "${FAKE}");`);
    await until(scanDone, 300000, `timing scan ${max}`);
    const wall = Date.now() - t0;
    const blobs = requests.filter(r => r.url.includes("/git/blobs/")).length;
    console.log(`TIMING files=${max} blobs=${blobs} wall=${wall}ms delay/blob=${L}ms`);
    results.push([`timing ${max} files`, true, `wall=${wall}ms for ${blobs} blob reads @ ${L}ms each`]);
  }
  serveMaxFiles = 0; blobDelay = 0;
  }

  const fails = results.filter(r => !r[1]);
  console.log(`\n${results.length - fails.length}/${results.length} checks passed`);
  exitCode = fails.length ? 1 : 0;
} catch (e) { console.log("FATAL", e); exitCode = 2; }
finally { chrome.kill(); await sleep(800); rmSync(PROFILE, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 }); }
process.exit(exitCode);
