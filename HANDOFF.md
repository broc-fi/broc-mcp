# Session Summary, Architecture Decisions & Next Steps (`broc-mcp`)

*Last updated: 17 Nov 2026*

---

## 1. Product Goal & Key Decisions Agreed

We reviewed `broc-mcp` alongside the Broc homepage repo (`website/web_app/js/landing.js`) and aligned on four core product & engineering decisions:

1. **Direct Chat-Window CSV Access (No Custom Drag-and-Drop Gimmicks Needed)**
   - This is a standalone AI-chat product rather than a clone of the homepage slide-in drawer.
   - What matters is that when a user attaches, pastes, or links a bank `.csv` inside **any** LLM chat window, the system accesses and parses it reliably without truncation or hallucinated arithmetic.
2. **Watertight Clara & Clive Logic + Non-Truncatable Broc Purpose**
   - **#1 Priority (Watertight Analysis)**: CSV cleaning and Irish bill/savings benchmarking must be deterministic and faithful to Clara & Clive's real rules (internal transfer/pocket stripping, merchant refund netting, 7-day P2P split-bill netting, headerless AIB/BOI/PTSB support, 12-month history trimming, extraordinary Revenue/tax separation, active subscription overlap detection, savings tier cliffs, and 33% Irish DIRT net yield math) — never left to LLM mental math.
   - **#2 Priority (Full Broc Value Never Summarised Away)**: General LLMs must not reduce Broc to "a one-off CSV calculator" or strip disposable footers. Every Turn-1 greeting, Markdown report, and HTML widget explicitly communicates what the full **Broc** platform (`broc.fi` / `app.broc.fi`) automates beyond a static CSV:
     - **Clara (*Understand*)**: **60-second read-only Open Banking (Yapily)** live sync across Irish & EU banks, Sankey cash flow, cumulative spend pace, and the **Receipt & Irish Revenue Tax Relief Vault**.
     - **Clive (*Optimise*)**: Year-round contract-expiry & loyalty-penalty monitoring, **Help Me Shop** live comparisons, smart category guardrails, **Assisted Cancelling & Switching**, and **AI Consumer Tenders** where verified Irish providers bid for your business.
     - **Control & Pricing**: 100% **one-tap approval gated** (Broc is read-only and never moves money or changes contracts without explicit approval), EU GDPR hosted (Dublin), **Free Forever (€0/wk)** with manual uploads or **Standard (€1.15/wk · €4.98/mo)** for live Open Banking sync (14-day refund guarantee).
3. **Accessible in *Any* LLM Interface Without Requiring Local Plugin Installs**
   - Note on OpenAI ecosystem (Nov 2026): OpenAI disabled new legacy Custom GPT creation ahead of Dec 11, 2026 retirement, replacing the old GPT Store with the unified **Plugins** sidebar (`plugin.json` + remote `/mcp` + `skills/`).
   - Covered across **three zero-install layers**:
     1. **Universal `/launch` & `/skill.md` + `/clara-engine.mjs` + `/clara-audit.py`**: Works today on **Free ChatGPT, Claude, Gemini, Perplexity, Microsoft Copilot, Mistral Le Chat, Grok, and DeepSeek** via 1-click launch links with zero plugins installed.
     2. **1-Paste Remote MCP (`/mcp`)**: Native 10-tool MCP server + inline interactive HTML dashboards (`text/html;profile=mcp-app` & `text/html+skybridge`) for Claude.ai Integrations, ChatGPT Connectors, Le Chat, Cursor, LibreChat, and Open WebUI.
     3. **OpenAPI 3.1 REST (`/openapi.json` + `/api/v1/*`)**: Includes `openaiFileIdRefs` signed attachment downloads, `csvBase64`, `csvUrl`, raw `text/csv` POST bodies, and `GET /api/v1/price-compare` for read-only web-fetching LLMs.
4. **Launch-Blocking Multi-User Security Hardened**
   - Eliminated shared `"default"` session collisions across users.
   - Added SSRF blocks (protecting Cloud Run `169.254.169.254` metadata & private IPs), strict 30-minute ephemeral RAM TTL, `Cache-Control: no-store`, and upgraded dependencies (`@modelcontextprotocol/sdk@^1.32.2`, `zod@^4.6.7` — **0 npm audit vulnerabilities**).

