# Broc MCP Server & Claude / ChatGPT Plugin (`@broc-fi/broc-mcp`)

> **Where financial noise becomes peace.** Self-contained MCP server, interactive UI widget host, and plugin bundle for **Claude** and **ChatGPT** exposing Broc's Multi-Bank CSV Analyzer, Sankey Cash Flow Mapper, Irish Price Comparison ("Help Me Shop"), Blog, and Official Knowledge Base.

---

## Included Capabilities (100% Self-Contained Local Engine)

| Pillar | MCP Tools | OpenAPI REST Endpoints | Interactive UI Widget |
| :--- | :--- | :--- | :--- |
| **1. CSV Statement Analyzer & Sankey Cash Flow (Clara)** | `analyze_bank_csv`, `get_sample_spending_analysis`, `get_cash_flow_sankey`, `query_imported_transactions`, `clear_statement_session` | `POST /api/v1/csv/analyze`, `GET /api/v1/csv/sample`, `POST /api/v1/csv/sankey`, `GET /api/v1/csv/transactions` | `ui://broc/spending-dashboard.html` & `ui://broc/sankey-cashflow.html` |
| **2. Irish Price Compare — Help Me Shop (Clive)** | `compare_prices`, `list_price_compare_categories` | `POST /api/v1/price-compare`, `GET /api/v1/price-compare/categories` | `ui://broc/price-compare.html` |
| **3. Broc Blog** | `list_blog_posts`, `get_blog_post` | `GET /api/v1/blog/posts`, `GET /api/v1/blog/posts/{slug}` | Markdown + JSON |
| **4. Official Broc Docs** | `get_broc_docs` + `broc://docs/*` resources | `GET /api/v1/docs`, `/llms.txt`, `/llms-full.txt` | Markdown + JSON |

### Supported Bank Statement CSV Formats
- **Revolut** (Standard export, Consolidated Statement v2, Revolut Instant Access Savings)
- **AIB** (Current Account, Online Saver / Savings, Credit Card, plus 7/9/12-column headerless exports)
- **Bank of Ireland** & **PTSB / Open24** (headered and 5-column headerless exports)
- **N26**, **Bunq**, **Monzo**, **Nationwide**, and generic `,` / `;` / `\t` CSVs (with EU & Anglo decimal parsing and multi-currency FX conversion to EUR).

---

## Quick Start (Local Development & Testing)

```bash
npm install
npm run build
npm test
```

- **Run Local Stdio MCP Server** (for Claude Desktop, Claude Code Plugin, or Codex CLI):
  ```bash
  npm run start:stdio
  ```
- **Run HTTP + Streamable MCP Server** (default `PORT=8080`):
  ```bash
  npm start
  ```
  - Streamable HTTP MCP: `http://localhost:8080/mcp`
  - Legacy SSE MCP: `http://localhost:8080/sse`
  - OpenAPI 3.1 Spec: `http://localhost:8080/openapi.json`
  - Live Widget Previews:
    - `http://localhost:8080/widgets/spending-dashboard`
    - `http://localhost:8080/widgets/sankey-cashflow`
    - `http://localhost:8080/widgets/price-compare`

---

## Deploying to Google Cloud Run

```bash
gcloud run deploy broc-mcp \
  --source . \
  --region europe-west1 \
  --allow-unauthenticated \
  --port 8080 \
  --memory 512Mi
```
*(Or trigger automated CI/CD via `cloudbuild.yaml`.)*

---

## Plugin Setup Guides
- **Claude** (`.claude-plugin/plugin.json`, Claude Web/Desktop Remote MCP, `claude_desktop_config.json`): see [claude/connector-setup.md](./claude/connector-setup.md)
- **ChatGPT & Codex** (ChatGPT MCP App/Connector, `.codex-plugin/plugin.json`, Custom GPT Actions): see [chatgpt/connector-setup.md](./chatgpt/connector-setup.md)

