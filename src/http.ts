import { randomUUID } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import express, { Request, Response } from 'express';
import cors from 'cors';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { SSEServerTransport } from '@modelcontextprotocol/sdk/server/sse.js';
import { createBrocMcpServer, formatReportMarkdown } from './mcp-server.js';
import { buildOpenApiSpec } from './openapi.js';
import { buildSampleAnalysisReport } from './engines/csv-analyzer.js';
import { buildSankeyCashFlow } from './engines/sankey-builder.js';
import {
  ingestCSVStatements,
  getActiveSessionOrSample,
  querySessionTransactions
} from './engines/session-store.js';
import {
  comparePrices,
  listPriceCompareCategories,
  PriceCompareCategory
} from './engines/price-compare.js';
import { listBrocBlogPosts, getBrocBlogPost } from './engines/blog-service.js';
import { getBrocDocs, LLMS_TXT, LLMS_FULL_TXT } from './engines/docs-service.js';
import { buildSpendingDashboardHtml } from './widgets/spending-dashboard.js';
import { buildSankeyWidgetHtml } from './widgets/sankey-widget.js';
import { buildPriceCompareWidgetHtml } from './widgets/price-compare-widget.js';

export function createBrocHttpApp() {
  // Never allow arbitrary server filesystem reads on the remote HTTP server by default
  if (process.env.BROC_DISABLE_LOCAL_FILE_READ === undefined) {
    process.env.BROC_DISABLE_LOCAL_FILE_READ = '1';
  }

  const app = express();
  app.use(
    cors({
      origin: '*',
      exposedHeaders: ['Mcp-Session-Id']
    })
  );
  app.use(express.json({ limit: '15mb' }));

  // ─── Health & Discovery ──────────────────────────────────────────────────
  app.get('/health', (_req: Request, res: Response) => {
    res.json({
      status: 'ok',
      service: 'broc-financial-mcp',
      version: '1.0.0',
      capabilities: ['csv-analyzer', 'sankey-cashflow', 'price-compare', 'blog', 'docs', 'mcp-apps-ui']
    });
  });

  app.get('/', (req: Request, res: Response) => {
    const proto = (req.headers['x-forwarded-proto'] as string) || req.protocol || 'http';
    const base = `${proto}://${req.get('host')}`;
    res.json({
      name: 'Broc MCP & AI Plugin Server (Clara & Clive)',
      tagline: 'Where financial noise becomes peace.',
      endpoints: {
        mcpStreamableHttp: `${base}/mcp`,
        mcpLegacySse: `${base}/sse`,
        openApiSpec: `${base}/openapi.json`,
        restApiBase: `${base}/api/v1`,
        llmsTxt: `${base}/llms.txt`,
        llmsFullTxt: `${base}/llms-full.txt`,
        widgetsPreview: {
          spendingDashboard: `${base}/widgets/spending-dashboard`,
          sankeyCashFlow: `${base}/widgets/sankey-cashflow`,
          priceCompare: `${base}/widgets/price-compare`
        }
      }
    });
  });

  app.get('/llms.txt', (_req: Request, res: Response) => {
    res.type('text/plain; charset=utf-8').send(LLMS_TXT);
  });

  app.get('/llms-full.txt', (_req: Request, res: Response) => {
    res.type('text/plain; charset=utf-8').send(LLMS_FULL_TXT);
  });

  app.get('/openapi.json', (req: Request, res: Response) => {
    const proto = (req.headers['x-forwarded-proto'] as string) || req.protocol || 'http';
    const base = process.env.PUBLIC_BASE_URL || `${proto}://${req.get('host')}`;
    res.json(buildOpenApiSpec(base));
  });

  app.get('/.well-known/ai-plugin.json', (req: Request, res: Response) => {
    const proto = (req.headers['x-forwarded-proto'] as string) || req.protocol || 'http';
    const base = process.env.PUBLIC_BASE_URL || `${proto}://${req.get('host')}`;
    res.json({
      schema_version: 'v1',
      name_for_human: 'Broc (Clara & Clive)',
      name_for_model: 'broc_financial',
      description_for_human:
        'Audit bank CSV statements, map Sankey cash flows, compare Irish broadband/energy/savings/mobile deals, and explore Broc guides.',
      description_for_model:
        'Use Broc to parse bank CSV statements locally (Revolut, AIB, BOI, PTSB, N26, Bunq, Monzo), build Sankey cash flow maps, compare Irish utility/broadband/mobile/savings/streaming deals, read Broc Blog posts, and look up Broc product/pricing/GDPR docs.',
      auth: { type: 'none' },
      api: {
        type: 'openapi',
        url: `${base}/openapi.json`
      },
      mcp: {
        transport: 'streamable-http',
        url: `${base}/mcp`
      },
      logo_url: 'https://broc.fi/favicon.svg',
      contact_email: 'help@broc.fi',
      legal_info_url: 'https://broc.fi/terms'
    });
  });

  // ─── Interactive Widget Preview Routes ───────────────────────────────────
  app.get('/widgets/spending-dashboard', (req: Request, res: Response) => {
    const sessionId = (req.query.sessionId as string) || 'default';
    const active = getActiveSessionOrSample(sessionId);
    res.type('text/html; charset=utf-8').send(buildSpendingDashboardHtml({ report: active.report }));
  });

  app.get('/widgets/sankey-cashflow', (req: Request, res: Response) => {
    const sessionId = (req.query.sessionId as string) || 'default';
    const active = getActiveSessionOrSample(sessionId);
    const sankey = buildSankeyCashFlow(active.report, active.parsed);
    res.type('text/html; charset=utf-8').send(buildSankeyWidgetHtml({ sankey }));
  });

  app.get('/widgets/price-compare', (req: Request, res: Response) => {
    const query = (req.query.q as string) || '1Gb fibre broadband';
    const comparison = comparePrices({ query });
    res.type('text/html; charset=utf-8').send(buildPriceCompareWidgetHtml({ comparison }));
  });

  // ─── Streamable HTTP MCP Endpoint (/mcp) ─────────────────────────────────
  // Supports both stateful session-based MCP clients AND stateless one-shot JSON-RPC requests
  const httpTransports = new Map<string, StreamableHTTPServerTransport>();

  app.all('/mcp', async (req: Request, res: Response) => {
    try {
      const sessionIdHeader = req.headers['mcp-session-id'] as string | undefined;

      if (sessionIdHeader && httpTransports.has(sessionIdHeader)) {
        const existingTransport = httpTransports.get(sessionIdHeader)!;
        await existingTransport.handleRequest(req, res, req.body);
        return;
      }

      if (req.method === 'POST' && !sessionIdHeader) {
        const transport = new StreamableHTTPServerTransport({
          sessionIdGenerator: () => randomUUID(),
          onsessioninitialized: (sid: string) => {
            httpTransports.set(sid, transport);
          }
        });

        transport.onclose = () => {
          if (transport.sessionId) {
            httpTransports.delete(transport.sessionId);
          }
        };

        const mcpServer = createBrocMcpServer();
        await mcpServer.connect(transport);
        await transport.handleRequest(req, res, req.body);
        return;
      }

      res.status(400).json({
        jsonrpc: '2.0',
        error: {
          code: -32000,
          message: 'Bad Request: Missing or unknown Mcp-Session-Id. Send an initialize POST request to /mcp first.'
        },
        id: null
      });
    } catch (err) {
      console.error('[broc-mcp] /mcp error:', err);
      if (!res.headersSent) {
        res.status(500).json({
          jsonrpc: '2.0',
          error: { code: -32603, message: 'Internal MCP server error' },
          id: null
        });
      }
    }
  });

  // ─── Legacy SSE MCP Fallback (/sse + /messages) ──────────────────────────
  const sseTransports = new Map<string, SSEServerTransport>();

  app.get('/sse', async (_req: Request, res: Response) => {
    const transport = new SSEServerTransport('/messages', res);
    sseTransports.set(transport.sessionId, transport);
    res.on('close', () => {
      sseTransports.delete(transport.sessionId);
    });
    const mcpServer = createBrocMcpServer();
    await mcpServer.connect(transport);
  });

  app.post('/messages', async (req: Request, res: Response) => {
    const sessionId = req.query.sessionId as string;
    const transport = sseTransports.get(sessionId);
    if (!transport) {
      res.status(404).json({ error: 'Unknown SSE sessionId' });
      return;
    }
    await transport.handlePostMessage(req, res, req.body);
  });

  // ─── OpenAPI 3.1 REST Routes (/api/v1/*) for Custom GPT Actions ──────────
  app.post('/api/v1/csv/analyze', (req: Request, res: Response) => {
    const { csvText, fileName, sessionId, appendToExistingSession, csvFiles } = req.body || {};
    const files =
      Array.isArray(csvFiles) && csvFiles.length > 0
        ? csvFiles
        : csvText
          ? [{ fileName: fileName || 'statement.csv', csvText }]
          : [];

    if (files.length === 0) {
      res.status(400).json({ ok: false, error: 'Provide csvText or csvFiles array.' });
      return;
    }

    const result = ingestCSVStatements({
      sessionId,
      csvFiles: files,
      appendToExistingSession
    });

    if (!result.ok || !result.report) {
      res.status(422).json({
        ok: false,
        errorCode: result.errorCode,
        message: result.errorMessage
      });
      return;
    }

    res.json({
      ok: true,
      sessionId: result.sessionId,
      markdown: formatReportMarkdown(result.report, result.sessionId),
      report: result.report
    });
  });

  app.get('/api/v1/csv/sample', (_req: Request, res: Response) => {
    const report = buildSampleAnalysisReport();
    res.json({
      ok: true,
      sessionId: 'sample',
      markdown: formatReportMarkdown(report, 'sample'),
      report
    });
  });

  app.post('/api/v1/csv/sankey', (req: Request, res: Response) => {
    const { sessionId, csvText, fileName } = req.body || {};
    if (csvText) {
      const ingested = ingestCSVStatements({
        sessionId,
        csvFiles: [{ fileName: fileName || 'statement.csv', csvText }]
      });
      if (!ingested.ok || !ingested.report) {
        res.status(422).json({ ok: false, error: ingested.errorMessage });
        return;
      }
      const sankey = buildSankeyCashFlow(ingested.report, ingested.parsed);
      res.json({ ok: true, sessionId: ingested.sessionId, isSample: false, sankey });
      return;
    }

    const active = getActiveSessionOrSample(sessionId || 'default');
    const sankey = buildSankeyCashFlow(active.report, active.parsed);
    res.json({ ok: true, sessionId: active.sessionId, isSample: active.isSample, sankey });
  });

  app.get('/api/v1/csv/transactions', (req: Request, res: Response) => {
    const result = querySessionTransactions({
      sessionId: req.query.sessionId as string | undefined,
      type: req.query.type as 'expense' | 'income' | 'all' | undefined,
      category: req.query.category as string | undefined,
      merchant: req.query.merchant as string | undefined,
      search: req.query.search as string | undefined,
      minAmount: req.query.minAmount ? Number(req.query.minAmount) : undefined,
      maxAmount: req.query.maxAmount ? Number(req.query.maxAmount) : undefined,
      startDate: req.query.startDate as string | undefined,
      endDate: req.query.endDate as string | undefined,
      limit: req.query.limit ? Number(req.query.limit) : undefined
    });
    res.json(result);
  });

  app.post('/api/v1/price-compare', (req: Request, res: Response) => {
    const { query, category, currentProvider, currentMonthlySpend, depositBalanceEur, currentAerPct, preferences } = req.body || {};
    if (!query && !category) {
      res.status(400).json({ error: 'Provide query or category.' });
      return;
    }
    const comparison = comparePrices({
      query: query || category,
      category: category as PriceCompareCategory | undefined,
      currentProvider,
      currentMonthlySpend: currentMonthlySpend !== undefined ? Number(currentMonthlySpend) : undefined,
      depositBalanceEur: depositBalanceEur !== undefined ? Number(depositBalanceEur) : undefined,
      currentAerPct: currentAerPct !== undefined ? Number(currentAerPct) : undefined,
      preferences
    });
    res.json(comparison);
  });

  app.get('/api/v1/price-compare/categories', (_req: Request, res: Response) => {
    res.json({ categories: listPriceCompareCategories() });
  });

  app.get('/api/v1/blog/posts', async (req: Request, res: Response) => {
    const data = await listBrocBlogPosts({
      query: req.query.query as string | undefined,
      tag: req.query.tag as string | undefined,
      limit: req.query.limit ? Number(req.query.limit) : undefined
    });
    res.json(data);
  });

  app.get('/api/v1/blog/posts/:slug', async (req: Request, res: Response) => {
    const post = await getBrocBlogPost(String(req.params.slug));
    if (!post) {
      res.status(404).json({ error: 'Blog post not found' });
      return;
    }
    res.json({ post });
  });

  app.get('/api/v1/docs', (req: Request, res: Response) => {
    const topic = req.query.topic as string | undefined;
    res.json(getBrocDocs(topic));
  });

  return app;
}

// Start HTTP server only when executed as the main entrypoint
const isDirectRun =
  Boolean(process.argv[1]) && pathToFileURL(process.argv[1]).href === import.meta.url;

if (isDirectRun) {
  const port = Number(process.env.PORT) || 8080;
  const app = createBrocHttpApp();
  app.listen(port, '0.0.0.0', () => {
    console.log(`[broc-mcp] HTTP & Streamable MCP server listening on http://0.0.0.0:${port}`);
    console.log(`  • Streamable HTTP MCP : http://localhost:${port}/mcp`);
    console.log(`  • OpenAPI 3.1 Spec    : http://localhost:${port}/openapi.json`);
    console.log(`  • Health Check        : http://localhost:${port}/health`);
  });
}
