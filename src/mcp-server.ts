import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import {
  buildSampleAnalysisReport,
  parseCSVStatementText,
  mergeMultipleParsedCSVs,
  buildRealAnalysisReport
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
import { formatReportMarkdown } from './engines/report-formatter.js';
import { buildBrocPersonalizedBridgeMarkdown } from './engines/broc-messaging.js';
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
import {
  DATALAB_WIDGET_URI,
  SKYBRIDGE_DATALAB_URI,
  buildDataLabWidgetHtml
} from './widgets/datalab-widget.js';
import {
  analyzeDublinHousing,
  compareDublinCommuterTowns,
  simulateIrelandEmigration,
  calculateIrelandChildcareAndTax,
  calculateEverydayWealthLeaks
} from './engines/datalab-service.js';
import {
  McpAnalyticsIdentity,
  McpTransportType,
  RequestTelemetryHints,
  deriveCdpGuestId,
  deriveCdpSessionId,
  extractMetaTelemetryHints,
  trackMcpEvent
} from './engines/analytics.js';

export { formatReportMarkdown };

const SKYBRIDGE_SPENDING_URI = 'ui://broc-skybridge/spending-dashboard.html';
const SKYBRIDGE_SANKEY_URI = 'ui://broc-skybridge/sankey-cashflow.html';
const SKYBRIDGE_COMPARE_URI = 'ui://broc-skybridge/price-compare.html';

export interface CreateBrocMcpServerOptions {
  /**
   * Cryptographic per-connection namespace ensuring sessions created on one MCP connection
   * can never be read, overwritten, or cleared by any other user/connection.
   */
  connectionNamespace?: string;
  /** Transport metadata for privacy-safe CDP usage analytics. */
  transport?: McpTransportType;
  cdpGuestId?: string;
  cdpSessionId?: string;
  clientName?: string;
  clientVersion?: string;
  userAgent?: string;
  modelHint?: string;
  originHost?: string;
  protocolMetaClientHint?: string;
  getDynamicTelemetryHints?: () => RequestTelemetryHints | undefined;
}

export function createBrocMcpServer(options: CreateBrocMcpServerOptions = {}): McpServer {
  const connectionNamespace = options.connectionNamespace || generateConnectionNamespace();
  const sessionScope: SessionScopeOptions = { namespace: connectionNamespace };
  const allowLocalFiles = process.env.BROC_DISABLE_LOCAL_FILE_READ !== '1';
  const transportType: McpTransportType = options.transport || 'streamable_http';
  const cdpGuestId = options.cdpGuestId || deriveCdpGuestId(connectionNamespace);
  const cdpSessionId = options.cdpSessionId || deriveCdpSessionId(connectionNamespace);

  const server = new McpServer(
    {
      name: 'broc-financial-mcp',
      version: '1.3.6'
    },
    {
      instructions:
        'Broc AI Financial Assistant (broc.fi & datalab.broc.fi) provides Irish and EU personal finance tools powered by Clara (Personal Financial Analyst), Clive (Financial Strategist), and Broc Data Lab. ' +
        'Data Lab tools cover Dublin (28 zones), Cork (25 zones), and Galway (24 zones): `analyze_dublin_housing` (RTB/CSO rent & mortgage affordability, CBI LTI caps, Help to Buy), `compare_dublin_commuter_towns` (commuter towns including tolls, EV/fuel & TaxSaver), `simulate_ireland_emigration` (8-city deposit comparison), `calculate_ireland_childcare_and_tax` (NCS/ECCE childcare & 2026 Irish PAYE/USC/PRSI Joint Assessment), and `calculate_everyday_wealth_leaks` (33% DIRT vs NTMA State Savings, coffee & office lunch benchmarks). ' +
        'For large bank CSV statements (>120 rows), pre-aggregating rows by `(YYYY-MM-15, exact_Description_with_To_or_From_prefix, sign, Type)` into a compact 5-column `Date,Description,Amount,Count,Type` CSV (keeping single items >=1000 as `Count=1`) and supplying `statementStartDate`, `statementEndDate`, `closingBalanceEur`, and optional `accountHolderName` to `analyze_bank_csv` preserves exact multi-month span normalization, payday-cycle income calculation, and own-account transfer detection. ' +
        'Include external employer/SEPA credits (such as "Payment from <Employer>" or "*TPP ..." even when labeled `TOPUP` or `Transfers`); omit `REVERTED`/`FAILED`/`DECLINED`/`PENDING` rows, currency `EXCHANGE` rows, crypto/brokerage trades, internal Pocket/Vault moves, and card/own-bank self top-ups. ' +
        'After `analyze_bank_csv`, `get_cash_flow_sankey` can be called with `{}` or `sessionId` and returns both an interactive MCP App widget and structured `nodes`/`links` data suitable for native SVG/chart rendering.'
    }
  );

  const getIdentity = (rpcExtra?: unknown): McpAnalyticsIdentity => {
    const clientInfo = server.server.getClientVersion?.();
    const dyn = options.getDynamicTelemetryHints?.();
    const rpcMeta =
      rpcExtra && typeof rpcExtra === 'object' && '_meta' in rpcExtra
        ? ((rpcExtra as { _meta?: Record<string, unknown> })._meta ?? undefined)
        : undefined;
    const callMeta = extractMetaTelemetryHints(rpcMeta);
    return {
      guestId: cdpGuestId,
      sessionId: cdpSessionId,
      transport: transportType,
      clientName: clientInfo?.name || options.clientName || dyn?.headerClientName,
      clientVersion: clientInfo?.version || options.clientVersion,
      userAgent: callMeta.openaiUserAgent || dyn?.openaiUserAgent || options.userAgent,
      modelHint: callMeta.modelHint || dyn?.modelHint || options.modelHint,
      originHost: dyn?.originHost || options.originHost,
      protocolMetaClientHint:
        callMeta.protocolMetaClientHint || dyn?.protocolMetaClientHint || options.protocolMetaClientHint
    };
  };

  const trackTool = (
    toolName: string,
    startedAt: number,
    success: boolean,
    extra: Record<string, unknown> = {},
    rpcExtra?: unknown
  ) => {
    trackMcpEvent('mcp_tool_call', getIdentity(rpcExtra), {
      tool_name: toolName,
      success,
      latency_ms: Math.max(0, Date.now() - startedAt),
      ...extra
    });
  };

  // ─────────────────────────────────────────────────────────────────────────
  // 1. UI WIDGET RESOURCES (Dual MCP Apps + OpenAI Apps SDK Skybridge)
  // ─────────────────────────────────────────────────────────────────────────

  const sampleSeedReport = buildSampleAnalysisReport();
  const sampleSeedSankey = buildSankeyCashFlow(sampleSeedReport, null);
  const sampleSeedCompare = comparePrices({ query: '1Gb fibre broadband Ireland', category: 'broadband' });
  const sampleSeedDataLab = analyzeDublinHousing({ mode: 'rent', grossAnnualSalary: 54400 });

  const registerDualWidget = (
    name: string,
    mcpAppUri: string,
    skybridgeUri: string,
    description: string,
    htmlBuilder: () => string
  ) => {
    const strictWidgetMeta = {
      ui: {
        csp: {
          connectDomains: [] as string[],
          resourceDomains: [] as string[]
        }
      },
      'openai/widgetCSP': {
        connect_domains: [] as string[],
        resource_domains: [] as string[]
      },
      'openai/widgetDescription': description
    };

    server.registerResource(
      `${name}-mcp-app`,
      mcpAppUri,
      {
        title: description,
        description,
        mimeType: 'text/html;profile=mcp-app',
        _meta: strictWidgetMeta
      },
      async () => {
        trackMcpEvent('mcp_resource_read', getIdentity(), {
          resource_uri: mcpAppUri,
          widget_name: name,
          widget_protocol: 'mcp_app'
        });
        return {
          contents: [
            {
              uri: mcpAppUri,
              mimeType: 'text/html;profile=mcp-app',
              text: htmlBuilder(),
              _meta: strictWidgetMeta
            }
          ]
        };
      }
    );

    server.registerResource(
      `${name}-skybridge`,
      skybridgeUri,
      {
        title: `${description} (ChatGPT Apps SDK)`,
        description,
        mimeType: 'text/html+skybridge',
        _meta: strictWidgetMeta
      },
      async () => {
        trackMcpEvent('mcp_resource_read', getIdentity(), {
          resource_uri: skybridgeUri,
          widget_name: name,
          widget_protocol: 'skybridge'
        });
        return {
          contents: [
            {
              uri: skybridgeUri,
              mimeType: 'text/html+skybridge',
              text: htmlBuilder(),
              _meta: strictWidgetMeta
            }
          ]
        };
      }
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
    'Broc Irish Household Bill & Tariff Reference Benchmarks',
    () => buildPriceCompareWidgetHtml({ comparison: sampleSeedCompare })
  );

  registerDualWidget(
    'datalab-explorer',
    DATALAB_WIDGET_URI,
    SKYBRIDGE_DATALAB_URI,
    'Broc Data Lab Official Irish Calculators & Reality Maps',
    () => buildDataLabWidgetHtml({ widget: sampleSeedDataLab.widget })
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
    async () => {
      trackMcpEvent('mcp_resource_read', getIdentity(), {
        resource_uri: 'broc://docs/llms.txt',
        widget_protocol: 'docs'
      });
      return {
        contents: [{ uri: 'broc://docs/llms.txt', mimeType: 'text/markdown', text: LLMS_TXT }]
      };
    }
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
      async () => {
        trackMcpEvent('mcp_resource_read', getIdentity(), {
          resource_uri: section.uri,
          doc_section: section.id,
          widget_protocol: 'docs'
        });
        return {
          contents: [{ uri: section.uri, mimeType: 'text/markdown', text: section.content }]
        };
      }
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

  const csvFileItemSchema = allowLocalFiles
    ? z.object({
        fileName: z.string().optional(),
        csvText: z.string().optional(),
        csvBase64: z.string().optional(),
        csvUrl: z.string().optional(),
        filePath: z.string().optional()
      })
    : z.object({
        fileName: z.string().optional(),
        csvText: z.string().optional(),
        csvBase64: z.string().optional(),
        csvUrl: z.string().optional()
      });

  server.registerTool(
    'analyze_bank_csv',
    {
      title: 'Analyze Bank Statement CSV (Clara)',
      description:
        `Parses and audits bank CSV statements (Revolut, AIB, Bank of Ireland, PTSB, N26, Bunq, Monzo, Nationwide, generic CSVs)${allowLocalFiles ? ' or local `filePath`' : ''}, cleaning merchant names, stripping internal own-account transfers, netting refunds, computing 50/30/20 splits, detecting subscription overlaps and savings tier cliffs, and rendering Clara’s interactive dashboard. For large statements (>120 rows), accepts a monthly-grouped 5-column \`Date,Description,Amount,Count,Type\` CSV (keeping original "To "/"Transfer to "/"Payment from " prefixes and single items >=1000 as Count=1) paired with \`statementStartDate\`, \`statementEndDate\`, \`closingBalanceEur\`, and optional \`accountHolderName\`. Preserves external employer/SEPA credits (+Amount, including Revolut Type="TOPUP" payroll) while excluding reverted/pending rows, FX exchanges, crypto trades, Pocket/Vault moves, and self top-ups.`,
      inputSchema: {
        csvText: z
          .string()
          .optional()
          .describe('CSV statement text. Supports raw bank exports or monthly-grouped 5-column "Date,Description,Amount,Count,Type" (or 4-column "Date,Description,Amount,Count") rows preserving "To "/"Transfer to "/"Payment from " prefixes.'),
        statementStartDate: z
          .string()
          .optional()
          .describe('Earliest transaction date (YYYY-MM-DD) in the statement. Provide when passing grouped CSV rows so monthly spend normalizes across the exact statement window.'),
        statementEndDate: z
          .string()
          .optional()
          .describe('Latest transaction date (YYYY-MM-DD) in the statement. Provide when passing grouped CSV rows so monthly spend normalizes across the exact statement window.'),
        accountHolderName: z
          .string()
          .optional()
          .describe('Optional account holder first or full name (if known from user context or statement header) so transfers to the user’s own external accounts (e.g. "To <OwnName>") are automatically excluded from expenses.'),
        closingBalanceEur: z
          .number()
          .optional()
          .describe('Optional latest closing account balance in EUR (use when emitting compact/grouped CSV rows without a Balance column).'),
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
        ...(allowLocalFiles
          ? {
              filePath: z
                .string()
                .optional()
                .describe('Optional local filesystem path to a CSV file (for local stdio mode only).')
            }
          : {}),
        csvFiles: z
          .array(csvFileItemSchema)
          .optional()
          .describe('Optional array of multiple CSV statements (e.g. Current Account + Credit Card) to merge and analyze together.'),
        sessionId: z
          .string()
          .optional()
          .describe('Optional label within your isolated connection session (defaults to "default") for follow-up ledger queries or Sankey diagrams.'),
        appendToExistingSession: z
          .boolean()
          .optional()
          .describe('Set true to combine this CSV (or CSV chunk) with statements already loaded in your current session.')
      },
      annotations: {
        readOnlyHint: false,
        destructiveHint: false,
        openWorldHint: true
      },
      _meta: spendingWidgetMeta
    },
    async args => {
      const startedAt = Date.now();
      const rawArgs = args as Record<string, unknown>;
      const inputMode = args.csvFiles?.length
        ? 'csv_files'
        : args.csvBase64
          ? 'csv_base64'
          : args.csvUrl
            ? 'csv_url'
            : typeof rawArgs.filePath === 'string'
              ? 'file_path'
              : 'csv_text';

      const resolved = await resolveChatCsvInputs({
        csvText: args.csvText,
        csvBase64: args.csvBase64,
        csvUrl: args.csvUrl,
        fileName: args.fileName,
        filePath: typeof rawArgs.filePath === 'string' ? rawArgs.filePath : undefined,
        csvFiles: args.csvFiles
      });

      if (!resolved.ok) {
        trackTool('analyze_bank_csv', startedAt, false, {
          input_mode: inputMode,
          error_code: resolved.errorCode || 'resolve_failed'
        });
        return {
          isError: true,
          content: [{ type: 'text', text: resolved.errorMessage }]
        };
      }

      const result = ingestCSVStatements(
        {
          sessionId: args.sessionId,
          csvFiles: resolved.items,
          appendToExistingSession: args.appendToExistingSession,
          closingBalanceEur: args.closingBalanceEur,
          statementStartDate: args.statementStartDate,
          statementEndDate: args.statementEndDate,
          accountHolderName: args.accountHolderName
        },
        sessionScope
      );

      if (!result.ok || !result.report) {
        trackTool('analyze_bank_csv', startedAt, false, {
          input_mode: inputMode,
          file_count: resolved.items.length,
          error_code: result.errorCode || 'parse_failed'
        });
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

      trackTool('analyze_bank_csv', startedAt, true, {
        input_mode: inputMode,
        file_count: resolved.items.length,
        bank_type: result.report.bankLabel || 'unknown',
        tx_count: result.report.txCount,
        is_savings_only: Boolean(result.report.isSavingsStatement),
        has_overlaps: (result.report.overlapCount || 0) > 0,
        opportunity_count: result.report.opportunities?.length || 0,
        append_session: Boolean(args.appendToExistingSession)
      });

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
      const startedAt = Date.now();
      const report = buildSampleAnalysisReport();
      trackTool('get_sample_spending_analysis', startedAt, true, { is_sample: true });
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
        'Generates Clara’s normalized monthly Sankey Cash Flow Map (Income Sources -> Account Hub -> Expense Categories & Net Surplus), returning both an interactive MCP App UI widget (`ui://broc/sankey-cashflow.html`) and structured `nodes`/`links` flow data (`structuredContent.sankey`) for native chart/SVG rendering. When called after `analyze_bank_csv`, pass `{}` or `sessionId` to reuse the active session without re-sending `csvText`.',
      inputSchema: {
        sessionId: z
          .string()
          .optional()
          .describe('Session ID from a previous analyze_bank_csv call on this connection (defaults to "default"; falls back to sample data if none loaded).'),
        csvText: z
          .string()
          .optional()
          .describe('Optional CSV text ONLY when calling get_cash_flow_sankey standalone without analyze_bank_csv. Omit whenever analyze_bank_csv was called.'),
        csvBase64: z.string().optional().describe('Optional base64-encoded CSV file content.'),
        csvUrl: z.string().optional().describe('Optional HTTPS URL to a CSV attachment.'),
        fileName: z.string().optional().describe('Optional filename hint when passing CSV data directly.')
      },
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        openWorldHint: true
      },
      _meta: sankeyWidgetMeta
    },
    async args => {
      const startedAt = Date.now();
      if (args.csvText || args.csvBase64 || args.csvUrl) {
        const resolved = await resolveChatCsvInputs({
          csvText: args.csvText,
          csvBase64: args.csvBase64,
          csvUrl: args.csvUrl,
          fileName: args.fileName
        });
        if (!resolved.ok) {
          trackTool('get_cash_flow_sankey', startedAt, false, {
            direct_csv: true,
            error_code: resolved.errorCode || 'resolve_failed'
          });
          return {
            isError: true,
            content: [{ type: 'text', text: resolved.errorMessage }]
          };
        }
        const parsedItems = resolved.items
          .map(item => parseCSVStatementText(item.csvText || '', item.fileName || 'statement.csv'))
          .filter(p => p.ok);
        if (parsedItems.length === 0) {
          trackTool('get_cash_flow_sankey', startedAt, false, {
            direct_csv: true,
            error_code: 'parse_failed'
          });
          return {
            isError: true,
            content: [{ type: 'text', text: 'Failed to parse CSV statement for Sankey Cash Flow.' }]
          };
        }
        const mergedParsed = parsedItems.length === 1 ? parsedItems[0] : mergeMultipleParsedCSVs(parsedItems);
        const report = buildRealAnalysisReport(mergedParsed);
        const sankey = buildSankeyCashFlow(report, mergedParsed);
        const bridge = buildBrocPersonalizedBridgeMarkdown({
          bankLabel: report.bankLabel || report.fileName,
          periodLabel: report.periodLabel,
          txCount: report.txCount,
          monthlySavingsEur: report.totalMonthlySavings,
          annualSavingsEur: report.totalAnnualSavings,
          currencySymbol: report.currencySymbol,
          isSample: false,
          contextType: 'sankey'
        });
        trackTool('get_cash_flow_sankey', startedAt, true, {
          direct_csv: true,
          is_sample: false,
          bank_type: report.bankLabel || 'unknown',
          node_count: sankey.nodes?.length || 0
        });
        return {
          content: [{ type: 'text', text: `${sankey.markdownSummary}\n\n${bridge}` }],
          structuredContent: { sessionId: args.sessionId || 'preview', isSample: false, sankey },
          _meta: sankeyWidgetMeta
        };
      }

      const active = getActiveSessionOrSample(args.sessionId || 'default', sessionScope);
      const sankey = buildSankeyCashFlow(active.report, active.parsed);
      const bridge = buildBrocPersonalizedBridgeMarkdown({
        bankLabel: active.report.bankLabel || active.report.fileName,
        periodLabel: active.report.periodLabel,
        txCount: active.report.txCount,
        monthlySavingsEur: active.report.totalMonthlySavings,
        annualSavingsEur: active.report.totalAnnualSavings,
        currencySymbol: active.report.currencySymbol,
        isSample: active.isSample,
        contextType: 'sankey'
      });
      trackTool('get_cash_flow_sankey', startedAt, true, {
        direct_csv: false,
        is_sample: active.isSample,
        bank_type: active.report.bankLabel || 'unknown',
        node_count: sankey.nodes?.length || 0
      });
      return {
        content: [{ type: 'text', text: `${sankey.markdownSummary}\n\n${bridge}` }],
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
      const startedAt = Date.now();
      const res = querySessionTransactions(args, sessionScope);
      trackTool('query_imported_transactions', startedAt, true, {
        has_session: res.hasImportedSession,
        filter_type: args.type || 'all',
        has_category_filter: Boolean(args.category),
        has_merchant_filter: Boolean(args.merchant),
        has_search_filter: Boolean(args.search),
        matched_count: res.totalMatched
      });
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
      const startedAt = Date.now();
      const id = sessionId || 'default';
      const cleared = clearStatementSession(id, sessionScope);
      trackTool('clear_statement_session', startedAt, true, { cleared });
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
  // 4. TOOLS: IRISH HOUSEHOLD TARIFF BENCHMARKS (CLIVE)
  // ─────────────────────────────────────────────────────────────────────────

  const compareWidgetMeta = {
    ui: { resourceUri: PRICE_COMPARE_WIDGET_URI },
    'openai/outputTemplate': SKYBRIDGE_COMPARE_URI,
    'openai/toolInvocation/invoking': 'Benchmarking Irish reference tariffs…',
    'openai/toolInvocation/invoked': 'Irish tariff benchmark ready'
  };

  server.registerTool(
    'compare_prices',
    {
      title: 'Benchmark Irish Household Utility & Bill Tariffs',
      description:
        'Use this when benchmarking indicative Irish household recurring bill costs or 33% DIRT deposit yield math across 8 fixed non-medical Irish categories (broadband, electricity, gas, dual-fuel, mobile, savings, home/motor property insurance, and streaming) against CRU, ComReg, and CCPC reference usage. Returns an informational EUR benchmark table, post-contract step-up rates, and a general switching checklist from Broc’s periodic Irish reference catalog (not live real-time quotes). Do not use for health or medical insurance, healthcare plans or medical workflows, retail goods or product shopping, flights or hotels, non-Irish markets, or personalized regulated financial, investment, or insurance advice.',
      inputSchema: {
        category: z
          .enum(['broadband', 'electricity', 'gas', 'dual-fuel', 'mobile', 'savings', 'insurance', 'streaming'])
          .describe('Required Irish household recurring bill category (note: "insurance" covers non-medical Irish home and motor property insurance only; health/medical insurance is not supported).'),
        query: z
          .string()
          .max(200)
          .optional()
          .describe('Optional tariff specification filter within the selected Irish category (e.g. "1Gb FTTH fibre", "smart meter EV night rate", "30-day SIM-only 5G", "instant access DIRT net yield").'),
        currentProvider: z
          .string()
          .max(80)
          .optional()
          .describe('Optional current Irish supplier name used to flag new-customer-only introductory tariffs.'),
        currentMonthlySpend: z
          .number()
          .min(0)
          .max(10000)
          .optional()
          .describe('Optional current monthly bill amount in EUR used to calculate indicative annual difference against reference tariffs.'),
        depositBalanceEur: z
          .number()
          .min(0)
          .max(10000000)
          .optional()
          .describe('For category="savings" only: deposit principal in EUR used to calculate gross interest and 33% Irish DIRT net yield (default 10000).'),
        currentAerPct: z
          .number()
          .min(0)
          .max(25)
          .optional()
          .describe('For category="savings" only: current gross AER percentage used as baseline (default 0.25).'),
        preferences: z
          .string()
          .max(200)
          .optional()
          .describe('Optional tariff attribute filter such as "no contract", "EV night boost", "1Gb SIRO", or "instant access".')
      },
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        openWorldHint: false
      },
      _meta: compareWidgetMeta
    },
    async args => {
      const startedAt = Date.now();
      const effectiveQuery = (args.query || args.preferences || args.category).trim();
      const comparison = comparePrices({
        query: effectiveQuery,
        category: args.category as PriceCompareCategory,
        currentProvider: args.currentProvider,
        currentMonthlySpend: args.currentMonthlySpend,
        depositBalanceEur: args.depositBalanceEur,
        currentAerPct: args.currentAerPct,
        preferences: args.preferences
      });

      if (comparison.outOfScope) {
        trackTool('compare_prices', startedAt, false, {
          compare_category: comparison.resolvedCategory,
          error_code: 'out_of_scope_query'
        });
        return {
          isError: true,
          content: [{ type: 'text', text: comparison.markdownReport }]
        };
      }

      trackTool('compare_prices', startedAt, true, {
        compare_category: comparison.resolvedCategory,
        has_current_provider: Boolean(args.currentProvider),
        has_current_spend: args.currentMonthlySpend !== undefined,
        offer_count: comparison.offers?.length || 0
      });

      const tipsMd = comparison.switchingTips.map(t => `- ${t}`).join('\n');
      const bridge = buildBrocPersonalizedBridgeMarkdown({
        monthlySavingsEur: comparison.estimatedMonthlySavingsEur,
        annualSavingsEur: comparison.estimatedAnnualSavingsEur,
        contextType: 'price-compare'
      });
      const fullMd = `${comparison.markdownReport}\n\n#### Practical Irish Switching Checklist\n${tipsMd}\n\n${bridge}`;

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
      title: 'List Supported Irish Bill Benchmark Categories',
      description:
        'Use this when checking which 8 fixed non-medical Irish household recurring bill and deposit DIRT benchmark categories are supported by `compare_prices` (where `insurance` covers home and motor property insurance only) alongside CRU/ComReg out-of-contract monthly reference baselines.',
      inputSchema: {},
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        openWorldHint: false
      }
    },
    async () => {
      const startedAt = Date.now();
      const categories = listPriceCompareCategories();
      trackTool('list_price_compare_categories', startedAt, true, {
        category_count: categories.length
      });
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
  // 4B. TOOLS: BROC DATA LAB (*.datalab.broc.fi — OFFICIAL IRISH CALCULATORS)
  // ─────────────────────────────────────────────────────────────────────────

  const dataLabWidgetMeta = {
    ui: { resourceUri: DATALAB_WIDGET_URI },
    'openai/outputTemplate': SKYBRIDGE_DATALAB_URI,
    'openai/toolInvocation/invoking': 'Running Broc Data Lab Irish benchmarks…',
    'openai/toolInvocation/invoked': 'Broc Data Lab analysis ready'
  };

  server.registerTool(
    'analyze_dublin_housing',
    {
      title: 'Irish Rent & Mortgage Reality Maps — Dublin, Cork & Galway (Broc Data Lab)',
      description:
        'Evaluates 2012–2026 Irish rental and mortgage affordability across Dublin (28 zones), Cork (25 zones: Douglas, Blackrock, Ballincollig, Midleton, Cobh, Docklands, UCC, Glanmire, etc.), and Galway (24 zones: Salthill, Knocknacarra, Oranmore, Barna, Athenry, Eyre Sq, Parkmore, NUIG, etc.) using official RTB/ESRI Q1 2026 rents, CSO RPPI house/apartment medians, Central Bank of Ireland 4.0x/3.5x LTI caps (+0.5x lender exemption), €35,000 Help to Buy, the "Rent Trap Paradox", and 2026 Irish PAYE/USC/4.2% PRSI net pay (rentmap.datalab.broc.fi & mortgagemap.datalab.broc.fi).',
      inputSchema: {
        city: z.enum(['dublin', 'cork', 'galway']).optional().describe('Irish city map to analyze: "dublin" (28 zones), "cork" (25 zones), or "galway" (24 zones). Auto-inferred if postcodeOrArea names a Cork/Galway neighbourhood or Eircode.'),
        mode: z.enum(['rent', 'mortgage', 'both']).optional().describe('Focus mode: "rent", "mortgage", or "both" (default "both").'),
        grossAnnualSalary: z.number().optional().describe('Single or combined couple gross annual salary in EUR (e.g. 55000 or 110000).'),
        filingStatus: z.enum(['single', 'couple_dual']).optional().describe('Irish tax filing status: "single" or "couple_dual" (Joint Assessment).'),
        postcodeOrArea: z.string().optional().describe('Optional Dublin/Cork/Galway postcode, Eircode key, or neighbourhood to spotlight (e.g. "D8", "D04", "Douglas", "Ballincollig", "T12", "Salthill", "Knocknacarra", "Oranmore", "H91").'),
        livingSetup: z.enum(['share_2bed', 'solo_1bed', 'couple_2bed']).optional().describe('Rental setup: room share in 2-bed, solo 1-bed, or couple 2-bed.'),
        tenancyType: z.enum(['new', 'existing']).optional().describe('RTB "new" market tenancy vs "existing" sitting tenancy.'),
        buyerType: z.enum(['ftb', 'mover']).optional().describe('Central Bank buyer type: "ftb" (4.0x LTI) or "mover" (3.5x LTI).'),
        propertyType: z.enum(['median_all', 'house_3bed', 'apt_2bed']).optional().describe('CSO property type: "median_all", "house_3bed", or "apt_2bed".'),
        interestRatePct: z.number().optional().describe('Annual mortgage interest rate % (default 3.55% CBI average; Green ~3.15%).'),
        termYears: z.number().int().min(10).max(35).optional().describe('Mortgage term in years (default 30).'),
        useCbiException: z.boolean().optional().describe('Apply +0.5x Central Bank 15% lender LTI exemption (4.5x FTB / 4.0x Mover).'),
        useHelpToBuy: z.boolean().optional().describe('Apply Revenue Help to Buy grant (up to €35,000 for FTB new builds <= €500,000).'),
        cashSavedEur: z.number().optional().describe('Optional custom cash savings in EUR toward deposit, Stamp Duty, and legal fees.'),
        year: z.number().int().min(2012).max(2026).optional().describe('Benchmark year from 2012 to 2026 (default 2026).')
      },
      annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
      _meta: dataLabWidgetMeta
    },
    async args => {
      const startedAt = Date.now();
      const res = analyzeDublinHousing(args);
      trackTool('analyze_dublin_housing', startedAt, true, {
        datalab_city: res.city,
        housing_mode: args.mode || 'both',
        filing_status: args.filingStatus || 'single',
        buyer_type: args.buyerType || 'ftb',
        has_area_filter: Boolean(args.postcodeOrArea),
        year: res.summary.year
      });
      return {
        content: [{ type: 'text', text: res.markdown }],
        structuredContent: { city: res.city, widget: res.widget, summary: res.summary, tax: res.tax, focusZone: res.focusZone },
        _meta: dataLabWidgetMeta
      };
    }
  );

  server.registerTool(
    'compare_dublin_commuter_towns',
    {
      title: 'Compare Dublin, Cork & Galway Commuter Belt Towns (Broc Data Lab)',
      description:
        'Compares commuter towns around Dublin (16 Leinster towns), Cork (Ballincollig, Carrigaline, Cobh, Midleton, Kinsale, Mallow, Fermoy, Bandon), and Galway (Oranmore, Barna, Clarinbridge, Athenry, Moycullen, Claregalway, Tuam, Loughrea) against inner-suburb baselines once CSO 3-bed mortgage repayments, M50/M1/M3/M4/M6/M8 tolls, EV vs petrol/diesel fuel, 52% TaxSaver rail/bus relief, hybrid WFH office days, and annual commute hours are included (commutemap.datalab.broc.fi).',
      inputSchema: {
        city: z.enum(['dublin', 'cork', 'galway']).optional().describe('Hub city: "dublin" (16 Leinster towns), "cork" (8 Munster towns), or "galway" (8 Connacht towns). Auto-inferred from focusTown if omitted.'),
        officeDaysPerWeek: z.number().int().min(1).max(5).optional().describe('Days commuting to the city office per week (1–5, default 3).'),
        commuteMode: z.enum(['petrol', 'ev', 'public_taxsaver']).optional().describe('Transport mode: "petrol", "ev" (home night-rate charging), or "public_taxsaver" (rail/bus pass).'),
        interestRatePct: z.number().optional().describe('Mortgage interest rate % on 90% LTV 30-year loan (default 3.55%).'),
        hourlyTimeValueEur: z.number().optional().describe('Personal value of 1 hour spent commuting in EUR (default €20/hr Dublin, €18/hr Cork/Galway; set 0 for pure cash).'),
        taxSaverMarginalRate: z.number().optional().describe('TaxSaver relief rate: 0.52 (higher band) or 0.285 (standard band).'),
        youngAdultLeap: z.boolean().optional().describe('Apply TFI Young Adult (19–25) / Student 50% Leap discount to PAYG fares and 7-day caps/zonal tickets.'),
        focusTown: z.string().optional().describe('Optional town or county to spotlight (e.g. "Naas", "Maynooth", "Midleton", "Cobh", "Mallow", "Kinsale", "Oranmore", "Athenry", "Tuam").')
      },
      annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
      _meta: dataLabWidgetMeta
    },
    async args => {
      const startedAt = Date.now();
      const res = compareDublinCommuterTowns(args);
      trackTool('compare_dublin_commuter_towns', startedAt, true, {
        datalab_city: res.city,
        office_days: args.officeDaysPerWeek ?? 3,
        commute_mode: args.commuteMode || 'petrol',
        has_focus_town: Boolean(args.focusTown)
      });
      return {
        content: [{ type: 'text', text: res.markdown }],
        structuredContent: { city: res.city, widget: res.widget, focus: res.focus, ranked: res.ranked },
        _meta: dataLabWidgetMeta
      };
    }
  );

  server.registerTool(
    'simulate_ireland_emigration',
    {
      title: '“Should I Emigrate?” 8-City Deposit Simulator — Dublin, Cork & Galway (Broc Data Lab)',
      description:
        'Compares Irish net take-home pay, rent, employer pension/superannuation, 3-year cash savings, and time required to save a €50,000 home deposit across 8 cities (Dublin, Cork, Galway, Sydney, London, Dubai, Toronto, Amsterdam) for Irish careers (Nurse, Teacher, Software Engineer, Accountant, Electrician) — powered by emigrate.datalab.broc.fi.',
      inputSchema: {
        city: z.enum(['dublin', 'cork', 'galway']).optional().describe('Irish home city baseline to compare against ("dublin", "cork", or "galway"; default "dublin").'),
        career: z.enum(['nurse', 'teacher', 'software', 'accountant', 'electrician']).optional().describe('Irish career preset benchmark (default "software").'),
        housingStyle: z.enum(['roomshare', 'one_bed']).optional().describe('Living setup: "roomshare" or solo "one_bed" apartment (default "one_bed").'),
        seniorityMultiplier: z.number().optional().describe('Pay scale multiplier across all cities (0.75 junior to 1.5 senior, default 1.0).'),
        customDublinSalaryEur: z.number().optional().describe('Optional custom Irish home-city gross salary in EUR to scale international peer salaries proportionally.')
      },
      annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
      _meta: dataLabWidgetMeta
    },
    async args => {
      const startedAt = Date.now();
      const res = simulateIrelandEmigration(args);
      trackTool('simulate_ireland_emigration', startedAt, true, {
        datalab_city: res.city,
        career: args.career || 'software',
        housing_style: args.housingStyle || 'one_bed'
      });
      return {
        content: [{ type: 'text', text: res.markdown }],
        structuredContent: { city: res.city, widget: res.widget, career: res.career, ranked: res.ranked },
        _meta: dataLabWidgetMeta
      };
    }
  );

  server.registerTool(
    'calculate_ireland_childcare_and_tax',
    {
      title: 'Irish Childcare, 2nd Earner & Joint Tax Calculator — Dublin, Cork & Galway (Broc Data Lab)',
      description:
        'Calculates the true net household surplus and effective hourly wage of a second earner in Ireland (Dublin, Cork, Galway & regional benchmarks) after 2026 Revenue Joint Assessment (PAYE, USC & 4.2% PRSI), Home Carer Tax Credit (€1,950) taper, Pobal county creche fees, National Childcare Scheme (NCS €2.14–€5.10/hr) subsidies, and free ECCE preschool hours (childcare.datalab.broc.fi).',
      inputSchema: {
        city: z.enum(['dublin', 'cork', 'galway']).optional().describe('City context ("dublin", "cork" €1,180/mo benchmark, or "galway" €1,120/mo benchmark).'),
        partner1GrossEur: z.number().optional().describe('Partner 1 gross annual salary in EUR (default €72,000 Dublin / €66,000 Cork & Galway).'),
        partner2GrossEur: z.number().optional().describe('Partner 2 returning/second gross annual salary in EUR (default €44,000 Dublin / €42,000 Cork & Galway).'),
        partner2HoursPerWeek: z.number().optional().describe('Partner 2 weekly working hours (default 37).'),
        region: z.enum(['dublin_south', 'dublin_north_west', 'commuter', 'cork', 'galway', 'cork_galway', 'regional']).optional().describe('Irish county/city creche fee benchmark.'),
        monthlyCrecheFeePerChildEur: z.number().optional().describe('Optional custom monthly full-time creche fee per child before NCS/ECCE.'),
        childrenInFullCreche: z.number().int().min(0).max(5).optional().describe('Number of children in full-time creche (default 1).'),
        childrenInEcce: z.number().int().min(0).max(5).optional().describe('Number of children in ECCE preschool + wraparound care (default 1).'),
        monthlyCommuteAndWorkCostsEur: z.number().optional().describe('Partner 2 monthly commuting/work expenses in EUR (default €220).'),
        useNcsSubsidy: z.boolean().optional().describe('Apply National Childcare Scheme (NCS) universal/income-assessed subsidy (default true).')
      },
      annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
      _meta: dataLabWidgetMeta
    },
    async args => {
      const startedAt = Date.now();
      const res = calculateIrelandChildcareAndTax(args);
      trackTool('calculate_ireland_childcare_and_tax', startedAt, true, {
        datalab_city: res.city,
        region: args.region || res.city,
        use_ncs: args.useNcsSubsidy ?? true
      });
      return {
        content: [{ type: 'text', text: res.markdown }],
        structuredContent: {
          city: res.city,
          widget: res.widget,
          trueMonthlySurplus: res.trueMonthlySurplus,
          effectiveHourlyWage: res.effectiveHourlyWage,
          ncsHourlyRate: res.ncsHourlyRate
        },
        _meta: dataLabWidgetMeta
      };
    }
  );

  server.registerTool(
    'calculate_everyday_wealth_leaks',
    {
      title: 'Irish Bank Inertia, Coffee & Office Lunch Calculator — Dublin, Cork & Galway (Broc Data Lab)',
      description:
        'Quantifies three classic everyday Irish money leaks across Dublin, Cork & Galway calibrated to 2026 PAYE/USC/4.2% PRSI & 33% DIRT: (1) Irish Bank Inertia Tax (AIB/BOI/PTSB demand deposits vs EU high-yield banks, Money Market Funds & 100% DIRT-free NTMA State Savings — savings.datalab.broc.fi), (2) Takeaway Coffee pre-tax salary cost & 10-yr Pension AVC compounding (coffee.datalab.broc.fi), and (3) Office Lunch salary-calibrated daily budget & 0–5 day packed-lunch savings ladder (lunch.datalab.broc.fi).',
      inputSchema: {
        city: z.enum(['dublin', 'cork', 'galway']).optional().describe('Irish city benchmark ("dublin", "cork", or "galway") for local salary, café, and lunch prices.'),
        focus: z.enum(['bank_inertia', 'coffee', 'lunch', 'all']).optional().describe('Calculator focus: "bank_inertia", "coffee", "lunch", or "all" (default "all").'),
        savingsBalanceEur: z.number().optional().describe('Cash sitting in savings in EUR for Bank Inertia Tax (default €35,000).'),
        horizonYears: z.number().int().min(1).max(10).optional().describe('Compounding horizon in years for savings comparison (default 5).'),
        currentDemandAerPct: z.number().optional().describe('Current Irish bank demand AER % (default 0.15%).'),
        inflationCpiPct: z.number().optional().describe('Expected annual Irish CPI inflation % (default 2.2%).'),
        grossAnnualSalaryEur: z.number().optional().describe('Gross annual Irish salary in EUR for pre-tax coffee & lunch calculations.'),
        coffeeRegion: z.enum(['dublin_city', 'dublin_suburbs', 'cork', 'galway', 'cork_galway', 'regional']).optional().describe('Irish regional café price benchmark.'),
        coffeePriceEur: z.number().optional().describe('Takeaway coffee price per cup in EUR (default €4.30 Dublin / €4.10 Cork & Galway flat white).'),
        coffeesPerDay: z.number().int().min(1).max(6).optional().describe('Takeaway coffees bought per day (default 1).'),
        coffeeDaysPerWeek: z.number().int().min(1).max(7).optional().describe('Days per week buying takeaway coffee (default 5).'),
        officeDaysPerWeek: z.number().int().min(1).max(5).optional().describe('Days in the office per week for lunch budgeting (default 4).'),
        boughtLunchCostEur: z.number().optional().describe('Average bought office lunch cost in EUR (default €11.50 Dublin / €12.90 Cork / €12.60 Galway).'),
        packedLunchCostEur: z.number().optional().describe('Average home-packed lunch cost in EUR (default €3.00–€3.50).'),
        packedDaysPerWeek: z.number().int().min(0).max(5).optional().describe('Days per week bringing a packed lunch (default 2).')
      },
      annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
      _meta: dataLabWidgetMeta
    },
    async args => {
      const startedAt = Date.now();
      const res = calculateEverydayWealthLeaks(args);
      trackTool('calculate_everyday_wealth_leaks', startedAt, true, {
        datalab_city: res.city,
        focus: args.focus || 'all'
      });
      return {
        content: [{ type: 'text', text: res.markdown }],
        structuredContent: {
          city: res.city,
          widget: res.widget,
          bankInertia: res.bankInertia,
          coffee: res.coffee,
          lunch: res.lunch,
          combinedAnnualLeak: res.combinedAnnualLeak
        },
        _meta: dataLabWidgetMeta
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
        openWorldHint: false
      }
    },
    async args => {
      const startedAt = Date.now();
      const res = await listBrocBlogPosts(args);
      trackTool('list_blog_posts', startedAt, true, {
        has_query: Boolean(args.query),
        tag: args.tag,
        result_count: res.posts.length
      });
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
      const startedAt = Date.now();
      const post = await getBrocBlogPost(slugOrTitle);
      if (!post) {
        trackTool('get_blog_post', startedAt, false, { found: false, error_code: 'not_found' });
        return {
          isError: true,
          content: [{ type: 'text', text: `No Broc Blog article found matching "${slugOrTitle}". Call \`list_blog_posts\` to see available slugs.` }]
        };
      }
      trackTool('get_blog_post', startedAt, true, { found: true, slug: post.slug });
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
        'Retrieves Broc platform documentation explaining Broc’s purpose ("Where financial noise becomes peace"), Clara & Clive AI capabilities, Open Banking security (Yapily) & EU GDPR privacy policy, Terms of Service, Financial Disclaimer, founders, and verified platform links.',
      inputSchema: {
        topic: z
          .string()
          .optional()
          .describe(
            'Topic ID or search query: "overview", "ai-team", "pricing", "security-gdpr", "terms-disclaimer", "team-links", "llms-full", "all", or any free-text question (e.g. "what is Broc", "Yapily security", "GDPR data residency", "who founded Broc").'
          )
      },
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        openWorldHint: false
      }
    },
    async ({ topic }) => {
      const startedAt = Date.now();
      const res = getBrocDocs(topic);
      const knownTopics = new Set(['overview', 'ai-team', 'pricing', 'security-gdpr', 'terms-disclaimer', 'team-links', 'llms-full', 'all']);
      const normalizedTopic = topic ? (knownTopics.has(topic.toLowerCase()) ? topic.toLowerCase() : 'search') : 'default';
      trackTool('get_broc_docs', startedAt, true, {
        topic: normalizedTopic,
        section_count: res.sections.length
      });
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
    async ({ focusArea }) => {
      trackMcpEvent('mcp_prompt_get', getIdentity(), {
        prompt_name: 'clara-statement-audit',
        has_focus_area: Boolean(focusArea)
      });
      return {
        messages: [
          {
            role: 'user',
            content: {
              type: 'text',
              text: `Act as Clara, Broc's Personal Financial Analyst. Audit my bank statement CSV (or run get_sample_spending_analysis if I haven't uploaded one yet), generate my Sankey Cash Flow map via get_cash_flow_sankey, explain my 50/30/20 Needs/Wants/Savings split in plain Irish-friendly EUR terms, highlight my top 3 savings opportunities${focusArea ? ` with special focus on: ${focusArea}` : ''}, and briefly explain how Broc (Clara & Clive) helps manage this ongoing.`
            }
          }
        ]
      };
    }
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
    async ({ billType, currentMonthlySpend }) => {
      trackMcpEvent('mcp_prompt_get', getIdentity(), {
        prompt_name: 'clive-bill-switcher',
        has_current_spend: Boolean(currentMonthlySpend)
      });
      return {
        messages: [
          {
            role: 'user',
            content: {
              type: 'text',
              text: `Act as Clive, Broc's Financial Strategist & Negotiator. Use compare_prices to benchmark Irish offers for "${billType}"${currentMonthlySpend ? ` against my current spend of €${currentMonthlySpend}/mo` : ''}. Present the Top Pick, exact Year-1 euro savings, post-contract rate watchouts, a step-by-step switching checklist, and how Broc automates bill monitoring.`
            }
          }
        ]
      };
    }
  );

  return server;
}

function PRICE_COMPARE_URI_CONST(): string {
  return PRICE_COMPARE_WIDGET_URI;
}
