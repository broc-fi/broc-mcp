# Connecting Broc to ChatGPT & OpenAI (Post-Custom-GPT Guide)

> **Note (Nov 2026)**: OpenAI disabled new Custom GPT creation in late October 2026 (retiring legacy Custom GPTs on Dec 11, 2026) in favour of **Zero-Install Web Skills**, **MCP Connectors**, and the **Unified OpenAI Apps/Plugins Directory**. `broc-mcp` supports all of them natively.

---

## Option 1: Instant Zero-Install Launch Link (Works for Any ChatGPT User Today — Zero Setup)
Once deployed to Cloud Run, open `https://<YOUR-CLOUD-RUN-URL>/launch` and click **Open in ChatGPT** (or share that link directly on `broc.fi`).
- It opens `chatgpt.com` pre-loaded with your live `https://<YOUR-CLOUD-RUN-URL>/skill.md`.
- The user simply attaches their bank `.csv` in the chat window; ChatGPT reads `/skill.md` and runs Clara's deterministic Python CSV auditor + Clive's Irish tariff benchmarks on the spot — **nothing to install or configure**.

---

## Option 2: Connect Your Remote MCP Server in ChatGPT (Inline Interactive Dashboards)
1. Open `https://chatgpt.com` → click your **Profile icon (bottom-left) → Settings → Apps & Connectors**.
2. Turn on **Developer Mode** (under Advanced, if not already enabled) and click **Create / Add Custom MCP Server**.
3. Enter:
   - **Name**: `Broc (Clara & Clive)`
   - **MCP Server URL**: `https://<YOUR-CLOUD-RUN-URL>/mcp`
   - **Authentication**: `None`
4. ChatGPT discovers all 10 tools and renders Clara's **Spending Dashboard**, **Sankey Cash Flow Map**, and Clive's **Price Comparison Cards** inline via `ui://broc-skybridge/*`.

---

## Option 3: Publish Publicly to the OpenAI Plugins / Apps Directory
To make Broc searchable by all ChatGPT users in OpenAI's directory (the replacement for the GPT Store):
1. Deploy `broc-mcp` to Cloud Run (`https://<YOUR-CLOUD-RUN-URL>`).
2. Package a submission `.zip` containing `plugin.json`, `mcp.json` pointing to `https://<YOUR-CLOUD-RUN-URL>/mcp`, and the `./skills` folder.
3. Log into `https://platform.openai.com` → **Apps / Plugins** → **Upload new plugin** and submit the `.zip` for directory listing.

*(OpenAPI 3.1 REST endpoints at `/openapi.json` with `openaiFileIdRefs` also remain live for any OpenAPI-compatible agent platforms such as LibreChat, Open WebUI, Dify, or Relevance AI.)*
