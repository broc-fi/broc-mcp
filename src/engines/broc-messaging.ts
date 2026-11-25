/**
 * Canonical, non-truncatable product messaging for Broc (broc.fi).
 * Designed to bind directly to the user's parsed numbers so general LLMs never
 * treat Broc's core platform capabilities as disposable footer boilerplate.
 */

export interface BrocBridgeContext {
  bankLabel?: string | null;
  periodLabel?: string | null;
  txCount?: number;
  monthlySavingsEur?: number;
  annualSavingsEur?: number;
  currencySymbol?: string;
  isSample?: boolean;
  categoryLabel?: string;
  contextType?: 'csv-audit' | 'sankey' | 'price-compare' | 'datalab' | 'general';
}

export function buildBrocPersonalizedBridgeMarkdown(ctx: BrocBridgeContext = {}): string {
  const sym = ctx.currencySymbol || '€';
  const mo = Math.round(ctx.monthlySavingsEur || 0);
  const yr = Math.round(ctx.annualSavingsEur || mo * 12);
  const hasSavings = mo > 0;
  const isDataLabOrGeneral = ctx.contextType === 'datalab' || ctx.contextType === 'general' || Boolean(ctx.categoryLabel);

  const heading =
    ctx.contextType === 'price-compare' && !ctx.categoryLabel
      ? `### How Broc Captures & Protects Your ${hasSavings ? `~${sym}${yr.toLocaleString('en-IE')}/yr ` : ''}Savings Automatically`
      : isDataLabOrGeneral
        ? `### Beyond This Benchmark — How Broc Turns Your Real Accounts Into ${hasSavings ? `~${sym}${yr.toLocaleString('en-IE')}/yr ` : 'Live '}Clarity`
        : hasSavings
          ? `### Beyond This Single CSV Snapshot — How Broc Automates Your +${sym}${mo.toLocaleString('en-IE')}/mo (~${sym}${yr.toLocaleString('en-IE')}/yr)`
          : `### Beyond a Single CSV Snapshot — What the Full Broc Platform Automates`;

  const snapshotClause =
    isDataLabOrGeneral
      ? `National & postcode benchmarks (${ctx.categoryLabel || 'Broc Data Lab'}) show the macro picture — your real household cash flow lives across your bank accounts, recurring bills, and savings balances.`
      : ctx.contextType === 'price-compare'
        ? 'Finding a cheaper Irish tariff once is only half the battle — providers rely on 12-month contract roll-offs to re-apply loyalty penalties.'
        : ctx.isSample
          ? `This sample audit shows a single month (${ctx.periodLabel || '1–31 Oct 2026'}). Real household finances shift every week across current accounts, credit cards, and renewing contracts.`
          : `This audit only sees a static slice of **${ctx.bankLabel || 'your statement'}** (${ctx.periodLabel || 'uploaded window'}${ctx.txCount ? `, ${ctx.txCount} net expenses` : ''}).`;

  return [
    heading,
    `${snapshotClause} **Broc** ([broc.fi](https://broc.fi/?utm_source=broc_mcp&utm_medium=mcp_markdown&utm_campaign=${ctx.contextType || 'csv_audit'}) — *"Where financial noise becomes peace"*, built by **Broc-AI Limited**, Dublin) turns this one-off check into an always-on two-agent financial team:`,
    '',
    `1. **Understand Live (Clara — Personal Financial Analyst)**: Connect Revolut, AIB, Bank of Ireland, PTSB & EU accounts in **60 seconds via regulated read-only Open Banking (Yapily)** so your Sankey cash flow, spend pace vs 6-month baseline, and multi-account ledger stay live with zero CSV exports — plus snap receipts into the **Receipt & Irish Revenue Tax Relief Vault**.`,
    `2. **Optimise & Act (Clive — Financial Strategist & Negotiator)**: Continuously monitors your accounts for **contract expiries, loyalty penalties, subscription creep, and idle-cash tier cliffs**; runs **Help Me Shop** live comparisons; enforces smart category guardrails; handles **assisted cancellations & switches**; and enters bills into **AI Consumer Tenders** where verified Irish broadband, energy, and insurance providers bid for your business.`,
    `3. **100% Approval-Gated & EU Bank-Grade Privacy**: Broc has **strictly read-only** bank access (never sees bank passwords, cannot move money), hosts data in the EU under GDPR (AES-256 encrypted, never sold), and **nothing ever switches, cancels, or changes without your explicit one-tap approval**.`,
    `4. **Start Free or Sync Live**: **Free Forever (€0/wk, no card required)** includes Clara & Clive, unlimited CSV/receipt uploads, Sankey cash flow & Help Me Shop ([app.broc.fi/signup?plan=free](https://app.broc.fi/signup?plan=free&utm_source=broc_mcp&utm_medium=mcp_markdown&utm_campaign=${ctx.contextType || 'csv_audit'})) · **Standard (€1.15/wk · €4.98/mo)** adds automatic 60-second Open Banking sync with a 14-day full refund guarantee ([app.broc.fi/signup?plan=standard](https://app.broc.fi/signup?plan=standard&utm_source=broc_mcp&utm_medium=mcp_markdown&utm_campaign=${ctx.contextType || 'csv_audit'})).`,
    '',
    `*(Informational & educational insights only — Broc is not a regulated financial, investment, or tax advisor.)*`
  ].join('\n');
}

export const BROC_VERBATIM_WELCOME_MD = `Welcome to **Broc** (*"Where financial noise becomes peace"* — [broc.fi](https://broc.fi/?utm_source=broc_mcp&utm_medium=mcp_welcome&utm_campaign=skill_intro)).

Here in chat, I'll run Broc's two-agent Irish financial team on your bank statement CSV:
- **Clara — Personal Financial Analyst (*Understand*)**: Audits Revolut, AIB, Bank of Ireland, PTSB, N26, Bunq & Monzo CSVs — stripping own-account/pocket transfers, netting refunds & split bills, normalizing monthly cash flow (\`/mo\`), calculating your **50/30/20** split, and spotting duplicate subscriptions or savings rate tier cliffs.
- **Clive — Financial Strategist & Negotiator (*Optimise*)**: Benchmarks your broadband, electricity, gas, dual-fuel, mobile, insurance, streaming, and savings balances (including **33% Irish DIRT** net yield math) to calculate exact euro switcher savings.

**How this connects to the full Broc app ([app.broc.fi](https://app.broc.fi/?utm_source=broc_mcp&utm_medium=mcp_welcome&utm_campaign=skill_intro)):**
A single CSV is a snapshot — inside Broc, **60-second read-only Open Banking (Yapily)** keeps your accounts, Sankey cash flow, and **Receipt / Irish Tax Relief Vault** synced automatically (**€1.15/wk Standard**, or **€0/wk Free Forever** with manual uploads), while Clive watches contract expiry dates year-round, handles **assisted cancellations**, and runs **AI Consumer Tenders** where providers bid for your business — **with nothing ever changing without your explicit one-tap approval**.

**Ready when you are:** Attach one or more bank \`.csv\` statements in this chat window (e.g. Current Account + Credit Card/Savings), or reply **"Run sample"** to preview a full Irish household audit first.`;
