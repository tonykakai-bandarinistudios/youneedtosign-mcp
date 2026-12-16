# youneedtosign-mcp

Zero-login Model Context Protocol (MCP) server for **[YouNeedToSign.com](https://youneedtosign.com)** — sign PDF, Word (`.docx`), PNG, and JPG documents directly from Claude, ChatGPT, Cursor, VS Code, or any MCP client, with SHA-256 verification audit records, explicit human consent in the signing UI, and automatic 72-hour deletion.

## Quick Start

### Stdio (`npx`) — Claude Desktop, Cursor, VS Code, Claude Code

```json
{
  "mcpServers": {
    "youneedtosign": {
      "command": "npx",
      "args": ["-y", "youneedtosign-mcp"]
    }
  }
}
```

### Remote Streamable HTTP (no install required)

Connect directly to `https://youneedtosign.com/mcp` with **no authentication (`noauth`)**. See [youneedtosign.com/connect](https://youneedtosign.com/connect) for client-by-client setup.

## Features

- **Multi-format**: PDF, Word (`.docx`), PNG, and JPG up to 25 MB.
- **Interactive signing + typed signatures**: Open the embedded signing UI with explicit human consent confirmation, or apply a typed cursive signature and date.
- **SHA-256 verification audit record**: Signed outputs include `original_sha256`, `signed_sha256`, `signed_at_utc`, `signer_method`, and `consent_confirmed`.
- **72-hour ephemeral storage**: Shared web links use zero-knowledge client-side AES-256-GCM encryption (`#k=` fragment) and every document is automatically and permanently deleted after 72 hours (or immediately on demand).

## License

MIT
