import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import {
  AnalysisReport,
  buildSampleAnalysisReport,
  formatMoney,
  formatMoneyInt
} from './engines/csv-analyzer.js';
import { buildSankeyCashFlow } from './engines/sankey-builder.js';
import {
  ingestCSVStatements,
  getActiveSessionOrSample,
  querySessionTransactions,
  clearStatementSession,
  generateConnectionNamespace,
  SessionScopeOptions
} from './engines/session-store.js';
import { resolveChatCsvInputs } from './engines/csv-fetcher.js';
import {
  comparePrices,
  listPriceCompareCategories,
  PriceCompareCategory
} from './engines/price-compare.js';
import { listBrocBlogPosts, getBrocBlogPost } from './engines/blog-service.js';
import { getBrocDocs, DOC_SECTIONS, LLMS_TXT } from './engines/docs-service.js';
import { BROC_PURPOSE_SUMMARY_MD } from './engines/universal-skill.js';
import {
  SPENDING_DASHBOARD_URI,
  buildSpendingDashboardHtml
} from './widgets/spending-dashboard.js';
import {
  SANKEY_WIDGET_URI,
  buildSankeyWidgetHtml
} from './widgets/sankey-widget.js';
import {
  PRICE_COMPARE_WIDGET_URI,
  buildPriceCompareWidgetHtml
} from './widgets/price-compare-widget.js';

const SKYBRIDGE_SPENDING_URI = 'ui://broc-skybridge/spending-dashboard.html';
const SKYBRIDGE_SANKEY_URI = 'ui://broc-skybridge/sankey-cashflow.html';
const SKYBRIDGE_COMPARE_URI = 'ui://broc-skybridge/price-compare.html';

