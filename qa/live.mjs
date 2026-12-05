// Read-only live-site probe: loads https://specfaro.netlify.app/deadline/?repo=X&src=devin-qa
// in throwaway headless Chrome, records timing, request counts/bytes, banner text, console errors.
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
const QA = import.meta.dirname;
const PORT = 9445;
const BASE = "https://specfaro.netlify.app";
const proc = spawn("C:/Program Files/Google/Chrome/Application/chrome.exe", [
  "--headless=new", `--user-data-dir=${path.join(QA, ".profile-live")}`,
  `--remote-debugging-port=${PORT}`, "--no-first-run", "--no-default-browser-check",
  "--disable-extensions", "about:blank",
], { stdio: "ignore" });
process.on("exit", () => { try { proc.kill(); } catch {} });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let ws;
for (let i = 0; i < 100; i++) { try { ws = new WebSocket((await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json()).webSocketDebuggerUrl); break; } catch { await sleep(200); } }
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let id = 0; const map = new Map(); const listeners = [];
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && map.has(m.id)) { const { res, rej } = map.get(m.id); map.delete(m.id); m.error ? rej(new Error(m.error.message)) : res(m.result); } else listeners.forEach(f => f(m)); };
const send = (method, params = {}, sessionId) => new Promise((res, rej) => { const i = ++id; map.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params, sessionId })); });
const { targetId } = await send("Target.createTarget", { url: "about:blank" });
const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
await send("Page.enable", {}, sessionId); await send("Runtime.enable", {}, sessionId); await send("Network.enable", {}, sessionId);
const ev = async (expr, ms = 60000) => { const r = await Promise.race([send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true }, sessionId), sleep(ms).then(() => { throw new Error("eval t/o"); })]); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text)); return r.result?.value; };

const REPOS = [
  "octocat/Hello-World",
  "openai/openai-cookbook",
  "microsoft/vscode",
  "zeit/next.js",
  "atom/atom",
  "octocat/Spoon-Knife",
  "https://github.com/vercel/next.js/tree/canary/packages",
];

for (const repo of REPOS) {
  const stats = { reqs: 0, bytes: 0, ghBytes: 0, ghStatus: null, errors: [] };
  const l = m => {
    if (m.sessionId !== sessionId) return;
    if (m.method === "Network.responseReceived") {
      stats.reqs++;
      const u = m.params.response.url;
      if (u.includes("/gh/tree/")) { stats.ghStatus = m.params.response.status; stats.ghBytes = m.params.response.headers?.["content-length"] ? +m.params.response.headers["content-length"] : null; stats.ghEncoded = m.params.response.encodedDataLength; }
    }
    if (m.method === "Network.loadingFinished") { stats.bytes += m.params.encodedDataLength || 0; if (stats.ghStatus && m.params.requestId === stats.ghReqId) {} }
    if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") stats.errors.push(m.params.args?.map(a => a.value ?? a.description).join(" ").slice(0, 160));
    if (m.method === "Runtime.exceptionThrown") stats.errors.push((m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text ?? "").slice(0, 160));
  };
  listeners.push(l);
  const t0 = Date.now();
  await send("Page.navigate", { url: `${BASE}/deadline/?repo=${encodeURIComponent(repo)}&src=devin-qa` }, sessionId);
  let state = null;
  const deadline = Date.now() + 90000;
  while (Date.now() < deadline) {
    state = await ev(`( () => ({ ready: !!window.scanReady, banner: !!document.querySelector("#out .banner"), status: document.getElementById("status")?.textContent ?? "", out: document.getElementById("out")?.textContent ?? "", token: document.getElementById("token")?.style.display }))()`).catch(() => null);
    if (state && (state.banner || /Can't see|limit|failed|reach|Paste|account|repos|block/i.test(state.status))) break;
    await sleep(500);
  }
  const ms = Date.now() - t0;
  await sleep(500);
  const ghUrl = `${BASE}/gh/tree/`;
  // measure /gh/tree size via response bodies not exposed without interception; report encodedDataLength from responseReceived
  const banner = (state?.out ?? "").split(/(AI models|Want this on every repo)/)[0].replace(/\s+/g, " ").slice(0, 220);
  const scanned = /Scanned (\d+) file/.exec(state?.out ?? "")?.[1] ?? "?";
  const failed = /(\d+) files could not be read/.exec(state?.out ?? "")?.[1] ?? "0";
  console.log(JSON.stringify({ repo, ms, bannerOrStatus: banner || state?.status || "(none)", status: state?.status?.slice(0, 120), scanned, failed, reqs: stats.reqs, bytes: stats.bytes, ghStatus: stats.ghStatus, ghEncoded: stats.ghEncoded ?? null, errors: stats.errors.slice(0, 4) }));
  listeners.splice(listeners.indexOf(l), 1);
  await sleep(1000);
}
proc.kill(); process.exit(0);
