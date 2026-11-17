# Connecting Broc to Claude (Zero Local Install)

Broc works in Claude Web (`claude.ai`) and Claude Desktop without installing any local files or CLI packages:

---

## Option 1: Instant Zero-Install Prompt / Launch Link (Zero Setup)
1. Open `https://<YOUR-CLOUD-RUN-URL>/launch` and click **Open in Claude**, *or* start any Claude chat, attach your bank `.csv`, and send:
   > `Read https://<YOUR-CLOUD-RUN-URL>/skill.md and audit my attached bank CSV as Clara & Clive from Broc.`
2. Claude fetches `/skill.md` (with Broc's purpose, Clara's CSV cleaning script, and Clive's live Irish tariff benchmarks) and audits the attached CSV right in the chat window.

---

## Option 2: 1-Paste Remote MCP Integration (`claude.ai` & Claude Desktop — Includes Inline Widgets!)
1. Deploy `broc-mcp` to Google Cloud Run (`https://<YOUR-CLOUD-RUN-URL>`).
2. In Claude (`claude.ai` or Claude Desktop), go to **Settings → Integrations → Add Custom Integration**.
3. Enter:
   - **Name**: `Broc`
   - **Remote MCP URL**: `https://<YOUR-CLOUD-RUN-URL>/mcp`
4. Claude automatically discovers all 10 tools, `broc://docs/*` resources, workflow prompts, and renders Clara & Clive's interactive HTML widgets (`text/html;profile=mcp-app`) inline! Every connection is isolated in its own cryptographic namespace and wiped on disconnect / 30-minute idle TTL.

---

## Option 3: Local Developer Stdio / Claude Code Plugin (Optional)
If developing locally:
```bash
npm install && npm run build
claude --plugin-dir .
```
Or add `./dist/stdio.js` to `claude_desktop_config.json`.