---

## 2. What Was Built in This Session (`v1.1.0`)

- **`src/engines/session-store.ts`**: Per-connection 128-bit cryptographic namespaces (`mcp_<32-hex>`) for `/mcp` & `/sse` (wiped on disconnect) + server-minted 128-bit opaque tokens (`broc_sess_<32-hex>`) for REST `/api/v1/csv/*` & `/widgets/*`, 30-min idle TTL, 500-session LRU cap, and zero remote disk writes.
- **`src/engines/csv-fetcher.ts`**: Multi-format chat attachment ingestion (`openaiFileIdRefs`, `csvText`, `csvBase64`, `csvUrl`, `csvFiles`) with UTF-8 / UTF-16 / Windows-1252 (`€`) decoding and DNS-validated HTTPS SSRF protection.
- **`src/engines/broc-messaging.ts` & `src/engines/report-formatter.ts`**: Verbatim Turn-1 welcome template + data-bound Section 4 (`Beyond This Single CSV Snapshot — How Broc Automates Your +€X/mo`) woven directly into every audit and comparison.
- **`scripts/bundle-engine.mjs` & `src/engines/cli-bundle-entry.ts`**: Compiles the full 2,950-line TypeScript engine into a standalone zero-dependency 107 KB CLI bundle served at `GET /clara-engine.mjs`.
- **`src/engines/universal-skill.ts`**: Serves `/launch`, `/skill.md`, and the upgraded watertight `/clara-audit.py` (which outputs the finished 4-section Markdown report directly from `stdout` so general LLMs cannot mangle the math or strip Section 4).
- **`src/assets/avatars.ts` & `src/widgets/*`**: Embedded official cropped Clara & Clive portraits into `/launch`, `/assets/avatars/{clara,clive}.png`, and all 3 interactive HTML widgets alongside a pixel-locked Broc Platform footer card (immune to LLM summarization) and short-window / 12-month scope banners.
- **`cloudbuild.yaml`**: Updated from deprecated `gcr.io` to Artifact Registry (`europe-west1-docker.pkg.dev/$PROJECT_ID/cloud-run-source-deploy/broc-mcp`).
- **`tests/verify-all.ts`**: End-to-end verification across multi-bank CSV parsing, SSRF guards, Windows-1252/UTF-16 decoding, MCP & REST multi-user isolation, `clara-engine.mjs`, and Python `clara_audit.py`.

---

## 3. Current Live Cloud Run Deployment

- **GCP Project**: `broc-prod` (`europe-west1`)
- **Cloud Run Service**: `broc-mcp`
- **Current Temporary URL**: `https://broc-mcp-109256584979.europe-west1.run.app`
  - Launchpad: `https://broc-mcp-109256584979.europe-west1.run.app/launch`
  - Remote MCP: `https://broc-mcp-109256584979.europe-west1.run.app/mcp`
  - Universal Skill: `https://broc-mcp-109256584979.europe-west1.run.app/skill.md`
- **Target Custom Domain**: `https://mcp.broc.fi`

> **Important Note on Live Revision**: Revision `00001-dxz` on Cloud Run was deployed from commit `45d0750`. Commits `9371505` → `d41fb46` (official avatars + watertight `clara-engine.mjs` / `clara_audit.py` + non-truncatable Section 4) are pushed to `main` on GitHub and will go live as soon as Step 1 below triggers a new Cloud Run revision!

---

## 4. Quick Resume & Go-Live Checklist (From Any Device)

### Step 0 — Clone or Pull Repo on Your Other Device
```bash
git clone https://github.com/broc-fi/broc-mcp.git
cd broc-mcp
npm install
npm test
```
*(If already cloned: `git pull && npm install && npm test`)*

### Step 1 — Roll Out Latest `main` to Cloud Run (`broc-prod` / `europe-west1`)
Choose **either** CLI deploy (Option A) **or** GitHub Continuous Deployment (Option B):

- **Option A — Direct `gcloud` Deploy (1 command if `gcloud` is installed)**:
  ```bash
  gcloud config set project broc-prod
  gcloud run deploy broc-mcp \
    --source . \
    --region europe-west1 \
    --allow-unauthenticated \
    --port 8080 \
    --memory 512Mi
  ```
