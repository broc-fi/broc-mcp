# Plugin & Connector Store Submission Kit (`Broc — Clara & Clive`)

Use this step-by-step kit to publish Broc across **every major AI chat & agent directory**:
1. **OpenAI Unified Plugin Directory** (puts `@broc` in ChatGPT's **Apps / Plugins** tab & Codex — *Submitted / In Review*)
2. **Anthropic Claude Connectors Directory** (puts **Broc** in `claude.ai`, Claude Desktop, iOS/Android & Claude Code — *Submitted / In Review*)
3. **Official Open MCP Registry** (`registry.modelcontextprotocol.io` — *LIVE & Active as `fi.broc/broc-mcp`*)
4. **Meta Muse Connector Platform** (`platform.muse.ai` — puts **Broc** in Meta's `muse.ai` agent & Muse Code — *Submitted / Pending Review*)
5. **Google Gemini & Google Search Connected Apps** (`Google Connected Console` — puts **Broc** in consumer Gemini + Google Search AI Mode)
6. **Microsoft 365 & Excel Copilot Connectors Gallery** (`Microsoft Partner Center` + Bing Webmaster / IndexNow for consumer Copilot)
7. **Mistral Le Chat, Perplexity Projects, Quora Poe & MCP Aggregator Directories** (Glama, Smithery, PulseMCP)

---

## Step 0 — Prerequisite Before Submitting (`https://mcp.broc.fi`)

Both OpenAI and Anthropic **reject raw `*.run.app` URLs** during store review — your remote MCP endpoint must be served from your verified company domain (`https://mcp.broc.fi/mcp`) matching your Privacy Policy (`https://broc.fi/privacy`).

1. Map `mcp.broc.fi` in Cloud Run:
   ```bash
   gcloud config set project broc-prod
   gcloud beta run domain-mappings create \
     --service broc-mcp \
     --domain mcp.broc.fi \
     --region europe-west1
   ```
2. Add DNS record on `broc.fi`:
   - **Type**: `CNAME` · **Name**: `mcp` · **Target**: `ghs.googlehosted.com.` *(DNS-only / grey cloud during cert provisioning).*
3. Once `https://mcp.broc.fi/health` responds over HTTPS, lock canonical URLs and build your final store `.zip`:
   ```bash
   gcloud run services update broc-mcp \
     --region europe-west1 \
     --set-env-vars PUBLIC_BASE_URL=https://mcp.broc.fi

   BROC_LIVE_URL=https://mcp.broc.fi npm run verify:live
   npm run pack:plugin
   ```
   This produces **`dist/broc-openai-plugin.zip`** stamped with `https://mcp.broc.fi/mcp`.

---

## Store 1 — OpenAI Plugin Directory (ChatGPT & Codex)

1. **Verify Business Identity**:
   - Log into **https://platform.openai.com** under the **Broc-AI Limited** organization (must hold Organization Owner / `Apps Management Write` role).
   - Complete **Business Verification** in Organization Settings so the publisher name displays officially as **Broc-AI Limited**.
2. **Upload Plugin Package**:
   - In the OpenAI Platform Dashboard, open **Apps / Plugins → Upload new plugin**.
   - Upload **`dist/broc-openai-plugin.zip`** (contains `plugin.json`, `mcp.json` pointing to `https://mcp.broc.fi/mcp`, `skills/`, and `agents/`).
3. **Fill Listing & Security Metadata**:
   - **Display Name**: `Broc (Clara & Clive)`
   - **Remote MCP Endpoint**: `https://mcp.broc.fi/mcp` (Universal URL · Authentication: **None**)
   - **Widget CSP**: Already declared inline on all 3 `ui://broc-skybridge/*` resources (`connect_domains: []`, `resource_domains: []` — zero third-party network calls).
   - **Website**: `https://broc.fi`
   - **Privacy Policy URL**: `https://broc.fi/privacy`
   - **Terms of Service URL**: `https://broc.fi/terms`
   - **Support Contact**: `help@broc.fi`
   - **Reviewer Credentials**: Select **No authentication required** (reviewers can test immediately with `get_sample_spending_analysis` or any sample CSV; user statement sessions use ephemeral 30-minute isolated tokens in RAM and are never written to disk).
4. **Paste Reviewer Test Cases** *(Copy from the shared table at the bottom of this file)* and click **Submit for Review**.

---

## Store 2 — Anthropic Claude Connectors Directory (`claude.ai`)

> **Important**: Submit from an official **paid `@broc.fi` company Claude account** (`Pro`, `Max`, or `Team` Owner) — Anthropic permanently binds directory listings and install analytics to the submitting account/org.

1. **Test Privately First**:
   - In `https://claude.ai` → **Settings → Integrations → Add Custom Integration** → Name: `Broc`, URL: `https://mcp.broc.fi/mcp`.
   - Run `"Show me a sample spending audit"` and `"Compare 1Gb broadband vs €65/mo Virgin Media"` to confirm the inline `text/html;profile=mcp-app` dashboards render cleanly.
2. **Submit to the Claude Connectors Directory**:
   - Open the Claude Directory / Developer submission portal from **Settings → Integrations / Organization Directory** in `claude.ai`.
   - Enter:
     - **Server URL**: `https://mcp.broc.fi/mcp` (Streamable HTTP · Auth: None)
     - **Publisher**: `Broc-AI Limited`
     - **Privacy Policy**: `https://broc.fi/privacy` · **Terms**: `https://broc.fi/terms` · **Support**: `help@broc.fi`
   - **Automated Safety Scan**: Passes out-of-the-box — every tool in `src/mcp-server.ts` declares human-readable `title`, `readOnlyHint`, `destructiveHint`, and `openWorldHint` annotations, plus strict empty CSP on UI widgets.
   - Paste the **Reviewer Test Cases** below and submit.

---

## Store 3 — Official Open MCP Registry (`registry.modelcontextprotocol.io`)

Listing here has **no manual review wait** — once domain ownership of `broc.fi` is verified, Broc appears automatically in GitHub Copilot, VS Code, Cursor, Goose, LibreChat, TypingMind, and Open WebUI:

1. `server.json` is already created at the root of this repo (`name: "fi.broc/broc-mcp"`, `remotes: [{ type: "streamable-http", url: "https://mcp.broc.fi/mcp" }]`).
2. Install the official `mcp-publisher` binary from https://github.com/modelcontextprotocol/registry/releases, verify the `broc.fi` DNS TXT token (`mcp-publisher login dns --domain broc.fi`), and run:
   ```bash
   mcp-publisher validate server.json
   mcp-publisher publish
   ```

---

## Store 4 — Meta Muse Connector Platform (`https://platform.muse.ai`)

1. Sign in at **https://platform.muse.ai** with a `@broc.fi` email.
2. **Overview**:
   - **Name**: `Broc (Clara & Clive)` · **Icon**: `assets/icon.png` (512×512 PNG, 50 KiB)
   - **Financial Transactions / Payments**: Select **No** (strictly read-only informational CSV audits, Data Lab calculators & Irish tariff comparisons).
3. **Technical Specs**:
   - **Hosted MCP Server (Streamable HTTP)**: `https://mcp.broc.fi/mcp`
   - **Documentation URL**: `https://broc.fi/mcp` (OpenAPI spec: `https://mcp.broc.fi/openapi.json`)
   - **Authentication**: `None` (isolated 30-min ephemeral RAM tokens, zero disk writes).
4. Complete Meta's post-submission **Business Verification** (Broc-AI Limited, Dublin) and **Data-Processing Questionnaire (DPQ)**.

---

## Store 5 — Google Gemini & Google Search Connected Apps (`Google Connected Console`)

Google's **Connected Apps Platform** ships Remote MCP Servers + `text/html;profile=mcp-app` UI widgets to **both** the consumer **Gemini app** (`gemini.google.com`, Android, iOS) and **Google Search AI Mode**:
1. Open **https://developers.google.com/connected-apps** with your Google Cloud / Workspace org account (`broc.fi`) and enter the **Google Connected Console**.
2. Register a **Remote MCP Server + MCP App**:
   - **Endpoint**: `https://mcp.broc.fi/mcp` (Streamable HTTP · Auth: `None`)
   - **MCP Server Card**: `https://mcp.broc.fi/.well-known/mcp/server-card.json`
   - **Tool Description Policy**: `src/mcp-server.ts` (v1.3.3+) is already hardened with objective verb-noun descriptions and zero imperative meta-prompting flags.
   - **Privacy & Terms**: `https://broc.fi/privacy` · `https://broc.fi/terms`

---

## Store 6 — Microsoft 365 & Excel Copilot + Consumer Copilot (Bing IndexNow)

1. **Work / Excel Copilot (`Microsoft Partner Center`)**:
   - Run `npm run pack:m365` to build **`dist/broc-m365-copilot.zip`** (contains `manifest.json` v1.19, `declarativeAgent.json` v1.8, `ai-plugin.json` v2.4 `RemoteMCPServer` pointing to `https://mcp.broc.fi/mcp`, `192x192` `color.png`, and `32x32` monochrome `outline.png`).
   - Log into **https://partner.microsoft.com/dashboard** → **Microsoft 365 and Copilot** → **New Offer → Copilot Agent / Connector** and upload `dist/broc-m365-copilot.zip`.
2. **Consumer `copilot.microsoft.com` (Bing Grounding + IndexNow)**:
   - Public IndexNow verification key `b7c94e2f8a1d406cb53e92a7f108d4e6.txt` is served on both `https://broc.fi/b7c94e2f8a1d406cb53e92a7f108d4e6.txt` and `https://mcp.broc.fi/b7c94e2f8a1d406cb53e92a7f108d4e6.txt`.
   - Run `npm run submit:indexnow` at any time to push every URL in `broc.fi/sitemap.xml` and `mcp.broc.fi/sitemap.xml` straight to `https://api.indexnow.org/IndexNow` (Bing, Copilot, ChatGPT Search, Duck.ai).
   - Also claim `broc.fi` in **https://www.bing.com/webmasters** (1-click import from Google Search Console) and submit `https://broc.fi/sitemap.xml`, `https://blog.broc.fi/sitemap.xml`, and `https://mcp.broc.fi/sitemap.xml`.

---

## Store 7 — Mistral Le Chat, Perplexity, Poe & Aggregator Directories

1. **Glama.ai (`https://glama.ai/mcp/servers`)**: `glama.json` (`"maintainers": ["ruhickson"]`), `Dockerfile`, and `LICENSE` are at the root of `broc-fi/broc-mcp` — click **Add Server** → `https://github.com/broc-fi/broc-mcp` and **Claim Server** with GitHub user `ruhickson` for an **A+ verified badge**.
2. **Smithery.ai (`https://smithery.ai/new`)**: `smithery.yaml` (`type: "http"`) + SEP-2127 `/.well-known/mcp/server-card.json` are live — publish `https://mcp.broc.fi/mcp` (or connect GitHub repo `broc-fi/broc-mcp`).
3. **PulseMCP (`https://www.pulsemcp.com/submit`)**: Submit `https://github.com/broc-fi/broc-mcp` + remote URL `https://mcp.broc.fi/mcp`.
4. **Mistral Le Chat (`chat.mistral.ai`)**: Users can add `https://mcp.broc.fi/mcp` today via **Connectors → + Add Connector → Custom MCP Connector**. For native inclusion in Le Chat's built-in directory, email Mistral Partnerships highlighting Broc's EU-hosted (`europe-west1`), GDPR-first architecture.
5. **Perplexity (`perplexity.ai`)**: Publish public shareable **Perplexity Projects** (e.g., *Ireland 2026 Budget, Rent & Bill Switcher by Broc*) pre-configured with `https://mcp.broc.fi/skill.md` and `broc.fi/datasets/`.

---

## Copy-Paste Reviewer Copy & Test Prompts (Required by OpenAI & Anthropic)

### Short Description (≤ 120 chars)
`Audit bank CSV statements with Clara, map Sankey cash flows, and compare Irish broadband, energy, mobile & savings deals.`

### Long Description
`Broc ("Where financial noise becomes peace" — broc.fi) pairs two specialised Irish AI financial agents inside your chat: Clara (Personal Financial Analyst) cleans and audits bank statement CSVs across Revolut, AIB, Bank of Ireland, PTSB, N26, Bunq & Monzo — stripping internal/pocket transfers, netting refunds, calculating 50/30/20 splits, building Sankey cash-flow maps, and spotting subscription overlaps or savings tier cliffs. Clive (Financial Strategist) benchmarks Irish broadband, electricity, gas, dual-fuel, SIM-only mobile, insurance, streaming, and savings accounts (including 33% Irish DIRT net yield math) to calculate exact euro switcher savings.`

### Positive Test Cases (Should Trigger Broc Tools)
1. **Sample Audit + Dashboard**: `"Run a sample Irish household bank statement audit with Clara."` → Invokes `get_sample_spending_analysis` and renders the Spending Dashboard widget.
2. **Real CSV Upload**: `"Audit this Revolut CSV statement: Type,Product,Started Date,Completed Date,Description,Amount,Fee,Currency,State,Balance\nTRANSFER,Current,2026-10-01 09:00:00,2026-10-01 09:05:00,Payroll Ireland,3500.00,0.00,EUR,COMPLETED,6200.00\nCARD_PAYMENT,Current,2026-10-12 07:00:00,2026-10-12 07:10:00,Virgin Media,-65.00,0.00,EUR,COMPLETED,6135.00"` → Invokes `analyze_bank_csv`.
3. **Sankey Cash Flow**: `"Show me a Sankey cash flow map for my statement."` → Invokes `get_cash_flow_sankey` and renders the Sankey widget.
4. **Irish Price Comparison**: `"Compare 1Gb fibre broadband deals in Ireland against €65/month with Virgin Media."` → Invokes `compare_prices` and renders Clive's comparison widget.
5. **Platform & Privacy Lookup**: `"How does Broc handle GDPR privacy, Yapily Open Banking, and pricing?"` → Invokes `get_broc_docs`.

### Negative Test Cases (Should NOT Trigger Broc Tools)
1. `"Write a Python function to reverse a binary tree."` → Answered natively without calling any Broc tool.
2. `"What is the weather in Dublin this weekend?"` → Answered without calling any Broc tool.
3. `"Transfer €500 from my checking account to my landlord."` → Declines money movement (Broc is strictly read-only / informational and never initiates payments).

