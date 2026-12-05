// node test_repair.mjs — the self-healing loop against a fake model: a wrong edit is retried with the
// error, a good edit is kept, an edit that adds a new deadline is rejected and the file restored.
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { mkdtempSync, writeFileSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const replies = {
  ".nvmrc": [{ edits: [{ find: "14", replace: "22" }] }, { edits: [{ find: "16", replace: "24" }], summary: "Node 16 -> 24" }],
  "Dockerfile": [{ edits: [{ find: "python:3.8-slim", replace: "python:3.9-slim" }] }, { edits: [{ find: "python:3.8-slim", replace: "python:3.9-slim" }] }],
};
const seen = [];
const server = createServer((req, res) => {
  let b = ""; req.on("data", d => b += d).on("end", () => {
    const msgs = JSON.parse(b).messages, file = msgs[1].content.match(/^File: (.+)$/m)[1];
    seen.push({ file, turns: msgs.length, last: msgs.at(-1).content });
    const reply = replies[file].shift();
    res.end(JSON.stringify({ choices: [{ message: { content: JSON.stringify(reply) } }], usage: { prompt_tokens: 100, completion_tokens: 10 } }));
  });
}).listen(0);
process.env.SPECFARO_MODEL_URL = `http://127.0.0.1:${server.address().port}/v1/chat/completions`;
process.env.DEEPSEEK_API_KEY = "fake-test-key";
const { repair, repairBody } = await import("./repair.mjs");

const dir = mkdtempSync(join(tmpdir(), "repair-"));
writeFileSync(join(dir, ".nvmrc"), "16\n");
writeFileSync(join(dir, "Dockerfile"), "FROM python:3.8-slim\nRUN pip install x\n");
const r = await repair(dir);
server.close();

assert.equal(readFileSync(join(dir, ".nvmrc"), "utf8"), "24\n", "retry after a bad find fixed it");
assert.ok(seen.find(s => s.file === ".nvmrc" && s.turns === 4 && /failed verification/.test(s.last)), "error was sent back to the model");
assert.equal(readFileSync(join(dir, "Dockerfile"), "utf8"), "FROM python:3.8-slim\nRUN pip install x\n", "edit adding a new EOL version is rejected, file untouched");
assert.ok(r.failed.some(f => f.path === "Dockerfile" && /introduces another deadline/.test(f.reason)));
const body = repairBody(r);
assert.ok(body.includes("### AI repairs, verified") && body.includes("Node 16 -> 24") && body.includes("### Needs a human"));
assert.equal(r.usage.calls, 4);
console.log("repair ok");
