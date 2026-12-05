// Headless Chrome e2e for the scan page, via raw CDP (Node 24 built-in WebSocket).
// Serves this folder at https://specfaro.test/deadline/* and mocks /gh/tree/*,
// api.github.com and raw.githubusercontent.com through Fetch interception.
// Run:  node qa/e2e.mjs [dir]          (Chrome; dir = served root, default repo root)
//        node qa/e2e.mjs [dir] --edge   (Edge, subset: happy path + 390px)
import { spawn } from "node:child_process";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2).filter(a => !a.startsWith("-"));
const ROOT = path.resolve(args[0] ?? ".");
const QA = import.meta.dirname;
const EDGE = process.argv.includes("--edge");
const BROWSER = process.env.BROWSER || (EDGE
  ? "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"
  : "C:/Program Files/Google/Chrome/Application/chrome.exe");
const PORT = EDGE ? 9443 : 9442;
const BASE = "https://specfaro.test";
const SHOTS = path.join(QA, "shots");
fs.mkdirSync(SHOTS, { recursive: true });

// ---------------------------------------------------------------- browser ---
const proc = spawn(BROWSER, [
  "--headless=new", `--user-data-dir=${path.join(QA, ".profile" + (EDGE ? "-edge" : ""))}`,
  `--remote-debugging-port=${PORT}`, "--no-first-run", "--no-default-browser-check",
  "--disable-extensions", "--ignore-certificate-errors", "about:blank",
], { stdio: "ignore" });
process.on("exit", () => { try { proc.kill(); } catch {} });

const sleep = ms => new Promise(r => setTimeout(r, ms));
async function browserWs() {
  for (let i = 0; i < 100; i++) {
    try { const j = await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json(); return j.webSocketDebuggerUrl; }
    catch { await sleep(200); }
  }
  throw new Error("browser did not start");
}

// ------------------------------------------------------------------- CDP ---
class CDP {
  constructor(ws) {
    this.ws = ws; this.id = 0; this.map = new Map(); this.listeners = [];
    ws.onmessage = e => {
      const m = JSON.parse(e.data);
      if (m.id && this.map.has(m.id)) { const { res, rej } = this.map.get(m.id); this.map.delete(m.id); m.error ? rej(new Error(m.error.message)) : res(m.result); }
      else this.listeners.forEach(f => f(m));
    };
    ws.onerror = e => console.error("ws error", e.message ?? e);
  }
  send(method, params = {}, sessionId) {
    const id = ++this.id;
    return new Promise((res, rej) => { this.map.set(id, { res, rej }); this.ws.send(JSON.stringify({ id, method, params, sessionId })); });
  }
  on(fn) { this.listeners.push(fn); }
}

// ------------------------------------------------------------------ mocks ---
// Handlers return { status, headers, body } | "fail" (network error) | number ms delay wrapper {delay:{...}}
let mocks = { proxy: null, gh: null, raw: null, delay: {} };
let calls = { gh: 0, proxy: 0, raw: 0, other: 0 };
const resetMocks = (o = {}) => { mocks = { proxy: null, gh: null, raw: null, delay: {}, ...o }; calls = { gh: 0, proxy: 0, raw: 0, other: 0 }; };

const J = o => ({ status: 200, headers: { "content-type": "application/json" }, body: JSON.stringify(o) });
const TREE = files => ({ tree: files.map((p, i) => ({ path: p, type: "blob", size: 100 + i })) });
const defProxy = repo => J(TREE(["app.py", "util.py"]));
const defGh = () => J(TREE(["app.py", "util.py"]));
const defRaw = (p, repo) => ({ status: 200, headers: { "content-type": "text/plain" }, body: p === "app.py" ? 'model = "gpt-5"\nalias = "gpt-4o"\n' : "# nothing\n" });

const MIME = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".png": "image/png", ".css": "text/css" };
function localFile(u) {
  let p = decodeURIComponent(new URL(u).pathname);
  p = p.replace(/^\/deadline\/?/, "/");
  if (p === "/" || p === "") p = "/index.html";
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return { status: 404, body: "nope" };
  return { status: 200, headers: { "content-type": MIME[path.extname(f)] || "application/octet-stream", "cache-control": "no-store" }, body: fs.readFileSync(f) };
}

