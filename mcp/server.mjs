#!/usr/bin/env node
// Specfaro MCP server: deadline-check over stdio. JSON-RPC 2.0, newline-delimited
// messages, protocol version "2025-06-18". No dependencies.
//   node mcp/server.mjs
import { createInterface } from "node:readline";
import { RULES, scanText, describe, daysLeft, dys } from "../rules.js";
import { collectHits } from "../scan.mjs";
import { rows } from "../rows.js";

let costChange = () => null;
try { ({ costChange } = await import("../cost.mjs")); } catch { /* prices not shipped yet */ }

const PROTOCOL = "2025-06-18";
const INFO = { name: "specfaro", version: "1.0.0" };

const info = h => ({ ...h, daysLeft: daysLeft(h.date), message: describe(h), cost: costChange(h.id, h.replacement) ?? undefined });

const TOOLS = {
  check_model: {
    description: "Check whether a model ID (e.g. gpt-5-mini) is retiring or retired. Returns the shutdown date, days left, effect, recommended replacement, cost change and source URL.",
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "string", description: "Model ID, e.g. gpt-5-mini" },
        provider: { type: "string", description: "Optional provider filter, e.g. OpenAI" },
      },
      required: ["id"],
    },
    call({ id, provider } = {}) {
      if (!id) throw new Error("id is required");
      const r = RULES.get(id);
      if (!r || (provider && !r.provider.toLowerCase().includes(provider.toLowerCase())))
        return { found: false, id, message: `${id} is not on any deprecation list we track.` };
      return { found: true, ...info(r) };
    },
  },
  scan_text: {
    description: "Scan one file's text for retiring model IDs, EOL runtimes and removed APIs. Returns findings with a human-readable message each.",
    inputSchema: {
      type: "object",
      properties: {
        path: { type: "string", description: "File path, used for language detection (e.g. app.py)" },
        text: { type: "string", description: "File contents" },
      },
      required: ["path", "text"],
    },
    call({ path, text } = {}) {
      if (path == null || text == null) throw new Error("path and text are required");
      return { hits: scanText(path, text).map(info) };
    },
  },
  scan_dir: {
    description: "Scan a local directory for retiring model IDs, EOL runtimes and removed APIs.",
    inputSchema: {
      type: "object",
      properties: { dir: { type: "string", description: "Absolute path to a directory" } },
      required: ["dir"],
    },
    call({ dir } = {}) {
      if (!dir) throw new Error("dir is required");
      return { hits: collectHits(dir).map(info) };
    },
  },
  list_deadlines: {
    description: "List upcoming retirement/EOL deadlines sorted by date.",
    inputSchema: {
      type: "object",
      properties: {
        days: { type: "number", description: "Only deadlines within this many days (default 90)" },
        provider: { type: "string", description: "Optional provider/vendor filter, e.g. OpenAI" },
      },
    },
    call({ days = 90, provider } = {}) {
      const p = provider?.toLowerCase();
      const list = rows.filter(r => r.days != null && r.days >= 0 && r.days <= days && (!p || r.who.toLowerCase().includes(p)));
      return { deadlines: list.map(({ cat, who, what, date, days, happens, replacement, source }) => ({ cat, who, what, date, days, happens, replacement, source })) };
    },
  },
};

const ok = (id, result) => JSON.stringify({ jsonrpc: "2.0", id, result });
const err = (id, code, message) => JSON.stringify({ jsonrpc: "2.0", id, error: { code, message } });

function handle(msg) {
  const { id, method, params } = msg;
  switch (method) {
    case "initialize":
      return ok(id, { protocolVersion: PROTOCOL, capabilities: { tools: {} }, serverInfo: INFO });
    case "ping":
      return ok(id, {});
    case "tools/list":
      return ok(id, {
        tools: Object.entries(TOOLS).map(([name, t]) => ({ name, description: t.description, inputSchema: t.inputSchema })),
      });
    case "tools/call": {
      const t = TOOLS[params?.name];
      if (!t) return err(id, -32602, `unknown tool: ${params?.name}`);
      try {
        const out = t.call(params.arguments ?? {});
        return ok(id, { content: [{ type: "text", text: JSON.stringify(out, null, 2) }], structuredContent: out });
      } catch (e) {
        return ok(id, { content: [{ type: "text", text: String(e.message ?? e) }], isError: true });
      }
    }
    default:
      if (id === undefined) return null; // notification (e.g. notifications/initialized): ignore
      return err(id, -32601, `method not found: ${method}`);
  }
}

const rl = createInterface({ input: process.stdin });
rl.on("line", line => {
  line = line.trim();
  if (!line) return;
  let msg;
  try { msg = JSON.parse(line); } catch { return; }
  const res = handle(msg);
  if (res) process.stdout.write(res + "\n");
});