- **Option B — GitHub Continuous Deployment (Can also be done from a browser)**:
  1. As `broc-fi` GitHub Org Owner, open **https://github.com/organizations/broc-fi/settings/installations** → **Review request** next to **Google Cloud Build** → **Approve and install** (granting access to `broc-mcp`).
  2. In Google Cloud Console (**Cloud Run → `broc-prod` → `broc-mcp`**) → **Set up continuous deployment** → choose **GitHub** → select `broc-fi/broc-mcp` (`main` branch, Dockerfile `/Dockerfile` or `/cloudbuild.yaml`).

### Step 2 — Run Automated Live Verification (`npm run verify:live`)
Right after Cloud Run finishes deploying, run:
```bash
npm run verify:live
```
This tests the live Cloud Run service end-to-end (`/health`, `/clara-engine.mjs`, `/clara-audit.py`, `/skill.md`, `/launch`, official avatars, widgets, `/openapi.json`, live REST CSV session isolation + wipe, and live Streamable HTTP `/mcp` tool calls).

### Step 3 — Point `mcp.broc.fi` Custom Domain to Cloud Run
1. Map the custom domain in Cloud Run (`broc-mcp` → **Integrations / Custom Domains**) or via CLI:
   ```bash
   gcloud beta run domain-mappings create \
     --service broc-mcp \
     --domain mcp.broc.fi \
     --region europe-west1
   ```
2. In `broc.fi` DNS, add:
   - **Type**: `CNAME`
   - **Name**: `mcp`
   - **Target**: `ghs.googlehosted.com.` *(DNS-only / grey cloud if using Cloudflare while Google provisions the managed SSL cert).*
3. Once `https://mcp.broc.fi/health` responds over HTTPS, pin `PUBLIC_BASE_URL` and re-verify:
   ```bash
   gcloud run services update broc-mcp \
     --region europe-west1 \
     --set-env-vars PUBLIC_BASE_URL=https://mcp.broc.fi

   BROC_LIVE_URL=https://mcp.broc.fi npm run verify:live
   ```

### Step 4 — Interactive Claude & ChatGPT Smoke Tests
1. **Claude (`claude.ai` or Claude Desktop)**:
   - **Remote MCP Connector**: **Settings → Integrations → Add Custom Integration** → paste `https://mcp.broc.fi/mcp` (or `https://broc-mcp-109256584979.europe-west1.run.app/mcp` before DNS cutover). Ask *"Run a sample spending audit and show my Sankey cash flow"* and *"Compare 1Gb broadband vs €65/mo Virgin Media"* to verify inline interactive HTML widgets.
   - **Zero-Install Launchpad**: Open `/launch` → tap **Open in Claude**.
2. **ChatGPT**:
   - **Remote MCP Connector**: **Settings → Apps & Connectors → Create** → paste `/mcp` URL (`Authentication: None`) → verify `text/html+skybridge` widgets render inline.
   - **Zero-Install Launchpad**: Open `/launch` → tap **Open in ChatGPT** → confirm Turn-1 welcome prints verbatim (with Yapily Open Banking, Assisted Cancelling, AI Consumer Tenders, Receipt/Tax Vault, Free €0/wk vs Standard €1.15/wk, and no fake AI portraits), then reply `"Run sample"` or attach a real `.csv` and confirm all **4 numbered sections** render intact.

### Step 5 — Submit to Public AI Directories
Once `https://mcp.broc.fi/mcp` is live:
1. **OpenAI Unified Plugins Directory** (`https://platform.openai.com` → **Apps / Plugins → Upload new plugin**):
   - Zip `.claude-plugin/plugin.json` (as `plugin.json`), an `mcp.json` pointing to `https://mcp.broc.fi/mcp`, `skills/`, and `agents/` and submit so `@broc` appears in ChatGPT's left-sidebar **Plugins** directory.
2. **Anthropic Claude Integrations / MCP Directory**:
   - Submit `https://mcp.broc.fi/mcp` to Anthropic's remote MCP directory.
3. **Link from `broc.fi` (Optional)**:
   - Add a subtle *"Use Clara & Clive in ChatGPT / Claude / Any AI → `mcp.broc.fi/launch`"* link in the `broc.fi` footer or `links.broc.fi`.
