# Specfaro MCP server

Exposes deadline-check to any MCP client over stdio (JSON-RPC 2.0, protocol
`2025-06-18`). No dependencies — run it straight from this repo.

Tools: `check_model`, `scan_text`, `scan_dir`, `list_deadlines`.

## Claude Code

```sh
claude mcp add specfaro -- node /path/to/deadline-check/mcp/server.mjs
```

## Cursor

`.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "specfaro": {
      "command": "node",
      "args": ["/path/to/deadline-check/mcp/server.mjs"]
    }
  }
}
```

## VS Code

`.vscode/mcp.json` (or `code --add-mcp`):

```json
{
  "servers": {
    "specfaro": {
      "command": "node",
      "args": ["/path/to/deadline-check/mcp/server.mjs"]
    }
  }
}
```

Test it: `node test_mcp.mjs` from the repo root.