async function onPaused(cdp, sessionId, ev) {
  const { requestId, request } = ev.params;
  const u = request.url;
  const answer = (resp) => {
    if (resp === "fail") return cdp.send("Fetch.failRequest", { requestId, errorReason: "ConnectionRefused" }, sessionId).catch(() => {});
    const r = resp && resp.body !== undefined ? resp : { status: 200, headers: {}, body: resp ?? "" };
    r.headers = { "access-control-allow-origin": "*", "access-control-expose-headers": "*", ...(r.headers ?? {}) }; // cross-origin mocks must pass CORS
    const body = typeof r.body === "string" ? r.body : r.body;
    return cdp.send("Fetch.fulfillRequest", {
      requestId, responseCode: r.status ?? 200,
      responseHeaders: Object.entries(r.headers ?? {}).map(([name, value]) => ({ name, value: String(value) })),
      body: Buffer.from(body).toString("base64"),
    }, sessionId).catch(() => {});
  };
  try {
    if (request.method === "OPTIONS") return answer({ status: 204, headers: { "access-control-allow-headers": "*", "access-control-allow-methods": "*" }, body: "" });
    const h = u.startsWith(BASE + "/gh/tree/") ? (calls.proxy++, mocks.proxy?.(u.slice(BASE.length + 9)))
      : u.startsWith("https://api.github.com/") ? (calls.gh++, mocks.gh?.(u))
      : u.startsWith("https://raw.githubusercontent.com/") ? (calls.raw++, mocks.raw?.(decodeURIComponent(u.split("/").slice(6).join("/")), u))
      : u.startsWith(BASE + "/") ? (mocks.page?.(u) ?? localFile(u))
      : (calls.other++, mocks.other?.(u));
    if (h === undefined) return cdp.send("Fetch.continueRequest", { requestId }, sessionId).catch(() => {});
    const r = await h;
    if (r && typeof r.delay === "number") { await sleep(r.delay); return answer(r.resp); }
    return answer(r ?? "fail");
  } catch { return answer("fail"); }
}

// ------------------------------------------------------------------- page ---
let cdp, sessionId;
async function newPage() {
  const { targetId } = await cdp.send("Target.createTarget", { url: "about:blank" });
  const { sessionId: sid } = await cdp.send("Target.attachToTarget", { targetId, flatten: true });
  sessionId = sid;
  await cdp.send("Page.enable", {}, sid);
  await cdp.send("Runtime.enable", {}, sid);
  await cdp.send("Fetch.enable", { patterns: [{ urlPattern: "*" }] }, sid);
}
async function evaljs(expr, ms = 30000) {
  const r = await Promise.race([
    cdp.send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true }, sessionId),
    sleep(ms).then(() => { throw new Error("eval timeout: " + expr.slice(0, 80)); }),
  ]);
  if (r.exceptionDetails) throw new Error("page threw: " + JSON.stringify(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text));
  return r.result?.value;
}
const nav = u => cdp.send("Page.navigate", { url: u }, sessionId);
const waitFor = (expr, ms = 15000) => evaljs(`(async () => { const t = Date.now(); while (Date.now() - t < ${ms}) { if (${expr}) return true; await new Promise(r => setTimeout(r, 100)); } return false; })()`, ms + 2000).then(v => { assert.ok(v, "timeout waiting for: " + expr.slice(0, 90)); });
const status = () => evaljs(`document.getElementById("status").textContent`);
const outHTML = () => evaljs(`document.getElementById("out").innerHTML`);
const outText = () => evaljs(`document.getElementById("out").textContent`);
async function scan(repo, ms = 20000) {
  await evaljs(`localStorage.clear(); document.getElementById("repo").value = ${JSON.stringify(repo)}; document.getElementById("f").requestSubmit(); true`);
  await waitFor(`!document.getElementById("go").disabled`, ms);
}
async function shot(name) {
  const { data } = await cdp.send("Page.captureScreenshot", { format: "png" }, sessionId);
  fs.writeFileSync(path.join(SHOTS, name + ".png"), Buffer.from(data, "base64"));
}
const width = w => cdp.send("Emulation.setDeviceMetricsOverride", { width: w, height: 900, deviceScaleFactor: 1, mobile: w < 500 }, sessionId);
const noOverflow = async page => assert.ok(await evaljs(`document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1`), `${page} overflows horizontally`);

