# Broc Everywhere — Universal AI Chat & MCP Server (`@broc-fi/broc-mcp`)

> **Where financial noise becomes peace.** Standalone 15-tool Model Context Protocol (MCP) server and zero-install AI skill bringing Broc's Multi-Bank CSV Analyzer (**Clara**), 2026 Irish **Broc Data Lab** calculator suite (Dublin, Cork & Galway), Irish Price & Yield Strategist (**Clive**), Sankey Cash Flow Mapper, and platform knowledge directly inside **any AI chat or coding agent**.
>
> - **Live Remote MCP Endpoint (Streamable HTTP)**: `https://mcp.broc.fi/mcp` *(Auth: None)*
> - **Zero-Install Launchpad**: `https://mcp.broc.fi/launch`
> - **Official Open MCP Registry**: `fi.broc/broc-mcp` (`v1.3.3`)
> - **Documentation & Guides**: `https://broc.fi/mcp` · [STORE_SUBMISSION.md](./STORE_SUBMISSION.md) · [HANDOFF.md](./HANDOFF.md)

---

## How Any AI Interface Connects to Broc

| AI Interfaces & Directories | Connection Method | How It Works |
| :--- | :--- | :--- |
| **Claude (`claude.ai`, Desktop, iOS/Android, Claude Code), ChatGPT Apps/Connectors, Meta Muse (`muse.ai`), Mistral Le Chat, Cursor, VS Code / GitHub Copilot, Goose, LibreChat** | **1-Paste Remote MCP (`https://mcp.broc.fi/mcp`)** or install `fi.broc/broc-mcp` from the Official MCP Registry / Glama | Streamable HTTP MCP with **15 deterministic tools** + **4 interactive inline HTML widgets** (`text/html;profile=mcp-app` & `text/html+skybridge`) |
| **Any Web-Browsing LLM** (Gemini, Perplexity, Microsoft Copilot, Meta Muse, Grok, DeepSeek, Free ChatGPT & Claude) | **1-Click Launchpad (`https://mcp.broc.fi/launch`)** or paste `Read https://mcp.broc.fi/skill.md` | LLM fetches `/skill.md`, runs Clara's zero-dependency auditor (`/clara-audit.py` or `/clara-engine.mjs`) inside its sandbox on any attached CSV, and queries Broc's Data Lab & tariff APIs |
| **OpenAPI / Action Clients & M365 Copilot** | **OpenAPI 3.1 (`https://mcp.broc.fi/openapi.json`)** or M365 Declarative Agent (`npm run pack:m365`) | Full REST parity under `/api/v1/*` with `openaiFileIdRefs`, `csvBase64`, `csvUrl`, raw `text/csv`, and SEP-2127 discovery (`/.well-known/mcp/server-card.json`) |

---

## Security, Privacy & Multi-User Isolation

- **Per-Connection Cryptographic Isolation**: Every `/mcp` and `/sse` connection receives an isolated 128-bit namespace (`mcp_<32-hex>`). Concurrent users can never read, overwrite, or clear another user's statement session, and sessions are wiped automatically on disconnect or after **30 minutes of inactivity** in volatile RAM (zero disk writes).
- **128-Bit Opaque REST Tokens**: Stateless HTTP endpoints (`/api/v1/csv/*` and `/widgets/*`) mint unguessable `broc_sess_<32-hex>` tokens with `Cache-Control: no-store` and `Referrer-Policy: no-referrer`.
- **SSRF & Encoding Hardening**: Remote CSV attachment downloads enforce HTTPS-only, DNS resolution guards blocking private/loopback/link-local/metadata (`169.254.169.254`) IPs across redirects, a 10 MB byte cap, and automatic UTF-8 / UTF-16 / Windows-1252 (`€`) decoding. Local server file reads are disabled (`BROC_DISABLE_LOCAL_FILE_READ=1`).
- **Strictly Read-Only Financial Guidance**: Broc provides informational financial analysis and Irish tariff comparisons only, never initiates payments or moves money, and ships zero-egress widget CSPs (`connect_domains: []`).

---

## Included Capabilities (15 MCP Tools + 4 Interactive Widgets)

| Pillar | MCP Tools | HTTP / Discovery Endpoints |
| :--- | :--- | :--- |
| **1. Multi-Bank CSV Analyzer & Sankey Cash Flow (Clara)** | `analyze_bank_csv`, `get_sample_spending_analysis`, `get_cash_flow_sankey`, `query_imported_transactions`, `clear_statement_session` | `POST /api/v1/csv/analyze`, `GET /api/v1/csv/sample`, `POST /api/v1/csv/sankey`, `GET /api/v1/csv/transactions`, `DELETE /api/v1/csv/session`, `/widgets/spending-dashboard`, `/widgets/sankey-cashflow` |
| **2. Broc Data Lab — 2026 Ireland Suite (Dublin, Cork & Galway)** | `analyze_dublin_housing`, `compare_commuter_towns`, `simulate_emigration_vs_dublin`, `calculate_childcare_and_work_tax`, `calculate_irish_wealth_leaks` | `GET /api/v1/datalab/housing`, `/commuter`, `/emigrate`, `/childcare`, `/wealth-leaks`, `/widgets/datalab-explorer` |
| **3. Irish Price & Yield Compare — Help Me Shop (Clive)** | `compare_prices`, `list_price_compare_categories` | `GET` & `POST /api/v1/price-compare`, `GET /api/v1/price-compare/categories`, `/widgets/price-compare` |
| **4. Broc Platform Docs & Editorial Blog** | `get_broc_docs`, `list_blog_posts`, `get_blog_post` (+ `broc://docs/*` resources) | `GET /api/v1/docs`, `GET /api/v1/blog/posts` |
| **5. Zero-Install Kit & AI/MCP Discovery** | — | `GET /launch`, `/skill.md`, `/clara-engine.mjs`, `/clara-audit.py`, `/.well-known/mcp/server-card.json`, `/.well-known/ai-catalog.json`, `/llms.txt`, `/llms-full.txt`, `/sitemap.xml` |

### Supported Bank Statement CSV Formats
- **Revolut** (Standard export, Consolidated Statement v2, Revolut Instant Access Savings)
- **AIB** (Current Account, Online Saver / Savings tier-cliff detection, Credit Card, plus 7/9/12-column headerless exports)
- **Bank of Ireland** & **PTSB / Open24** (headered and 5-column headerless exports)
- **N26**, **Bunq**, **Monzo**, **Nationwide**, and generic `,` / `;` / `\t` CSVs (EU & Anglo decimals, multi-currency EUR conversion).

---

## Local Development & Scripts

```bash
npm install
npm test                # Builds TypeScript + CLI bundle & runs all 5 verification suites
npm start               # Starts Streamable HTTP + REST server on http://localhost:8080
npm run verify:live     # Runs end-to-end smoke tests against https://mcp.broc.fi
npm run pack:plugin     # Builds dist/broc-openai-plugin.zip
npm run pack:m365       # Builds dist/broc-m365-copilot.zip
npm run publish:registry # Validates server.json & publishes to registry.modelcontextprotocol.io
npm run submit:indexnow # Submits broc.fi & mcp.broc.fi sitemaps to IndexNow
```

## License

Copyright © 2026 Broc-AI Limited (`broc.fi`). Source-available under the **Broc Source-Available & MCP Connector License** — see [LICENSE](./LICENSE) for full terms.