export function formatReportMarkdown(report: AnalysisReport, sessionId = 'default'): string {
  const sym = report.currencySymbol || '€';
  const lines: string[] = [
    `## Clara's Spending & Savings Audit — ${report.bankLabel || report.fileName}${report.isSample ? ' (Sample)' : ''}`,
    `- **Period Covered**: ${report.periodLabel} (${report.durationLabel}, normalized over ${report.monthsLabel})`,
    `- **Transactions Analysed**: ${report.txCount} net expenses`,
    `- **Normalized Monthly Spend**: **${formatMoney(report.monthlySpend, sym)}/mo** (${formatMoney(report.totalSpend, sym)} total in window)`,
    `- **Normalized Monthly Inflow**: **${formatMoney(report.monthlyIncome, sym)}/mo**`,
    ...(report.closingBalance !== null
      ? [`- **Closing Balance**: **${formatMoney(report.closingBalance, sym)}**`]
      : []),
    `- **50 / 30 / 20 Split**: **${report.needsPct}%** Needs · **${report.wantsPct}%** Wants · **${report.savingsPct}%** Savings`,
    `- **Estimated Savings Potential**: **+${formatMoneyInt(report.totalMonthlySavings, sym)}/mo (~${formatMoneyInt(report.totalAnnualSavings, sym)}/yr)**`,
    ...(report.isSample
      ? []
      : [
          `- **Isolated Session ID**: \`${sessionId}\` (ephemeral in-memory session ready for \`query_imported_transactions\`, \`get_cash_flow_sankey\`, or \`clear_statement_session\`)`
        ])
  ];

  if (report.isShortPeriod && !report.isSample) {
    lines.push(
      '',
      `> **Short Statement Window (${report.durationLabel})**: Figures are normalized to monthly (\`/mo\`) pace. Sharing 1+ full months of CSV data improves recurring bill accuracy.`
    );
  }

  if (report.extraordinaryItems && report.extraordinaryItems.length > 0) {
    lines.push(
      '',
      `> **Note**: Excluded ${report.extraordinaryItems.length} extraordinary one-off/tax item(s) (${report.extraordinaryItems.map(x => `${x.name}: ${formatMoney(x.total, sym)}`).join(', ')}) from monthly everyday baselines.`
    );
  }

  lines.push(
    '',
    '### Monthly Category Breakdown',
    '| Category | Monthly Avg | Share | Txns | Top Merchants | Status |',
    '| :--- | :--- | :--- | :--- | :--- | :--- |',
    ...report.allCategories.map(c => {
      const topM = c.merchants
        .slice(0, 3)
        .map(m => `${m.name} (${formatMoneyInt(m.monthlyAmount, sym)}/mo)`)
        .join(', ');
      return `| **${c.name}** | ${formatMoney(c.monthlyAmount, sym)}/mo | ${c.pct}% | ${c.txCount} | ${topM || '—'} | ${c.badgeText || 'OK'} |`;
    })
  );

  if (report.opportunities.length > 0) {
    lines.push('', "### Clara & Clive's Ranked Savings Opportunities");
    for (const opp of report.opportunities) {
      lines.push(
        `- **${opp.title}** (**+${formatMoneyInt(opp.monthlySavings, sym)}/mo · ~${formatMoneyInt(opp.annualSavings, sym)}/yr**): ${opp.description}${opp.suggestedAction ? ` *(Next step: \`${opp.suggestedAction}\`)*` : ''}`
      );
    }
  }

  lines.push('', '---', '', BROC_PURPOSE_SUMMARY_MD);

  return lines.join('\n');
}

export interface CreateBrocMcpServerOptions {
  /**
   * Cryptographic per-connection namespace ensuring sessions created on one MCP connection
   * can never be read, overwritten, or cleared by any other user/connection.
   */
  connectionNamespace?: string;
}

export function createBrocMcpServer(options: CreateBrocMcpServerOptions = {}): McpServer {
  const connectionNamespace = options.connectionNamespace || generateConnectionNamespace();
  const sessionScope: SessionScopeOptions = { namespace: connectionNamespace };

  const server = new McpServer(
    {
      name: 'broc-financial-mcp',
      version: '1.1.0'
    },
    {
      instructions:
        'Broc AI Financial Assistant ("Where financial noise becomes peace" — broc.fi), featuring Clara (Personal Financial Analyst) and Clive (Financial Strategist & Negotiator). ' +
        'Never generate AI portraits or search stock images for Clara or Clive — only use Broc’s official avatars (https://broc.fi/assets/images/avatars/clara.png and https://broc.fi/assets/images/avatars/clive.png) or text-only headers. ' +
        'When a user attaches, pastes, or links a bank CSV in chat, pass its content (`csvText`, `csvBase64`, `csvUrl`, or local `filePath`) to `analyze_bank_csv` (if a file is very large in a sandbox, you may pass multiple chunks with `appendToExistingSession: true` or keep Date/Description/Amount/Currency/Balance columns). ' +
        'Use `get_cash_flow_sankey` and `query_imported_transactions` for follow-up analysis, `compare_prices` for Clive’s Irish broadband/energy/mobile/savings/insurance/streaming comparisons, and `get_broc_docs` / `list_blog_posts` to explain Broc’s mission, read-only Open Banking (Yapily), and Free (€0/wk) vs Standard (€1.15/wk) plans.'
    }
  );

  // ─────────────────────────────────────────────────────────────────────────
  // 1. UI WIDGET RESOURCES (Dual MCP Apps + OpenAI Apps SDK Skybridge)
  // ─────────────────────────────────────────────────────────────────────────

  const sampleSeedReport = buildSampleAnalysisReport();
  const sampleSeedSankey = buildSankeyCashFlow(sampleSeedReport, null);
  const sampleSeedCompare = comparePrices({ query: '1Gb fibre broadband Ireland', category: 'broadband' });

  const registerDualWidget = (
    name: string,
    mcpAppUri: string,
    skybridgeUri: string,
    description: string,
    htmlBuilder: () => string
  ) => {
    server.registerResource(
      `${name}-mcp-app`,
      mcpAppUri,
      {
        title: description,
        description,
        mimeType: 'text/html;profile=mcp-app'
      },
      async () => ({
        contents: [
          {
            uri: mcpAppUri,
            mimeType: 'text/html;profile=mcp-app',
            text: htmlBuilder()
          }
        ]
      })
    );

    server.registerResource(
      `${name}-skybridge`,
      skybridgeUri,
      {
        title: `${description} (ChatGPT Apps SDK)`,
        description,
        mimeType: 'text/html+skybridge'
      },
      async () => ({
        contents: [
          {
            uri: skybridgeUri,
            mimeType: 'text/html+skybridge',
            text: htmlBuilder()
          }
        ]
      })
    );
  };

  registerDualWidget(
    'spending-dashboard',
    SPENDING_DASHBOARD_URI,
    SKYBRIDGE_SPENDING_URI,
    'Clara Interactive Spending & Savings Dashboard',
    () => buildSpendingDashboardHtml({ report: sampleSeedReport })
  );

  registerDualWidget(
    'sankey-cashflow',
    SANKEY_WIDGET_URI,
    SKYBRIDGE_SANKEY_URI,
    'Clara Interactive Sankey Cash Flow Map',
    () => buildSankeyWidgetHtml({ sankey: sampleSeedSankey })
  );

  registerDualWidget(
    'price-compare',
    PRICE_COMPARE_URI_CONST(),
    SKYBRIDGE_COMPARE_URI,
    'Clive Help Me Shop Irish Price Comparison Cards',
    () => buildPriceCompareWidgetHtml({ comparison: sampleSeedCompare })
  );

  // ─────────────────────────────────────────────────────────────────────────
  // 2. DOCUMENTATION RESOURCES (broc://docs/*)
  // ─────────────────────────────────────────────────────────────────────────

  server.registerResource(
    'broc-llms-txt',
    'broc://docs/llms.txt',
    {
      title: 'Broc Overview (llms.txt)',
      description: 'Concise overview of Broc, Clara & Clive, security, leadership, and official links.',
      mimeType: 'text/markdown'
    },
    async () => ({
      contents: [{ uri: 'broc://docs/llms.txt', mimeType: 'text/markdown', text: LLMS_TXT }]
    })
  );

  for (const section of DOC_SECTIONS) {
    server.registerResource(
      `broc-doc-${section.id}`,
      section.uri,
      {
        title: section.title,
        description: section.summary,
        mimeType: 'text/markdown'
      },
      async () => ({
        contents: [{ uri: section.uri, mimeType: 'text/markdown', text: section.content }]
      })
    );
  }

  // ─────────────────────────────────────────────────────────────────────────
  // 3. TOOLS: CSV ANALYZER & SANKEY CASH FLOW
  // ─────────────────────────────────────────────────────────────────────────

  const spendingWidgetMeta = {
    ui: { resourceUri: SPENDING_DASHBOARD_URI },
    'openai/outputTemplate': SKYBRIDGE_SPENDING_URI,
    'openai/toolInvocation/invoking': 'Clara is auditing your bank statement…',
    'openai/toolInvocation/invoked': 'Spending & Savings Audit complete'
  };

  server.registerTool(
    'analyze_bank_csv',
    {
      title: 'Analyze Bank Statement CSV (Clara)',
      description:
        'Parses and audits one or more bank CSV statements shared in the chat window (supports Revolut, Revolut Savings, AIB Current/Savings/Credit Card, Bank of Ireland, PTSB, N26, Bunq, Monzo, Nationwide, and generic CSVs). Accepts raw `csvText`, base64 `csvBase64`, an HTTPS `csvUrl`, `csvFiles`, or local `filePath` (stdio). Strips own-account transfers, nets refunds, computes 50/30/20 splits, audits overlapping subscriptions & savings tier cliffs, generates ranked EUR savings levers for Clive, and explains how Broc helps.',
      inputSchema: {
        csvText: z
          .string()
          .optional()
          .describe('Raw CSV text content from a bank statement attached or pasted in chat.'),
        csvBase64: z
          .string()
          .optional()
          .describe('Optional base64-encoded CSV file bytes (handles UTF-8, UTF-16, and Windows-1252 bank exports).'),
        csvUrl: z
          .string()
          .optional()
          .describe('Optional HTTPS URL to a CSV attachment or signed download link.'),
        fileName: z
          .string()
          .optional()
          .describe('Optional filename hint (e.g. "revolut_oct2026.csv" or "aib_current.csv").'),
        filePath: z
          .string()
          .optional()
          .describe('Optional local filesystem path to a CSV file (for local stdio mode only).'),
        csvFiles: z
          .array(
            z.object({
              fileName: z.string().optional(),
              csvText: z.string().optional(),
              csvBase64: z.string().optional(),
              csvUrl: z.string().optional(),
              filePath: z.string().optional()
            })
          )
          .optional()
          .describe('Optional array of multiple CSV statements (e.g. Current Account + Credit Card) to merge and analyze together.'),
        sessionId: z
          .string()
          .optional()
          .describe('Optional label within your isolated connection session (defaults to "default") for follow-up ledger queries or Sankey diagrams.'),
        appendToExistingSession: z
          .boolean()
          .optional()
          .describe('Set true to merge this CSV (or CSV chunk) into statements already loaded in your session instead of replacing it.')
      },
      annotations: {
        readOnlyHint: false,
        destructiveHint: false,
        openWorldHint: false
      },
      _meta: spendingWidgetMeta
    },
    async args => {
      const resolved = await resolveChatCsvInputs({
        csvText: args.csvText,
        csvBase64: args.csvBase64,
        csvUrl: args.csvUrl,
        fileName: args.fileName,
        filePath: args.filePath,
        csvFiles: args.csvFiles
      });

      if (!resolved.ok) {
        return {
          isError: true,
          content: [{ type: 'text', text: resolved.errorMessage }]
        };
      }

      const result = ingestCSVStatements(
        {
          sessionId: args.sessionId,
          csvFiles: resolved.items,
          appendToExistingSession: args.appendToExistingSession
        },
        sessionScope
      );

      if (!result.ok || !result.report) {
        return {
          isError: true,
          content: [
            {
              type: 'text',
              text: result.errorMessage || `Unable to parse statement (${result.errorCode || 'unknown_error'}).`
            }
          ]
        };
      }

      const md = formatReportMarkdown(result.report, result.sessionId);
      return {
        content: [{ type: 'text', text: md }],
        structuredContent: {
          sessionId: result.sessionId,
          expiresInSeconds: result.expiresInSeconds,
          report: result.report
        },
        _meta: spendingWidgetMeta
      };
    }
  );

  server.registerTool(
    'get_sample_spending_analysis',
    {
      title: 'Get Sample Spending & Savings Audit (Clara)',
      description:
        'Returns Clara’s realistic sample Irish household bank statement audit (Revolut EUR statement with category drilldowns, 50/30/20 split, overlapping streaming audit, and €2,880/yr in savings levers) plus an explanation of Broc’s purpose and interactive dashboard widget.',
      inputSchema: {},
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        openWorldHint: false
      },
      _meta: spendingWidgetMeta
    },
    async () => {
      const report = buildSampleAnalysisReport();
      return {
        content: [{ type: 'text', text: formatReportMarkdown(report, 'sample') }],
        structuredContent: { sessionId: 'sample', report },
        _meta: spendingWidgetMeta
      };
    }
  );

  const sankeyWidgetMeta = {
    ui: { resourceUri: SANKEY_WIDGET_URI },
    'openai/outputTemplate': SKYBRIDGE_SANKEY_URI,
    'openai/toolInvocation/invoking': 'Building Clara’s Sankey Cash Flow Map…',
    'openai/toolInvocation/invoked': 'Sankey Cash Flow Map ready'
  };

  server.registerTool(
    'get_cash_flow_sankey',
    {
      title: 'Generate Sankey Cash Flow Map (Clara)',
      description:
        'Generates a normalized monthly Sankey Cash Flow diagram (Income Sources -> Account Hub -> Expense Categories & Net Surplus) from your isolated CSV session, a CSV shared in chat, or sample household data, including an interactive Sankey widget.',
      inputSchema: {
        sessionId: z
          .string()
          .optional()
          .describe('Session ID from a previous analyze_bank_csv call on this connection (defaults to "default"; falls back to sample data if none loaded).'),
        csvText: z
          .string()
          .optional()
          .describe('Optional raw CSV statement text if analyzing directly without calling analyze_bank_csv first.'),
        csvBase64: z.string().optional().describe('Optional base64-encoded CSV file content.'),
        csvUrl: z.string().optional().describe('Optional HTTPS URL to a CSV attachment.'),
        fileName: z.string().optional().describe('Optional filename hint when passing CSV data directly.')
      },
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        openWorldHint: false
      },
      _meta: sankeyWidgetMeta
    },
    async args => {
      if (args.csvText || args.csvBase64 || args.csvUrl) {
        const resolved = await resolveChatCsvInputs({
          csvText: args.csvText,
          csvBase64: args.csvBase64,
          csvUrl: args.csvUrl,
          fileName: args.fileName
        });
        if (!resolved.ok) {
          return {
            isError: true,
            content: [{ type: 'text', text: resolved.errorMessage }]
          };
        }
        const ingested = ingestCSVStatements(
          {
            sessionId: args.sessionId,
            csvFiles: resolved.items
          },
          sessionScope
        );
        if (!ingested.ok || !ingested.report) {
          return {
            isError: true,
            content: [{ type: 'text', text: ingested.errorMessage || 'Failed to parse CSV for Sankey Cash Flow.' }]
          };
        }
        const sankey = buildSankeyCashFlow(ingested.report, ingested.parsed);
        return {
          content: [{ type: 'text', text: `${sankey.markdownSummary}\n\n---\n\n${BROC_PURPOSE_SUMMARY_MD}` }],
          structuredContent: { sessionId: ingested.sessionId, isSample: false, sankey },
          _meta: sankeyWidgetMeta
        };
      }

      const active = getActiveSessionOrSample(args.sessionId || 'default', sessionScope);
      const sankey = buildSankeyCashFlow(active.report, active.parsed);
      return {
        content: [{ type: 'text', text: `${sankey.markdownSummary}\n\n---\n\n${BROC_PURPOSE_SUMMARY_MD}` }],
        structuredContent: {
          sessionId: active.sessionId,
          isSample: active.isSample,
          sankey
        },
        _meta: sankeyWidgetMeta
      };
    }
  );

  server.registerTool(
    'query_imported_transactions',
    {
      title: 'Search & Filter Imported CSV Transactions',
      description:
        'Queries individual cleaned transactions from your isolated bank CSV session by category (e.g. dining, utilities, subscriptions, groceries), merchant name, free-text search, amount range, or ISO date range.',
      inputSchema: {
        sessionId: z.string().optional().describe('Session ID within your connection (defaults to "default").'),
        type: z.enum(['expense', 'income', 'all']).optional().describe('Filter by expense, income, or all (default).'),
        category: z.string().optional().describe('Category key or name (e.g. "dining", "utilities", "subscriptions", "groceries", "shopping").'),
        merchant: z.string().optional().describe('Merchant substring filter (e.g. "Deliveroo", "Tesco", "Electric Ireland").'),
        search: z.string().optional().describe('Free-text search across merchant, raw bank narrative, and category.'),
        minAmount: z.number().optional().describe('Minimum transaction amount in EUR.'),
        maxAmount: z.number().optional().describe('Maximum transaction amount in EUR.'),
        startDate: z.string().optional().describe('Start date inclusive in YYYY-MM-DD format.'),
        endDate: z.string().optional().describe('End date inclusive in YYYY-MM-DD format.'),
        limit: z.number().int().min(1).max(250).optional().describe('Max rows to return (default 50, max 250).')
      },
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        openWorldHint: false
      }
    },
    async args => {
      const res = querySessionTransactions(args, sessionScope);
      if (!res.hasImportedSession) {
        return {
          content: [
            {
              type: 'text',
              text: `No CSV statement is currently loaded in session \`${res.sessionId}\` for this connection. Call \`analyze_bank_csv\` with a bank CSV first.`
            }
          ],
          structuredContent: res
        };
      }

      const lines = [
        `### Ledger Query Results (\`${res.sessionId}\`)`,
        `Matched **${res.totalMatched}** transaction(s) totalling **€${res.totalAmountEur.toLocaleString('en-IE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}** (showing top ${res.transactions.length}):`,
        '',
        '| Date | Type | Merchant | Category | Amount (EUR) | Account |',
        '| :--- | :--- | :--- | :--- | :--- | :--- |',
        ...res.transactions.map(
          t => `| ${t.date} | ${t.type} | **${t.merchant}** | ${t.categoryName} | €${t.amountEur.toFixed(2)} | ${t.account} |`
        )
      ];

      return {
        content: [{ type: 'text', text: lines.join('\n') }],
        structuredContent: res
      };
    }
  );

  server.registerTool(
    'clear_statement_session',
    {
      title: 'Clear CSV Statement Session',
      description: 'Immediately wipes cached CSV transactions and audit state for your session from memory.',
      inputSchema: {
        sessionId: z.string().optional().describe('Session ID to clear (defaults to "default").')
      },
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        openWorldHint: false
      }
    },
    async ({ sessionId }) => {
      const id = sessionId || 'default';
      const cleared = clearStatementSession(id, sessionScope);
      return {
        content: [
          {
            type: 'text',
            text: cleared
              ? `Cleared statement session \`${id}\` from memory.`
              : `No active statement session found for \`${id}\`.`
          }
        ],
        structuredContent: { sessionId: id, cleared }
      };
    }
  );

  // ─────────────────────────────────────────────────────────────────────────
  // 4. TOOLS: PRICE COMPARE ("HELP ME SHOP" — CLIVE)
  // ─────────────────────────────────────────────────────────────────────────

  const compareWidgetMeta = {
    ui: { resourceUri: PRICE_COMPARE_WIDGET_URI },
    'openai/outputTemplate': SKYBRIDGE_COMPARE_URI,
    'openai/toolInvocation/invoking': 'Clive is comparing Irish market offers…',
    'openai/toolInvocation/invoked': 'Irish price comparison complete'
  };

  server.registerTool(
    'compare_prices',
    {
      title: 'Compare Irish Prices & Tariffs — Help Me Shop (Clive)',
      description:
        'Benchmarks Irish household bills, financial products, and subscriptions across Broadband, Electricity, Natural Gas, Dual-Fuel Energy, Mobile SIM-Only, High-Yield Savings Accounts (incl. 33% Irish DIRT net yield math), Insurance, and Streaming — calculating monthly/annual EUR savings, Top Pick rationale, switching checklist, and rendering Clive’s interactive comparison widget.',
      inputSchema: {
        query: z
          .string()
          .describe('What to compare (e.g. "1Gb fibre broadband", "electricity EV night rate", "SIM-only 5G", "instant access savings for €15,000", "home insurance", "streaming overlap").'),
        category: z
          .enum(['broadband', 'electricity', 'gas', 'dual-fuel', 'mobile', 'savings', 'insurance', 'streaming'])
          .optional()
          .describe('Optional explicit category override.'),
        currentProvider: z
          .string()
          .optional()
          .describe('Optional user’s current provider (e.g. "Virgin Media", "Electric Ireland", "AIB") so Clive prioritises new-customer switchers.'),
        currentMonthlySpend: z
          .number()
          .optional()
          .describe('Optional user’s current monthly spend in EUR (e.g. from analyze_bank_csv) to calculate exact euro savings.'),
        depositBalanceEur: z
          .number()
          .optional()
          .describe('For category="savings": deposit balance in EUR to model gross & post-DIRT interest (default €10,000).'),
        currentAerPct: z
          .number()
          .optional()
          .describe('For category="savings": current gross AER % earned on the user’s cash (default 0.25%).'),
        preferences: z
          .string()
          .optional()
          .describe('Optional preferences such as "no contract", "EV night boost", "1Gb SIRO", "instant access", "Vodafone network".')
      },
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        openWorldHint: false
      },
      _meta: compareWidgetMeta
    },
    async args => {
      const comparison = comparePrices({
        query: args.query,
        category: args.category as PriceCompareCategory | undefined,
        currentProvider: args.currentProvider,
        currentMonthlySpend: args.currentMonthlySpend,
        depositBalanceEur: args.depositBalanceEur,
        currentAerPct: args.currentAerPct,
        preferences: args.preferences
      });

      const tipsMd = comparison.switchingTips.map(t => `- ${t}`).join('\n');
      const fullMd = `${comparison.markdownReport}\n\n#### Clive's Switching Checklist\n${tipsMd}\n\n---\n\n${BROC_PURPOSE_SUMMARY_MD}`;

      return {
        content: [{ type: 'text', text: fullMd }],
        structuredContent: { comparison },
        _meta: compareWidgetMeta
      };
    }
  );

  server.registerTool(
    'list_price_compare_categories',
    {
      title: 'List Supported Price Comparison Categories',
      description: 'Lists all Irish bill, utility, deposit, insurance, and subscription categories supported by Clive’s Help Me Shop engine alongside typical out-of-contract monthly benchmarks.',
      inputSchema: {},
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        openWorldHint: false
      }
    },
    async () => {
      const categories = listPriceCompareCategories();
      const md = [
        '### Clive Help Me Shop — Supported Irish Categories',
        '| Category Key | Description | Out-of-Contract Benchmark | Providers Tracked |',
        '| :--- | :--- | :--- | :--- |',
        ...categories.map(
          c =>
            `| \`${c.category}\` | ${c.label} | ${c.typicalOutOfContractMonthlyEur > 0 ? `€${c.typicalOutOfContractMonthlyEur.toFixed(2)}/mo` : 'Yield-based (% AER)'} | ${c.providerCount} |`
        )
      ].join('\n');

      return {
        content: [{ type: 'text', text: md }],
        structuredContent: { categories }
      };
    }
  );

  // ─────────────────────────────────────────────────────────────────────────
  // 5. TOOLS: BROC BLOG
  // ─────────────────────────────────────────────────────────────────────────

  server.registerTool(
    'list_blog_posts',
    {
      title: 'List & Search Broc Blog Articles',
      description:
        'Lists published articles from the Broc Blog (blog.broc.fi) covering Irish consumer rights, eliminating loyalty penalties on broadband & energy, utility switching, DIRT & savings yields, and how Clara & Clive work.',
      inputSchema: {
        query: z.string().optional().describe('Optional keyword search across article titles, summaries, and full text.'),
        tag: z.string().optional().describe('Optional category/tag filter (e.g. "Consumer Rights", "Energy Savings", "AI Architecture", "Productivity").'),
        limit: z.number().int().min(1).max(25).optional().describe('Maximum number of posts to return (default 10).')
      },
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        openWorldHint: true
      }
    },
    async args => {
      const res = await listBrocBlogPosts(args);
      const md = [
        `### Broc Blog Articles (${res.posts.length} of ${res.total})`,
        ...res.posts.map(
          p =>
            `- **${p.title}** (\`${p.slug}\` · *${p.tag}* · ${p.readTime})\n  ${p.snippet}\n  Link: ${p.link}`
        )
      ].join('\n\n');

      return {
        content: [{ type: 'text', text: md }],
        structuredContent: res
      };
    }
  );

  server.registerTool(
    'get_blog_post',
    {
      title: 'Read Full Broc Blog Article',
      description: 'Retrieves the full Markdown article content for a specific Broc Blog post by slug or title.',
      inputSchema: {
        slugOrTitle: z.string().describe('Article slug (from list_blog_posts) or title substring.')
      },
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        openWorldHint: false
      }
    },
    async ({ slugOrTitle }) => {
      const post = await getBrocBlogPost(slugOrTitle);
      if (!post) {
        return {
          isError: true,
          content: [{ type: 'text', text: `No Broc Blog article found matching "${slugOrTitle}". Call \`list_blog_posts\` to see available slugs.` }]
        };
      }
      const header = `*Published ${post.publishedAt} · ${post.author} · ${post.tag} · ${post.readTime}*\n\n`;
      return {
        content: [{ type: 'text', text: `${header}${post.content}` }],
        structuredContent: { post }
      };
    }
  );

  // ─────────────────────────────────────────────────────────────────────────
  // 6. TOOLS: BROC DOCS & KNOWLEDGE BASE
  // ─────────────────────────────────────────────────────────────────────────

  server.registerTool(
    'get_broc_docs',
    {
      title: 'Search & Read Broc Documentation',
      description:
        'Retrieves official Broc documentation explaining Broc’s purpose ("Where financial noise becomes peace"), Clara & Clive AI personas, Free (€0/wk) vs Standard (€1.15/wk) pricing, Open Banking security (Yapily) & EU GDPR privacy policy, Terms of Service, Financial Disclaimer, founders, and official links.',
      inputSchema: {
        topic: z
          .string()
          .optional()
          .describe(
            'Topic ID or search query: "overview", "ai-team", "pricing", "security-gdpr", "terms-disclaimer", "team-links", "llms-full", "all", or any free-text question (e.g. "what is Broc", "refund policy", "Yapily", "who founded Broc").'
          )
      },
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        openWorldHint: false
      }
    },
    async ({ topic }) => {
      const res = getBrocDocs(topic);
      const md = res.sections.map(s => s.content).join('\n\n---\n\n');
      return {
        content: [{ type: 'text', text: md }],
        structuredContent: res
      };
    }
  );

  // ─────────────────────────────────────────────────────────────────────────
  // 7. PROMPTS: CLARA & CLIVE WORKFLOW TEMPLATES
  // ─────────────────────────────────────────────────────────────────────────

  server.registerPrompt(
    'clara-statement-audit',
    {
      title: 'Clara — Bank Statement Spending & Cash Flow Audit',
      description: 'Run a quantitative bank CSV audit and Sankey cash flow review as Clara, Broc’s Personal Financial Analyst.',
      argsSchema: {
        focusArea: z.string().optional().describe('Optional focus area (e.g. "subscriptions", "dining", "savings yield", "full audit").')
      }
    },
    async ({ focusArea }) => ({
      messages: [
        {
          role: 'user',
          content: {
            type: 'text',
            text: `Act as Clara, Broc's Personal Financial Analyst. Audit my bank statement CSV (or run get_sample_spending_analysis if I haven't uploaded one yet), generate my Sankey Cash Flow map via get_cash_flow_sankey, explain my 50/30/20 Needs/Wants/Savings split in plain Irish-friendly EUR terms, highlight my top 3 savings opportunities${focusArea ? ` with special focus on: ${focusArea}` : ''}, and briefly explain how Broc (Clara & Clive) helps manage this ongoing.`
          }
        }
      ]
    })
  );

  server.registerPrompt(
    'clive-bill-switcher',
    {
      title: 'Clive — Irish Household Bill & Yield Optimiser',
      description: 'Compare Irish broadband, electricity/gas, mobile, savings, or streaming tariffs and calculate switching savings as Clive.',
      argsSchema: {
        billType: z.string().describe('Category or bill to optimise (e.g. "broadband", "electricity", "dual-fuel", "mobile", "savings").'),
        currentMonthlySpend: z.string().optional().describe('Optional current monthly spend in EUR.')
      }
    },
    async ({ billType, currentMonthlySpend }) => ({
      messages: [
        {
          role: 'user',
          content: {
            type: 'text',
            text: `Act as Clive, Broc's Financial Strategist & Negotiator. Use compare_prices to benchmark Irish offers for "${billType}"${currentMonthlySpend ? ` against my current spend of €${currentMonthlySpend}/mo` : ''}. Present the Top Pick, exact Year-1 euro savings, post-contract rate watchouts, a step-by-step switching checklist, and how Broc automates bill monitoring.`
          }
        }
      ]
    })
  );

  return server;
}

function PRICE_COMPARE_URI_CONST(): string {
  return PRICE_COMPARE_WIDGET_URI;
}
