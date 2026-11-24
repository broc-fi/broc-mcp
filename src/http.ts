import { createHmac, randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import express, { Request, Response, NextFunction } from 'express';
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
  querySessionTransactions,
  clearStatementSession,
  clearNamespaceSessions,
  generateConnectionNamespace
} from './engines/session-store.js';
import { resolveChatCsvInputs } from './engines/csv-fetcher.js';
import {
  comparePrices,
  listPriceCompareCategories,
  PriceCompareCategory
} from './engines/price-compare.js';
import { listBrocBlogPosts, getBrocBlogPost } from './engines/blog-service.js';
import { getBrocDocs, LLMS_TXT, LLMS_FULL_TXT } from './engines/docs-service.js';
import {
  buildUniversalSkillMarkdown,
  buildUniversalLaunchHtml,
  CLARA_PORTABLE_PYTHON_SCRIPT,
  BROC_PURPOSE_SUMMARY_MD
} from './engines/universal-skill.js';
import { buildSpendingDashboardHtml } from './widgets/spending-dashboard.js';
import { buildSankeyWidgetHtml } from './widgets/sankey-widget.js';
import { buildPriceCompareWidgetHtml } from './widgets/price-compare-widget.js';
import { CLARA_PNG_BUFFER, CLIVE_PNG_BUFFER } from './assets/avatars.js';

function resolvePublicBaseUrl(req: Request): string {
  if (process.env.PUBLIC_BASE_URL) {
    return process.env.PUBLIC_BASE_URL.replace(/\/+$/, '');
  }
  const protoHeader = req.headers['x-forwarded-proto'];
  const rawProto = Array.isArray(protoHeader) ? protoHeader[0] : protoHeader;
  const proto = (rawProto?.split(',')[0]?.trim() || req.protocol || 'http').replace(/[^a-z]/gi, '');
  return `${proto}://${req.get('host')}`;
}

