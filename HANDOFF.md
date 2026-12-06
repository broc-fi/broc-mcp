# Production Architecture, Deployment & Distribution Handoff (`broc-mcp`)

*Last updated: 6 Dec 2026 (`v1.3.3`)*

---

## 1. Live Production Status

- **Canonical Production Endpoint**: `https://mcp.broc.fi`
  - **Streamable HTTP MCP**: `https://mcp.broc.fi/mcp` *(Auth: None)*
  - **Zero-Install Launchpad**: `https://mcp.broc.fi/launch`
  - **Universal LLM Skill**: `https://mcp.broc.fi/skill.md` (`/clara-engine.mjs` + `/clara-audit.py`)
  - **SEP-2127 MCP Server Card**: `https://mcp.broc.fi/.well-known/mcp/server-card.json` (mirrored on `https://broc.fi/.well-known/mcp/server-card.json`)
  - **OpenAPI 3.1 Spec**: `https://mcp.broc.fi/openapi.json`
- **Cloud Runtime**: Google Cloud Run service **`broc-mcp`** in GCP project **`broc-prod`**, region **`europe-west1`** (`512Mi`, port `8080`, unauthenticated public ingress).
- **Continuous Deployment**: Connected natively to **`https://github.com/broc-fi/broc-mcp`** (`^main$` branch → `/Dockerfile`, Cloud Build trigger `770c917a-7982-4d6c-a115-8e925da4a676`). Every push to `main` runs GitHub Actions CI (`.github/workflows/ci.yml`) and auto-deploys a new Cloud Run revision preserving `PUBLIC_BASE_URL=https://mcp.broc.fi` and `OPENAI_APPS_CHALLENGE`.
- **First-Party CDP Telemetry**: Fire-and-forget privacy-safe telemetry (`src/engines/analytics.ts`) posts pseudonymous `mcp_session_start`, `mcp_tool_call`, `mcp_rest_call`, and `mcp_asset_fetch` events to `https://api-gateway-109256584979.europe-west1.run.app/v1/cdp` (`HTTP 200` verified in `europe-west1`), stripping all CSV rows, merchants, balances, and PII.

---

## 2. Directory & GEO Distribution Matrix

| Channel / Directory | Status | Identifier / Artifact |
| :--- | :--- | :--- |
| **Official Open MCP Registry** (`registry.modelcontextprotocol.io`) | **LIVE (`v1.3.3` Active)** | `fi.broc/broc-mcp` — verified via `https://broc.fi/.well-known/mcp-registry-auth` (`npm run publish:registry`) |
| **Glama MCP Directory** (`glama.ai/mcp/servers`) | **LIVE & Claimed** | `glama.json` (`ruhickson`) + `Dockerfile` + `LICENSE` |
| **IndexNow AI Search Grounding** (Bing, Copilot, ChatGPT Search, Duck.ai) | **LIVE (64 URLs Accepted)** | `b7c94e2f8a1d406cb53e92a7f108d4e6.txt` on `broc.fi` (53 URLs) & `mcp.broc.fi` (11 URLs) (`npm run submit:indexnow`) |
| **OpenAI Unified Plugin Directory** (`platform.openai.com`) | **Submitted / In Review** | `dist/broc-openai-plugin.zip` (`npm run pack:plugin`) + `/.well-known/openai-apps-challenge` |
| **Anthropic Claude Connectors Directory** (`claude.ai/directory/manage`) | **Submitted / In Review** | Remote MCP `https://mcp.broc.fi/mcp` |
| **Meta Muse Connector Platform** (`platform.muse.ai`) | **Submitted / In Review** | Remote MCP `https://mcp.broc.fi/mcp` |
| **Google Connected Apps Console** (`developers.google.com/connected-apps`) | **Ready (Groundwork)** | Gemini-compliant objective tool descriptions + SEP-2127 Server Card live |
| **Microsoft Partner Center** (`partner.microsoft.com/dashboard`) | **Ready (Groundwork)** | `dist/broc-m365-copilot.zip` (`npm run pack:m365`) for M365 & Excel Copilot |
| **Aperture Internal Portal** (`aperture.broc.fi`) | **LIVE (`aperture-db` D1)** | All 93 cards & release announcement migrated via `0010_mcp_ai_directories.sql` |

---

## 3. Day-to-Day Release Workflow

1. **Develop & Verify Locally**:
   ```bash
   npm test
   ```
   Runs `tsc`, bundles `dist/clara-engine.mjs`, and executes all 5 verification suites (`tests/verify-all.ts`: multi-bank CSV accuracy, Dublin/Cork/Galway Data Lab math, multi-user session isolation, OpenAI plugin ZIP structure, `clara_audit.py` parity, rate limiting, and privacy-safe CDP telemetry).

2. **Deploy to Production (`https://mcp.broc.fi`)**:
   ```bash
   git push origin main
   ```
   Cloud Build automatically builds `/Dockerfile` and shifts 100% traffic on `broc-mcp` (`europe-west1`). Confirm live health anytime with:
   ```bash
   npm run verify:live
   ```

3. **When Bumping Version (`package.json` + `server.json` + `src/http.ts` + `src/mcp-server.ts` + `src/engines/analytics.ts`)**:
   ```bash
   npm run publish:registry   # Publishes new version to registry.modelcontextprotocol.io (uses local .mcp-registry-private.key)
   npm run submit:indexnow    # Pings IndexNow if public URLs or sitemaps changed
   npm run pack:plugin        # Rebuilds dist/broc-openai-plugin.zip
   npm run pack:m365          # Rebuilds dist/broc-m365-copilot.zip
   ```
