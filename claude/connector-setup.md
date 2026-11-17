# Connecting Broc to Claude (Plugin, Claude Desktop & Claude Web)

Broc supports every Claude integration surface, including **interactive inline MCP Apps (`text/html;profile=mcp-app`)**!

---

## Option 1: Claude Plugin (`.claude-plugin/plugin.json`)
This repository conforms to the Agent Plugins 1.0 specification:
- Manifest: `.claude-plugin/plugin.json`
- Local MCP Server: `.mcp.json` (`${CLAUDE_PLUGIN_ROOT}/dist/stdio.js`)
- Auto-discovered Skills: `skills/clara-csv-analyst`, `skills/clive-price-strategist`, `skills/broc-knowledge-and-blog`
- Subagent Personas: `agents/clara.md` and `agents/clive.md`

Run `npm install && npm run build`, then load `/Users/ruairi/broc-mcp` as a local Claude plugin:
```bash
claude --plugin-dir /Users/ruairi/broc-mcp
```

---

## Option 2: Claude Web (`claude.ai`) & Claude Desktop Remote Connector
1. Deploy `broc-mcp` to Google Cloud Run (`https://<YOUR-CLOUD-RUN-URL>`).
2. In Claude (`claude.ai` or Claude Desktop), go to **Settings → Integrations / Connectors → Add Custom Integration**.
3. Enter:
   - **Name**: `Broc`
   - **Remote MCP URL**: `https://<YOUR-CLOUD-RUN-URL>/mcp`
4. Claude automatically discovers all tools, `broc://docs/*` resources, `clara-statement-audit` / `clive-bill-switcher` prompts, and renders Clara & Clive's interactive HTML widgets inline!

---

## Option 3: Local Claude Desktop (`claude_desktop_config.json`)
Add to `~/Library/Application Support/Claude/claude_desktop_config.json`:
```json
{
  "mcpServers": {
    "broc": {
      "command": "node",
      "args": ["/Users/ruairi/broc-mcp/dist/stdio.js"]
    }
  }
}
```