export function createBrocHttpApp() {
  // Never allow arbitrary server filesystem reads on the remote HTTP server by default
  if (process.env.BROC_DISABLE_LOCAL_FILE_READ === undefined) {
    process.env.BROC_DISABLE_LOCAL_FILE_READ = '1';
  }

  const app = express();
  app.disable('x-powered-by');

  app.use(
    cors({
      origin: '*',
      exposedHeaders: ['Mcp-Session-Id']
    })
  );

  // Baseline security & privacy headers (never cache user statement data or leak session tokens in Referer)
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    next();
  });

  app.use(express.json({ limit: '15mb' }));
  app.use(express.text({ type: ['text/csv', 'text/plain', 'application/csv'], limit: '15mb' }));

  const noStore = (_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('Cache-Control', 'no-store, private, max-age=0');
    next();
  };

  // ─── Health & Multi-LLM Discovery ────────────────────────────────────────
  const DEFAULT_OPENAI_CHALLENGE = 'PRB2pHvZJ-At77OExwk2L5hZQC1AywRHFWPzxwpEcmk';
  app.get('/.well-known/openai-apps-challenge', noStore, (_req: Request, res: Response) => {
    const token = (
      process.env.OPENAI_APPS_CHALLENGE !== undefined
        ? process.env.OPENAI_APPS_CHALLENGE
        : DEFAULT_OPENAI_CHALLENGE
    ).trim();
    if (!token) {
      res.status(404).type('text/plain; charset=utf-8').send('OPENAI_APPS_CHALLENGE not configured');
      return;
    }
    res.status(200).type('text/plain; charset=utf-8').send(token);
  });

  app.get('/health', (_req: Request, res: Response) => {
    res.json({
      status: 'ok',
      service: 'broc-financial-mcp',
      version: '1.2.8',
      security: {
        sessionIsolation: 'per-connection-namespace + 128-bit-opaque-rest-tokens',
        localFileReadDisabled: process.env.BROC_DISABLE_LOCAL_FILE_READ === '1'
      },
      capabilities: [
        'csv-analyzer',
        'openai-file-id-refs',
        'sankey-cashflow',
        'price-compare',
        'zero-install-skill-md',
        'blog',
        'docs',
        'mcp-apps-ui'
      ]
    });
  });

  app.get('/', (req: Request, res: Response) => {
    const base = resolvePublicBaseUrl(req);
    const accept = String(req.headers.accept || '');
    if (req.query.format !== 'json' && accept.includes('text/html') && !accept.includes('application/json')) {
      res.type('text/html; charset=utf-8').send(buildUniversalLaunchHtml(base));
      return;
    }

    res.json({
      name: 'Broc MCP & Universal AI Chat Server (Clara & Clive)',
      tagline: 'Where financial noise becomes peace.',
      version: '1.2.8',
      endpoints: {
        launchPadHtml: `${base}/launch`,
        universalZeroInstallSkill: `${base}/skill.md`,
        portablePythonAuditor: `${base}/clara-audit.py`,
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

  app.get('/launch', (req: Request, res: Response) => {
    const base = resolvePublicBaseUrl(req);
    res.type('text/html; charset=utf-8').send(buildUniversalLaunchHtml(base));
  });

  app.get(['/skill.md', '/ai.md'], (req: Request, res: Response) => {
    const base = resolvePublicBaseUrl(req);
    res.type('text/markdown; charset=utf-8').send(buildUniversalSkillMarkdown(base));
  });

  app.get('/clara-audit.py', (_req: Request, res: Response) => {
    res.type('text/x-python; charset=utf-8').send(CLARA_PORTABLE_PYTHON_SCRIPT);
  });

  app.get('/clara-engine.mjs', (_req: Request, res: Response) => {
    const thisDir = path.dirname(fileURLToPath(import.meta.url));
    const candidates = [
      path.join(thisDir, 'clara-engine.mjs'),
      path.resolve(process.cwd(), 'dist', 'clara-engine.mjs')
    ];
    const found = candidates.find(p => fs.existsSync(p));
    if (!found) {
      res.status(404).type('text/plain').send('clara-engine.mjs not built yet. Run npm run build.');
      return;
    }
    res.type('application/javascript; charset=utf-8').send(fs.readFileSync(found, 'utf8'));
  });

  app.get('/assets/avatars/clara.png', (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    res.type('image/png').send(CLARA_PNG_BUFFER);
  });

  app.get('/assets/avatars/clive.png', (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    res.type('image/png').send(CLIVE_PNG_BUFFER);
  });

  app.get(['/llms.txt', '/.well-known/llms.txt'], (_req: Request, res: Response) => {
    res.type('text/plain; charset=utf-8').send(LLMS_TXT);
  });

  app.get('/llms-full.txt', (_req: Request, res: Response) => {
    res.type('text/plain; charset=utf-8').send(LLMS_FULL_TXT);
  });

  app.get('/openapi.json', (req: Request, res: Response) => {
    const base = resolvePublicBaseUrl(req);
    res.json(buildOpenApiSpec(base));
  });

  app.get('/.well-known/mcp.json', (req: Request, res: Response) => {
    const base = resolvePublicBaseUrl(req);
    res.json({
      name: 'broc-financial-mcp',
      title: 'Broc (Clara & Clive)',
      version: '1.1.0',
      description:
        'Audit bank CSV statements, map Sankey cash flows, compare Irish broadband/energy/mobile/savings deals, and learn how Broc eliminates financial noise.',
      homepage: 'https://broc.fi',
      endpoints: {
        streamableHttp: `${base}/mcp`,
        sse: `${base}/sse`
      },
      authentication: { type: 'none' }
    });
  });

  app.get('/.well-known/ai-plugin.json', (req: Request, res: Response) => {
    const base = resolvePublicBaseUrl(req);
    res.json({
      schema_version: 'v1',
      name_for_human: 'Broc (Clara & Clive)',
      name_for_model: 'broc_financial',
      description_for_human:
        'Audit bank CSV statements, map Sankey cash flows, compare Irish broadband/energy/savings/mobile deals, and explore Broc.',
      description_for_model:
        'Use Broc to parse bank CSV statements shared in chat (Revolut, AIB, BOI, PTSB, N26, Bunq, Monzo), build Sankey cash flow maps, compare Irish utility/broadband/mobile/savings/streaming deals, read Broc Blog posts, and explain Broc’s purpose, pricing, and Open Banking security.',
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

  // ─── Interactive Widget Preview Routes (Require Opaque Token for Real Data) ─
  const opaqueScope = { requireOpaqueToken: true } as const;

  app.get('/widgets/spending-dashboard', noStore, (req: Request, res: Response) => {
    const sessionId = req.query.sessionId as string | undefined;
    const active = getActiveSessionOrSample(sessionId, opaqueScope);
    res.type('text/html; charset=utf-8').send(buildSpendingDashboardHtml({ report: active.report }));
  });

  app.get('/widgets/sankey-cashflow', noStore, (req: Request, res: Response) => {
    const sessionId = req.query.sessionId as string | undefined;
    const active = getActiveSessionOrSample(sessionId, opaqueScope);
    const sankey = buildSankeyCashFlow(active.report, active.parsed);
    res.type('text/html; charset=utf-8').send(buildSankeyWidgetHtml({ sankey }));
  });

  app.get('/widgets/price-compare', (req: Request, res: Response) => {
    const query = (req.query.q as string) || '1Gb fibre broadband';
    const comparison = comparePrices({ query });
    res.type('text/html; charset=utf-8').send(buildPriceCompareWidgetHtml({ comparison }));
  });

  // ─── Streamable HTTP MCP Endpoint (/mcp) with Per-Connection Isolation & Cloud Run Resilience ───
  const httpTransports = new Map<string, { transport: StreamableHTTPServerTransport; namespace: string }>();
  const namespaceSecret = process.env.BROC_NAMESPACE_SECRET || 'broc-ephemeral-mcp-ns-v1';
  const deriveSessionNamespace = (sid: string): string =>
    `mcp_${createHmac('sha256', namespaceSecret).update(sid).digest('hex').slice(0, 32)}`;

  app.all('/mcp', noStore, async (req: Request, res: Response) => {
    try {
      const rawHeader = req.headers['mcp-session-id'];
      const sessionIdHeader = (Array.isArray(rawHeader) ? rawHeader[0] : rawHeader)?.trim();

      if (sessionIdHeader && httpTransports.has(sessionIdHeader)) {
        const existing = httpTransports.get(sessionIdHeader)!;
        await existing.transport.handleRequest(req, res, req.body);
        return;
      }

      const isInitBody =
        req.method === 'POST' &&
        req.body &&
        (Array.isArray(req.body)
          ? req.body.some((m: { method?: string }) => m?.method === 'initialize')
          : req.body.method === 'initialize');

      if (req.method === 'POST' && (!sessionIdHeader || isInitBody)) {
        if (sessionIdHeader) {
          delete req.headers['mcp-session-id'];
        }
        const mintedSid = randomUUID();
        const namespace = deriveSessionNamespace(mintedSid);
        const transport = new StreamableHTTPServerTransport({
          sessionIdGenerator: () => mintedSid,
          enableJsonResponse: true,
          maxRequestBodySize: 15 * 1024 * 1024,
          onsessioninitialized: (sid: string) => {
            httpTransports.set(sid, { transport, namespace });
          }
        });

        transport.onclose = () => {
          if (transport.sessionId) {
            httpTransports.delete(transport.sessionId);
          }
          clearNamespaceSessions(namespace);
        };

        const mcpServer = createBrocMcpServer({ connectionNamespace: namespace });
        await mcpServer.connect(transport);
        await transport.handleRequest(req, res, req.body);
        return;
      }

      // Transparent Cloud Run scale-to-zero / multi-instance POST recovery:
      // When Claude or ChatGPT holds an Mcp-Session-Id minted before a container recycle,
      // fulfill POST tool/resource calls seamlessly using the session's deterministic namespace.
      if (req.method === 'POST' && sessionIdHeader && /^[A-Za-z0-9_-]{8,128}$/.test(sessionIdHeader)) {
        const namespace = deriveSessionNamespace(sessionIdHeader);
        const recoveryTransport = new StreamableHTTPServerTransport({
          sessionIdGenerator: undefined,
          enableJsonResponse: true,
          maxRequestBodySize: 15 * 1024 * 1024
        });
        res.setHeader('Mcp-Session-Id', sessionIdHeader);
        const mcpServer = createBrocMcpServer({ connectionNamespace: namespace });
        await mcpServer.connect(recoveryTransport);
        await recoveryTransport.handleRequest(req, res, req.body);
        return;
      }

      if (sessionIdHeader) {
        res.status(404).json({
          jsonrpc: '2.0',
          error: {
            code: -32001,
            message: 'Session not found'
          },
          id: null
        });
        return;
      }

      res.status(400).json({
        jsonrpc: '2.0',
        error: {
          code: -32000,
          message: 'Bad Request: Missing Mcp-Session-Id. Send an initialize POST request to /mcp first.'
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

  // ─── Legacy SSE MCP Fallback (/sse + /messages) with Per-Connection Isolation
  const sseTransports = new Map<string, { transport: SSEServerTransport; namespace: string }>();

  app.get('/sse', noStore, async (_req: Request, res: Response) => {
    const namespace = generateConnectionNamespace();
    const transport = new SSEServerTransport('/messages', res);
    sseTransports.set(transport.sessionId, { transport, namespace });
    res.on('close', () => {
      sseTransports.delete(transport.sessionId);
      clearNamespaceSessions(namespace);
    });
    const mcpServer = createBrocMcpServer({ connectionNamespace: namespace });
    await mcpServer.connect(transport);
  });

  app.post('/messages', noStore, async (req: Request, res: Response) => {
    const sessionId = req.query.sessionId as string;
    const entry = sseTransports.get(sessionId);
    if (!entry) {
      res.status(404).json({ error: 'Unknown SSE sessionId' });
      return;
    }
    await entry.transport.handlePostMessage(req, res, req.body);
  });

  // ─── OpenAPI 3.1 REST Routes (/api/v1/*) with Opaque Session Tokens ──────
  app.post('/api/v1/csv/analyze', noStore, async (req: Request, res: Response) => {
    try {
      // Support raw `text/csv` or `text/plain` body uploads as well as JSON / `openaiFileIdRefs`
      const isRawTextBody = typeof req.body === 'string';
      const payload = isRawTextBody
        ? {
            csvText: req.body,
            fileName: (req.query.fileName as string) || 'statement.csv',
            sessionId: req.query.sessionId as string | undefined,
            appendToExistingSession: req.query.appendToExistingSession === 'true'
          }
        : req.body || {};

      const resolved = await resolveChatCsvInputs({
        csvText: payload.csvText,
        csvBase64: payload.csvBase64,
        csvUrl: payload.csvUrl,
        fileName: payload.fileName,
        csvFiles: payload.csvFiles,
        openaiFileIdRefs: payload.openaiFileIdRefs
      });

      if (!resolved.ok) {
        res.status(400).json({
          ok: false,
          errorCode: resolved.errorCode,
          error: resolved.errorMessage
        });
        return;
      }

      const result = ingestCSVStatements(
        {
          sessionId: payload.sessionId,
          csvFiles: resolved.items,
          appendToExistingSession: Boolean(payload.appendToExistingSession)
        },
        opaqueScope
      );

      if (!result.ok || !result.report) {
        res.status(422).json({
          ok: false,
          errorCode: result.errorCode,
          message: result.errorMessage
        });
        return;
      }

      const base = resolvePublicBaseUrl(req);
      res.json({
        ok: true,
        sessionId: result.sessionId,
        expiresInSeconds: result.expiresInSeconds,
        dashboardUrl: `${base}/widgets/spending-dashboard?sessionId=${encodeURIComponent(result.sessionId)}`,
        sankeyUrl: `${base}/widgets/sankey-cashflow?sessionId=${encodeURIComponent(result.sessionId)}`,
        markdown: formatReportMarkdown(result.report, result.sessionId),
        report: result.report
      });
    } catch (err) {
      console.error('[broc-mcp] /api/v1/csv/analyze error:', err);
      res.status(500).json({ ok: false, error: 'Internal CSV analysis error.' });
    }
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

  app.post('/api/v1/csv/sankey', noStore, async (req: Request, res: Response) => {
    try {
      const { sessionId, csvText, csvBase64, csvUrl, fileName, openaiFileIdRefs } = req.body || {};
      const hasDirectCsv =
        Boolean(csvText || csvBase64 || csvUrl) ||
        (Array.isArray(openaiFileIdRefs) && openaiFileIdRefs.length > 0);

      if (hasDirectCsv) {
        const resolved = await resolveChatCsvInputs({
          csvText,
          csvBase64,
          csvUrl,
          fileName,
          openaiFileIdRefs
        });
        if (!resolved.ok) {
          res.status(400).json({ ok: false, errorCode: resolved.errorCode, error: resolved.errorMessage });
          return;
        }
        const ingested = ingestCSVStatements(
          {
            sessionId,
            csvFiles: resolved.items
          },
          opaqueScope
        );
        if (!ingested.ok || !ingested.report) {
          res.status(422).json({ ok: false, error: ingested.errorMessage });
          return;
        }
        const sankey = buildSankeyCashFlow(ingested.report, ingested.parsed);
        res.json({
          ok: true,
          sessionId: ingested.sessionId,
          expiresInSeconds: ingested.expiresInSeconds,
          isSample: false,
          sankey,
          aboutBroc: BROC_PURPOSE_SUMMARY_MD
        });
        return;
      }

      const active = getActiveSessionOrSample(sessionId, opaqueScope);
      const sankey = buildSankeyCashFlow(active.report, active.parsed);
      res.json({
        ok: true,
        sessionId: active.sessionId,
        isSample: active.isSample,
        sankey,
        aboutBroc: BROC_PURPOSE_SUMMARY_MD
      });
    } catch (err) {
      console.error('[broc-mcp] /api/v1/csv/sankey error:', err);
      res.status(500).json({ ok: false, error: 'Internal Sankey build error.' });
    }
  });

  app.get('/api/v1/csv/transactions', noStore, (req: Request, res: Response) => {
    const result = querySessionTransactions(
      {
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
      },
      opaqueScope
    );
    res.json(result);
  });

  app.delete('/api/v1/csv/session', noStore, (req: Request, res: Response) => {
    const sessionId = (req.query.sessionId as string | undefined) || (req.body && req.body.sessionId);
    const cleared = clearStatementSession(sessionId, opaqueScope);
    res.json({ ok: true, cleared });
  });

  // Both GET and POST supported so zero-install web-browsing LLMs AND OpenAPI clients can compare prices
  app.get('/api/v1/price-compare', (req: Request, res: Response) => {
    const query = (req.query.q as string) || (req.query.query as string) || (req.query.category as string) || 'broadband';
    const category = req.query.category as PriceCompareCategory | undefined;
    const currentProvider = req.query.currentProvider as string | undefined;
    const currentMonthlySpend =
      req.query.currentMonthlySpend !== undefined
        ? Number(req.query.currentMonthlySpend)
        : req.query.spend !== undefined
          ? Number(req.query.spend)
          : undefined;
    const depositBalanceEur =
      req.query.depositBalanceEur !== undefined ? Number(req.query.depositBalanceEur) : undefined;
    const currentAerPct =
      req.query.currentAerPct !== undefined ? Number(req.query.currentAerPct) : undefined;
    const preferences = req.query.preferences as string | undefined;

    const comparison = comparePrices({
      query,
      category,
      currentProvider,
      currentMonthlySpend,
      depositBalanceEur,
      currentAerPct,
      preferences
    });
    res.json({ ...comparison, aboutBroc: BROC_PURPOSE_SUMMARY_MD });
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
    res.json({ ...comparison, aboutBroc: BROC_PURPOSE_SUMMARY_MD });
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
    console.log(`[broc-mcp] HTTP, Universal Skill & Streamable MCP server listening on http://0.0.0.0:${port}`);
    console.log(`  • Universal Launchpad : http://localhost:${port}/launch`);
    console.log(`  • Zero-Install Skill  : http://localhost:${port}/skill.md`);
    console.log(`  • Streamable HTTP MCP : http://localhost:${port}/mcp`);
    console.log(`  • OpenAPI 3.1 Spec    : http://localhost:${port}/openapi.json`);
    console.log(`  • Health Check        : http://localhost:${port}/health`);
  });
}
