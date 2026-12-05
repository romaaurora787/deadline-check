// Run: node test_mcp.mjs — spawns mcp/server.mjs and talks JSON-RPC over stdio.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";

const srv = spawn(process.execPath, ["mcp/server.mjs"], { stdio: ["pipe", "pipe", "inherit"] });
let buf = "";
const pending = new Map();
srv.stdout.on("data", d => {
  buf += d;
  let i;
  while ((i = buf.indexOf("\n")) >= 0) {
    const line = buf.slice(0, i); buf = buf.slice(i + 1);
    if (!line.trim()) continue;
    const msg = JSON.parse(line);
    if (msg.id !== undefined && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
  }
});
let seq = 0;
const rpc = (method, params) => new Promise((resolve, reject) => {
  const id = ++seq;
  pending.set(id, resolve);
  setTimeout(() => reject(new Error(`timeout waiting for ${method}`)), 10000).unref();
  srv.stdin.write(JSON.stringify({ jsonrpc: "2.0", id, method, params }) + "\n");
});

const init = await rpc("initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "test", version: "0" } });
assert.equal(init.result.protocolVersion, "2025-06-18");
assert.equal(init.result.serverInfo.name, "specfaro");
srv.stdin.write(JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }) + "\n");

const list = await rpc("tools/list", {});
const names = list.result.tools.map(t => t.name).sort();
assert.deepEqual(names, ["check_model", "list_deadlines", "scan_dir", "scan_text"]);

const call = await rpc("tools/call", { name: "check_model", arguments: { id: "gpt-5-mini" } });
const data = call.result.structuredContent ?? JSON.parse(call.result.content[0].text);
assert.equal(data.found, true);
assert.equal(data.replacement, "gpt-6.1-terra");
assert.equal(data.date, "2026-12-11");
assert.ok(data.source.includes("openai.com"), "missing source URL");

const dl = await rpc("tools/call", { name: "list_deadlines", arguments: { days: 30 } });
assert.ok(dl.result.structuredContent.deadlines.length > 0, "no deadlines within 30 days");

const st = await rpc("tools/call", { name: "scan_text", arguments: { path: "app.py", text: 'm = "o3"\n' } });
assert.equal(st.result.structuredContent.hits[0].id, "o3");

const pong = await rpc("ping", {});
assert.deepEqual(pong.result, {});

srv.kill();
console.log("test_mcp ok");
