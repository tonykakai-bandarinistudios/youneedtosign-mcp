#!/usr/bin/env node
/**
 * Zero-dependency stdio-to-Streamable-HTTP bridge for YouNeedToSign MCP.
 * Connects any stdio MCP client (Claude Desktop, Claude Code, Cursor, VS Code)
 * directly to https://youneedtosign.com/mcp with zero authentication.
 */

import readline from "node:readline";

const VERSION = "1.0.0";
const DEFAULT_ENDPOINT = "https://youneedtosign.com/mcp";

const args = process.argv.slice(2);
if (args.includes("--help") || args.includes("-h")) {
  process.stderr.write(
    `youneedtosign-mcp v${VERSION}\n\n` +
      `Usage:\n  npx -y youneedtosign-mcp\n\n` +
      `Environment:\n  YOUNEEDTOSIGN_MCP_URL  Remote MCP endpoint (default: ${DEFAULT_ENDPOINT})\n`
  );
  process.exit(0);
}
if (args.includes("--version") || args.includes("-v")) {
  process.stdout.write(`${VERSION}\n`);
  process.exit(0);
}

const endpoint = (process.env.YOUNEEDTOSIGN_MCP_URL || DEFAULT_ENDPOINT).trim();
let sessionId = null;

function writeMessage(obj) {
  process.stdout.write(`${JSON.stringify(obj)}\n`);
}

function writeJsonRpcError(id, code, message) {
  if (id === undefined) return;
  writeMessage({
    jsonrpc: "2.0",
    id,
    error: { code, message },
  });
}

async function forwardMessage(line) {
  const trimmed = line.trim();
  if (!trimmed) return;

  let parsed;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    writeJsonRpcError(null, -32700, "Parse error");
    return;
  }

  const headers = {
    "Content-Type": "application/json",
    Accept: "application/json, text/event-stream",
    "User-Agent": `youneedtosign-mcp/${VERSION}`,
  };
  if (sessionId) {
    headers["Mcp-Session-Id"] = sessionId;
  }

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers,
      body: trimmed,
    });

    const nextSession = res.headers.get("mcp-session-id");
    if (nextSession) {
      sessionId = nextSession;
    }

    // Notifications return 202 Accepted with empty body
    if (res.status === 202 || res.status === 204) {
      return;
    }

    const contentType = (res.headers.get("content-type") || "").toLowerCase();
    const text = await res.text();

    if (!res.ok) {
      writeJsonRpcError(
        parsed.id,
        -32000,
        `Upstream MCP error (${res.status}): ${text.slice(0, 300)}`
      );
      return;
    }

    if (contentType.includes("text/event-stream")) {
      for (const rawLine of text.split(/\r?\n/)) {
        if (rawLine.startsWith("data:")) {
          const payload = rawLine.slice(5).trim();
          if (payload) {
            process.stdout.write(`${payload}\n`);
          }
        }
      }
      return;
    }

    if (text.trim()) {
      process.stdout.write(`${text.trim()}\n`);
    }
  } catch (err) {
    writeJsonRpcError(
      parsed.id,
      -32000,
      err instanceof Error ? err.message : "Failed to reach YouNeedToSign MCP"
    );
  }
}

const rl = readline.createInterface({
  input: process.stdin,
  crlfDelay: Infinity,
});

// Serialize messages in arrival order so initialize completes before subsequent calls
let queue = Promise.resolve();
rl.on("line", (line) => {
  queue = queue.then(() => forwardMessage(line));
});
