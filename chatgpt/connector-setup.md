# Connecting Broc to ChatGPT & OpenAI Codex

Broc supports **all three** OpenAI integration surfaces out of the box:

---

## Option 1: ChatGPT MCP App / Connector (Recommended — Includes Interactive Inline Widgets!)
ChatGPT's Apps SDK natively renders Clara's **Spending Dashboard**, **Sankey Cash Flow Map**, and Clive's **Price Comparison Cards** inline via `/mcp`.

1. Deploy `broc-mcp` to Google Cloud Run (e.g. `https://broc-mcp-xxxxx.ew.a.run.app`).
2. In ChatGPT, open **Settings → Apps & Connectors → Create / Add Custom MCP Server** (Developer Mode).
3. Enter:
   - **Name**: `Broc (Clara & Clive)`
   - **MCP Server URL**: `https://<YOUR-CLOUD-RUN-URL>/mcp`
   - **Authentication**: `None` (self-contained public/session engine)
4. Save and refresh tools. All 10 tools and interactive `text/html+skybridge` widgets (`ui://broc-skybridge/*`) will appear automatically.

---

## Option 2: OpenAI Codex Plugin (`.codex-plugin/plugin.json`)
This repository is a valid Codex plugin container:
- Manifest: `.codex-plugin/plugin.json`
- Skills: `./skills/*` (`clara-csv-analyst`, `clive-price-strategist`, `broc-knowledge-and-blog`)
- Local stdio MCP config: `./.codex-mcp.json`

Build once (`npm install && npm run build`), then install or point Codex at `/Users/ruairi/broc-mcp`.

---

## Option 3: Custom GPT with OpenAPI 3.1 Actions (GPT Store)
1. In ChatGPT, go to **Explore GPTs → Create → Configure**.
2. Copy the system prompt from `chatgpt/custom-gpt-instructions.md` into **Instructions**.
3. Click **Create new action → Import from URL** and enter:
   `https://<YOUR-CLOUD-RUN-URL>/openapi.json`
4. Set **Privacy Policy URL** to `https://broc.fi/privacy` and publish!