// -------------------------------------------------------------- scenarios ---
const results = [];
async function scenario(name, fn) {
  try { await fn(); results.push(["PASS", name]); console.log("PASS", name); }
  catch (e) { results.push(["FAIL", name + " — " + e.message.split("\n")[0]]); console.log("FAIL", name, e.message); }
}
const go = async (u = BASE + "/deadline/") => { await nav(u); await waitFor(`window.scanReady === true`); };
const key = r => `scan:1205mq:${r.toLowerCase()}`;

async function main() {
  const ws = new WebSocket(await browserWs());
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  cdp = new CDP(ws);
  cdp.on(m => { if (m.method === "Fetch.requestPaused") onPaused(cdp, m.sessionId, m); });
  await newPage();

  await scenario("happy path: hits, singular wording, alias note", async () => {
    resetMocks({ proxy: () => J(TREE(["app.py"])), gh: defGh, raw: p => defRaw(p) });
    await go(); await scan("o/r");
    const t = await outText();
    assert.match(t, /1 line in 1 file stops working by Fri 11 Dec \(\d+ days?\)/, t.slice(0, 200));
    assert.match(t, /gpt-5/);
    assert.match(t, /alias, check/);
    assert.equal(await evaljs(`localStorage.getItem(${JSON.stringify(key("o/r"))}) === null`), false); // cached
  });

  await scenario("alias-only hits -> ok banner notes bare aliases", async () => {
    resetMocks({ proxy: () => J(TREE(["app.py"])), raw: () => ({ status: 200, headers: { "content-type": "text/plain" }, body: 'alias = "gpt-4o"\n' }) });
    await go(); await scan("o/r");
    assert.match(await outText(), /1 bare alias to check below/);
  });

  if (EDGE) {
    await width(390); await go(); await noOverflow("index@390"); await shot("edge-index-390");
    return;
  }

  await scenario("XSS fixture: no injection from paths or contents", async () => {
    resetMocks({
      proxy: () => J(TREE(['"><img src=x onerror=window.__xss=1>.py', "app.py"])),
      raw: p => ({ status: 200, headers: { "content-type": "text/plain" }, body: 'model="gpt-5" </code><img src=x onerror="window.__xss=1"><script>window.__xss=1</script>' }),
    });
    await go(); await scan("o/r");
    assert.equal(await evaljs(`window.__xss`), undefined);
    assert.equal(await evaljs(`document.querySelector("#out").querySelectorAll("img,script").length`), 0);
  });

  for (const [name, proxy] of [
    ["proxy 200 HTML -> api fallback", () => ({ status: 200, headers: { "content-type": "text/html" }, body: "<!doctype html><html>home</html>" })],
    ["proxy 500 -> api fallback", () => ({ status: 500, headers: { "content-type": "application/json" }, body: "{}" })],
    ["proxy 301 -> api fallback", () => ({ status: 301, headers: { "content-type": "application/json" }, body: "{}" })],
    ["proxy network fail -> api fallback", () => "fail"],
  ]) await scenario(name, async () => {
    resetMocks({ proxy, gh: defGh, raw: defRaw });
    await go(); await scan("o/r");
    assert.ok(calls.gh > 0, "api.github.com mock not called");
    assert.match(await outText(), /gpt-5/);
  });

  await scenario("gh 403 remaining=0 -> token box", async () => {
    resetMocks({ proxy: () => "fail", gh: () => ({ status: 403, headers: { "content-type": "application/json", "x-ratelimit-remaining": "0", "x-ratelimit-reset": "1896100000" }, body: "{}" }) });
    await go(); await scan("o/r");
    assert.equal(await evaljs(`document.getElementById("token").style.display`), "block");
    assert.match(await status(), /anonymous limit/);
  });
  await scenario("gh 429 retry-after -> token box", async () => {
    resetMocks({ proxy: () => "fail", gh: () => ({ status: 429, headers: { "retry-after": "60" }, body: "" }) });
    await go(); await scan("o/r");
    assert.equal(await evaljs(`document.getElementById("token").style.display`), "block");
  });
  await scenario("gh 502 -> friendly message", async () => {
    resetMocks({ proxy: () => "fail", gh: () => ({ status: 502, headers: { "content-type": "application/json" }, body: "{}" }) });
    await go(); await scan("o/r");
    assert.match(await status(), /having trouble right now \(502\)/);
  });
  await scenario("gh 451 -> blocked message", async () => {
    resetMocks({ proxy: () => "fail", gh: () => ({ status: 451, headers: { "content-type": "application/json" }, body: "{}" }) });
    await go(); await scan("o/r");
    assert.match(await status(), /blocked access to this repo \(451\)/);
  });
  await scenario("gh 403 plain -> refused message", async () => {
    resetMocks({ proxy: () => "fail", gh: () => ({ status: 403, headers: { "content-type": "application/json" }, body: "{}" }) });
    await go(); await scan("o/r");
    assert.match(await status(), /refused to list this repo \(403\)/);
  });

  await scenario("raw all blocked -> raw-blocked message, nothing cached", async () => {
    resetMocks({ proxy: defProxy, raw: () => "fail" });
    await go(); await evaljs(`localStorage.clear()`); await scan("o/r");
    assert.match(await status(), /raw\.githubusercontent\.com.*ad blocker|ad blocker.*raw\.githubusercontent\.com/s);
    assert.equal(await evaljs(`localStorage.getItem(${JSON.stringify(key("o/r"))})`), null);
  });
  await scenario("partial raw failure -> results, nothing cached", async () => {
    resetMocks({ proxy: defProxy, raw: p => p === "app.py" ? ({ status: 200, headers: { "content-type": "text/plain" }, body: 'alias = "gpt-4o"\n' }) : "fail" });
    await go(); await scan("o/r");
    const t = await outText();
    assert.match(t, /Partial scan/); assert.match(t, /1 bare alias to check below/); assert.match(t, /could not be read/);
    assert.equal(await evaljs(`localStorage.getItem(${JSON.stringify(key("o/r"))})`), null);
  });
  await scenario("everything offline -> connection message", async () => {
    resetMocks({ proxy: () => "fail", gh: () => "fail" });
    await go(); await scan("o/r");
    assert.match(await status(), /Couldn't reach GitHub/);
  });
  await scenario("Brave-like: third-party blocked, proxy ok -> raw-blocked", async () => {
    resetMocks({ proxy: defProxy, gh: () => "fail", raw: () => "fail", other: () => "fail" });
    await go(); await scan("o/r");
    assert.match(await status(), /raw\.githubusercontent\.com/);
  });

  await scenario("slow scan A then B -> only B rendered", async () => {
    resetMocks({ proxy: () => J(TREE(["app.py"])) });
    mocks.raw = (p, u) => u.includes("/a-one/") ? { delay: 2500, resp: { status: 200, body: 'model="gpt-5"\n' } } : defRaw(p);
    await go();
    await evaljs(`document.getElementById("repo").value = "a-one/r"; document.getElementById("f").requestSubmit(); true`);
    await sleep(300);
    await evaljs(`document.getElementById("repo").value = "b-two/r"; document.getElementById("f").requestSubmit(); true`);
    await waitFor(`!document.getElementById("go").disabled`);
    await sleep(3000); // let A finish; it must not overwrite
    const t = await outText();
    assert.match(t, /b-two\/r/); assert.ok(!/a-one\/r/.test(t), "stale run wrote to #out");
  });

  await scenario("stale scan2: cache entry ignored and pruned", async () => {
    resetMocks({ proxy: defProxy, raw: defRaw });
    await go();
    await evaljs(`localStorage.setItem("scan2:o/r", JSON.stringify({ repo:"o/r", hits:[{path:"fake.py",line:1,id:"fake-9",snippet:"x",tier:"breaks",provider:"X"}], scanned:1, at: Date.now() }))`);
    await nav(BASE + "/deadline/"); await waitFor(`window.scanReady === true`); // seed must exist at module start for prune
    await evaljs(`document.getElementById("repo").value = "o/r"; document.getElementById("f").requestSubmit(); true`);
    await waitFor(`!document.getElementById("go").disabled`);
    assert.ok(!/fake\.py/.test(await outText()), "stale cache hit shown");
    assert.equal(await evaljs(`localStorage.getItem("scan2:o/r")`), null);
  });

  await scenario("delayed rules.js + early submit -> pendingRepo scanned", async () => {
    resetMocks({ proxy: defProxy, raw: defRaw });
    mocks.page = u => u.includes("rules.js") ? { delay: 3000, resp: localFile(u) } : undefined;
    await nav(BASE + "/deadline/");
    await sleep(400); // module still loading
    await evaljs(`document.getElementById("repo").value = "o/r"; document.getElementById("f").requestSubmit(); true`);
    await sleep(300);
    assert.notEqual(await evaljs(`location.search`), "?");
    assert.match(await evaljs(`document.getElementById("status").textContent`), /Loading the scanner|Reading/);
    await waitFor(`window.scanReady === true`, 20000);
    await waitFor(`!document.getElementById("go").disabled`, 20000);
    assert.match(await outText(), /gpt-5/);
  });

  await scenario("scan A, scan B, history.back() -> A shown", async () => {
    resetMocks({ proxy: defProxy, raw: defRaw });
    await go(); await scan("o/r"); await scan("x/y");
    assert.match(await evaljs(`location.search`), /repo=x(?:%2F|\/)y/);
    await evaljs(`history.back(); true`);
    await waitFor(`!document.getElementById("go").disabled`);
    assert.match(await evaljs(`document.getElementById("repo").value`), /o\/r/);
    assert.match(await outText(), /o\/r/);
  });

  await scenario("account URL -> account message", async () => {
    resetMocks(); await go();
    await evaljs(`document.getElementById("repo").value = "github.com/octocat"; document.getElementById("f").requestSubmit(); true`);
    assert.match(await status(), /account, not a repo.*github\.com\/octocat\/repo-name/);
  });
  await scenario("gitlab URL -> other-host message", async () => {
    await evaljs(`document.getElementById("repo").value = "gitlab.com/o/r"; document.getElementById("f").requestSubmit(); true`);
    assert.match(await status(), /Only public GitHub repos/);
  });
  await scenario("invalid input -> paste message", async () => {
    await evaljs(`document.getElementById("repo").value = "hello world"; document.getElementById("f").requestSubmit(); true`);
    assert.match(await status(), /Paste a GitHub repo/);
  });

  for (const w of [360, 390, 768]) await scenario(`no horizontal overflow index @${w}`, async () => {
    resetMocks({ proxy: defProxy, raw: defRaw });
    await width(w); await go(); await scan("o/r"); await noOverflow("index@" + w); await shot(`index-${w}`);
  });
  for (const w of [360, 390, 768]) await scenario(`no overflow deadlines @${w}`, async () => {
    await width(w); await nav(BASE + "/deadline/deadlines.html"); await waitFor(`document.querySelectorAll("#rows tr").length > 0`); await noOverflow("deadlines@" + w); await shot(`deadlines-${w}`);
  });
  for (const w of [360, 390, 768]) await scenario(`no overflow early @${w}`, async () => {
    await width(w); await nav(BASE + "/deadline/early.html?plan=pro&price=49"); await sleep(400); await noOverflow("early@" + w); await shot(`early-${w}`);
  });

  await scenario("Tab reaches input, Scan, first result link with visible focus", async () => {
    resetMocks({ proxy: defProxy, raw: defRaw });
    await width(768); await go(); await scan("o/r");
    await evaljs(`document.querySelector("#repo").focus()`);
    const focused = [];
    for (let i = 0; i < 6; i++) {
      await cdp.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Tab", code: "Tab", windowsVirtualKeyCode: 9 }, sessionId);
      await cdp.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Tab", code: "Tab", windowsVirtualKeyCode: 9 }, sessionId);
      await sleep(150);
      focused.push(await evaljs(`document.activeElement && (document.activeElement.id || document.activeElement.tagName + ":" + (document.activeElement.textContent||"").slice(0,20))`));
    }
    assert.ok(focused.includes("go"), "Tab never reached Scan: " + focused.join(","));
    const outline = await evaljs(`(document.querySelector("#out .hit a").focus(), getComputedStyle(document.querySelector("#out .hit a")).outlineWidth)`);
    assert.equal(outline, "2px");
  });

  await scenario("early.html param injection + validation", async () => {
    await nav(BASE + "/deadline/early.html?plan=pro&price=49&repo=" + encodeURIComponent("<script>window.__xss=1</script>") + "&src=" + encodeURIComponent('"><img src=x onerror=window.__xss=1>'));
    await sleep(500);
    assert.equal(await evaljs(`window.__xss`), undefined);
    assert.match(await evaljs(`document.getElementById("join").href`), /^https:\/\/romaaurora787\.github\.io\/specfaro\/\?/);
    await nav(BASE + "/deadline/early.html?plan=evil&price=abc");
    await sleep(400);
    assert.match(await evaljs(`document.getElementById("pick").textContent`), /Plus/);
    assert.ok(!/abc/.test(await evaljs(`document.getElementById("join").href`)));
  });

  await scenario("deadlines.html: search, chip, CSV/JSON downloads", async () => {
    await nav(BASE + "/deadline/deadlines.html"); await waitFor(`document.querySelectorAll("#rows tr").length > 0`);
    await evaljs(`const i = document.getElementById("q"); i.value = "gpt-5"; i.dispatchEvent(new Event("input")); true`);
    const cnt = await evaljs(`document.querySelectorAll("#rows tr").length`);
    assert.ok(cnt > 0 && cnt < 100);
    await evaljs(`document.getElementById("q").value = ""; document.getElementById("q").dispatchEvent(new Event("input"));
      [...document.querySelectorAll(".chip")].find(b => b.dataset.cat === "AI models").click(); true`);
    const cnt2 = await evaljs(`document.querySelectorAll("#rows tr").length`);
    assert.ok(cnt2 >= cnt);
    const csv = await evaljs(`(async () => { const _c = URL.createObjectURL.bind(URL); let b; URL.createObjectURL = x => (b = x, _c(x)); document.getElementById("csv").click(); const buf = new Uint8Array(await b.arrayBuffer()); URL.createObjectURL = _c; return { bom: buf[0] === 0xEF && buf[1] === 0xBB && buf[2] === 0xBF, text: new TextDecoder().decode(buf) }; })()`);
    assert.ok(csv.bom, "CSV missing BOM");
    const csvRows = csv.text.trim().split("\n").length - 1;
    assert.ok(csvRows >= cnt2, `CSV rows ${csvRows} < table rows ${cnt2}`); // table caps at 100 shown
    const json = await evaljs(`(async () => { const _c = URL.createObjectURL.bind(URL); let b; URL.createObjectURL = x => (b = x, _c(x)); document.getElementById("json").click(); const t = await b.text(); URL.createObjectURL = _c; return t; })()`);
    assert.equal(JSON.parse(json).length, csvRows);
  });

  await scenario("watchdog ignores cross-origin script errors", async () => {
    resetMocks({ proxy: defProxy, raw: defRaw });
    await go();
    await evaljs(`window.dispatchEvent(new ErrorEvent("error", { message: "ext boom", filename: "chrome-extension://abc/x.js" })); true`);
    await sleep(200);
    assert.ok(!/ext boom/.test(await status()), "cross-origin error shown");
    await evaljs(`window.dispatchEvent(new ErrorEvent("error", { message: "local boom", filename: location.origin + "/deadline/rules.js" })); true`);
    await sleep(200);
    assert.match(await status(), /local boom/);
  });
}

main().then(() => {
  const fails = results.filter(r => r[0] === "FAIL");
  console.log(`\n${results.length - fails.length} passed, ${fails.length} failed`);
  proc.kill();
  process.exit(fails.length ? 1 : 0);
}).catch(e => { console.error("driver error:", e); proc.kill(); process.exit(2); });
