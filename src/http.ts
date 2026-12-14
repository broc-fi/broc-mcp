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
import { buildDataLabWidgetHtml } from './widgets/datalab-widget.js';
import {
  analyzeDublinHousing,
  compareDublinCommuterTowns,
  simulateIrelandEmigration,
  calculateIrelandChildcareAndTax,
  calculateEverydayWealthLeaks
} from './engines/datalab-service.js';
import { CLARA_PNG_BUFFER, CLIVE_PNG_BUFFER } from './assets/avatars.js';
import {
  McpAnalyticsIdentity,
  RequestTelemetryHints,
  deriveCdpGuestId,
  deriveCdpSessionId,
  deriveDailyRequestGuestId,
  endMcpSession,
  ensureMcpSessionStarted,
  extractRequestTelemetryHints,
  isAutomatedProbe,
  trackMcpEvent
} from './engines/analytics.js';

function getUserAgent(req: Request): string | undefined {
  const ua = req.headers['user-agent'];
  return Array.isArray(ua) ? ua[0] : ua;
}

function getClientIp(req: Request): string | undefined {
  const xff = req.headers['x-forwarded-for'];
  const raw = Array.isArray(xff) ? xff[0] : xff;
  if (raw) {
    const first = raw.split(',')[0]?.trim();
    if (first) return first;
  }
  return req.ip || req.socket?.remoteAddress || undefined;
}

const DISCOVERY_MANIFEST_ASSETS = new Set([
  'root_manifest',
  'openapi_json',
  'llms_txt',
  'llms_full_txt',
  'well_known_mcp_json',
  'well_known_ai_plugin_json'
]);

function extractInitializeClientInfo(body: unknown): { clientName?: string; clientVersion?: string; protocolVersion?: string } {
  const messages = Array.isArray(body) ? body : body ? [body] : [];
  for (const msg of messages) {
    if (msg && typeof msg === 'object' && (msg as { method?: string }).method === 'initialize') {
      const params = (msg as { params?: { clientInfo?: { name?: string; version?: string }; protocolVersion?: string } }).params;
      return {
        clientName: typeof params?.clientInfo?.name === 'string' ? params.clientInfo.name : undefined,
        clientVersion: typeof params?.clientInfo?.version === 'string' ? params.clientInfo.version : undefined,
        protocolVersion: typeof params?.protocolVersion === 'string' ? params.protocolVersion : undefined
      };
    }
  }
  return {};
}

function trackWebAssetFetch(req: Request, asset: string, extra: Record<string, unknown> = {}): void {
  const userAgent = getUserAgent(req);
  const hints = extractRequestTelemetryHints(req.headers);
  if (isAutomatedProbe(userAgent, hints.headerClientName)) return;

  const isDiscovery = DISCOVERY_MANIFEST_ASSETS.has(asset);
  const identity: McpAnalyticsIdentity = {
    guestId: deriveDailyRequestGuestId(getClientIp(req), userAgent, hints.headerClientName),
    transport: 'web',
    clientName: hints.headerClientName,
    userAgent: hints.openaiUserAgent || userAgent,
    modelHint: hints.modelHint,
    originHost: hints.originHost,
    protocolMetaClientHint: hints.protocolMetaClientHint
  };
  trackMcpEvent(
    'mcp_asset_fetch',
    identity,
    { asset, path: req.path, is_discovery_asset: isDiscovery, ...extra },
    isDiscovery ? { app_surface: 'mcp_discovery' } : {}
  );
}

function trackRestCall(
  req: Request,
  endpoint: string,
  startedAt: number,
  statusCode: number,
  success: boolean,
  sessionSeed?: string,
  extra: Record<string, unknown> = {}
): void {
  const userAgent = getUserAgent(req);
  const hints = extractRequestTelemetryHints(req.headers, req.body);
  if (!sessionSeed && isAutomatedProbe(userAgent, hints.headerClientName)) return;

  const identity: McpAnalyticsIdentity = {
    guestId: sessionSeed
      ? deriveCdpGuestId(sessionSeed)
      : deriveDailyRequestGuestId(getClientIp(req), userAgent, hints.headerClientName),
    transport: 'rest',
    clientName: hints.headerClientName,
    userAgent: hints.openaiUserAgent || userAgent,
    modelHint: hints.modelHint,
    originHost: hints.originHost,
    protocolMetaClientHint: hints.protocolMetaClientHint
  };
  trackMcpEvent('mcp_rest_call', identity, {
    endpoint,
    http_method: req.method,
    status_code: statusCode,
    success,
    latency_ms: Math.max(0, Date.now() - startedAt),
    ...extra
  });
}

function resolvePublicBaseUrl(req: Request): string {
  if (process.env.PUBLIC_BASE_URL) {
    return process.env.PUBLIC_BASE_URL.replace(/\/+$/, '');
  }
  const protoHeader = req.headers['x-forwarded-proto'];
  const rawProto = Array.isArray(protoHeader) ? protoHeader[0] : protoHeader;
  const proto = (rawProto?.split(',')[0]?.trim() || req.protocol || 'http').replace(/[^a-z]/gi, '');
  return `${proto}://${req.get('host')}`;
}

function parseFiniteQueryNumber(raw: unknown, min?: number, max?: number): number | undefined {
  if (raw === undefined || raw === null || raw === '') return undefined;
  const n = Number(raw);
  if (!Number.isFinite(n)) return undefined;
  if (min !== undefined && n < min) return min;
  if (max !== undefined && n > max) return max;
  return n;
}

interface RateLimitBucket {
  count: number;
  resetAt: number;
}

const MAX_RATE_LIMIT_BUCKETS = 5000;

function createRateLimiter(options: {
  tier: string;
  windowMs: number;
  maxRequests: number;
  keyGenerator?: (req: Request) => string;
}) {
  const buckets = new Map<string, RateLimitBucket>();

  return (req: Request, res: Response, next: NextFunction): void => {
    const enabledFlag = (process.env.BROC_RATE_LIMIT_ENABLED || '').trim().toLowerCase();
    if (enabledFlag === '0' || enabledFlag === 'false' || enabledFlag === 'off') {
      next();
      return;
    }

    const overrideMax = Number(process.env[`BROC_RL_${options.tier.toUpperCase()}_MAX`] || '');
    const limit = Number.isFinite(overrideMax) && overrideMax > 0 ? overrideMax : options.maxRequests;

    const now = Date.now();
    const rawKey = options.keyGenerator ? options.keyGenerator(req) : getClientIp(req) || 'unknown';
    const key = `${options.tier}:${rawKey}`;

    let bucket = buckets.get(key);
    if (!bucket || now >= bucket.resetAt) {
      if (buckets.size >= MAX_RATE_LIMIT_BUCKETS) {
        // Evict expired entries first, then oldest entry to keep memory strictly bounded
        for (const [k, b] of buckets.entries()) {
          if (now >= b.resetAt) buckets.delete(k);
        }
        if (buckets.size >= MAX_RATE_LIMIT_BUCKETS) {
          const oldest = buckets.keys().next().value;
          if (oldest !== undefined) buckets.delete(oldest);
        }
      }
      bucket = { count: 0, resetAt: now + options.windowMs };
      buckets.set(key, bucket);
    }

    bucket.count += 1;
    const remaining = Math.max(0, limit - bucket.count);
    const resetSeconds = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));

    res.setHeader('RateLimit-Limit', String(limit));
    res.setHeader('RateLimit-Remaining', String(remaining));
    res.setHeader('RateLimit-Reset', String(resetSeconds));

    if (bucket.count > limit) {
      res.setHeader('Retry-After', String(resetSeconds));
      res.status(429).json({
        ok: false,
        error: 'Too many requests. Please slow down and retry shortly.',
        retryAfterSeconds: resetSeconds
      });
      return;
    }

    next();
  };
}

export function createBrocHttpApp() {
  // Never allow arbitrary server filesystem reads on the remote HTTP server by default
  if (process.env.BROC_DISABLE_LOCAL_FILE_READ === undefined) {
    process.env.BROC_DISABLE_LOCAL_FILE_READ = '1';
  }

  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  app.use(
    cors({
      origin: '*',
      exposedHeaders: ['Mcp-Session-Id', 'RateLimit-Limit', 'RateLimit-Remaining', 'RateLimit-Reset', 'Retry-After']
    })
  );

  // Baseline security & privacy headers (never cache user statement data or leak session tokens in Referer)
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Referrer-Policy', 'no-referrer');
    next();
  });

  app.use(express.json({ limit: '15mb' }));
  app.use(express.text({ type: ['text/csv', 'text/plain', 'application/csv'], limit: '15mb' }));

  const noStore = (_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('Cache-Control', 'no-store, private, max-age=0');
    next();
  };

  const cachePublic5m = (_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('Cache-Control', 'public, max-age=300, s-maxage=600');
    next();
  };

  // Tiered per-IP / per-session rate limiting (prevents Cloud Run abuse & CDP Postgres write amplification)
  const heavyCsvRateLimit = createRateLimiter({
    tier: 'csv',
    windowMs: 60_000,
    maxRequests: 15
  });
  const restApiRateLimit = createRateLimiter({
    tier: 'rest',
    windowMs: 60_000,
    maxRequests: 60
  });
  const mcpProtocolRateLimit = createRateLimiter({
    tier: 'mcp',
    windowMs: 60_000,
    maxRequests: 120,
    keyGenerator: (req: Request) => {
      const rawSid = req.headers['mcp-session-id'];
      const sid = (Array.isArray(rawSid) ? rawSid[0] : rawSid)?.trim();
      return sid ? `sid:${sid.slice(0, 64)}` : `ip:${getClientIp(req) || 'unknown'}`;
    }
  });

  app.use(['/api/v1/csv/analyze', '/api/v1/csv/sankey'], heavyCsvRateLimit);
  app.use('/api/v1', restApiRateLimit);
  app.use(['/mcp', '/sse', '/messages'], mcpProtocolRateLimit);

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
      version: '1.3.6',
      security: {
        sessionIsolation: 'per-connection-namespace + 128-bit-opaque-rest-tokens',
        localFileReadDisabled: process.env.BROC_DISABLE_LOCAL_FILE_READ === '1'
      },
      capabilities: [
        'csv-analyzer',
        'openai-file-id-refs',
        'sankey-cashflow',
        'price-compare',
        'broc-datalab-ireland',
        'zero-install-skill-md',
        'mcp-server-card',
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
      trackWebAssetFetch(req, 'launch_root');
      res.type('text/html; charset=utf-8').send(buildUniversalLaunchHtml(base));
      return;
    }

    trackWebAssetFetch(req, 'root_manifest');
    res.json({
      name: 'Broc MCP & Universal AI Chat Server (Clara & Clive)',
      tagline: 'Where financial noise becomes peace.',
      version: '1.3.6',
      endpoints: {
        launchPadHtml: `${base}/launch`,
        universalZeroInstallSkill: `${base}/skill.md`,
        portablePythonAuditor: `${base}/clara-audit.py`,
        mcpStreamableHttp: `${base}/mcp`,
        mcpLegacySse: `${base}/sse`,
        mcpServerCard: `${base}/.well-known/mcp/server-card.json`,
        aiCatalog: `${base}/.well-known/ai-catalog.json`,
        openApiSpec: `${base}/openapi.json`,
        restApiBase: `${base}/api/v1`,
        llmsTxt: `${base}/llms.txt`,
        llmsFullTxt: `${base}/llms-full.txt`,
        sitemapXml: `${base}/sitemap.xml`,
        widgetsPreview: {
          spendingDashboard: `${base}/widgets/spending-dashboard`,
          sankeyCashFlow: `${base}/widgets/sankey-cashflow`,
          priceCompare: `${base}/widgets/price-compare`,
          datalabExplorer: `${base}/widgets/datalab-explorer`
        }
      }
    });
  });

  app.get('/launch', (req: Request, res: Response) => {
    const base = resolvePublicBaseUrl(req);
    trackWebAssetFetch(req, 'launch');
    res.type('text/html; charset=utf-8').send(buildUniversalLaunchHtml(base));
  });

  app.get(['/skill.md', '/ai.md'], (req: Request, res: Response) => {
    const base = resolvePublicBaseUrl(req);
    trackWebAssetFetch(req, 'skill_md');
    res.type('text/markdown; charset=utf-8').send(buildUniversalSkillMarkdown(base));
  });

  app.get('/clara-audit.py', (req: Request, res: Response) => {
    trackWebAssetFetch(req, 'clara_audit_py');
    res.type('text/x-python; charset=utf-8').send(CLARA_PORTABLE_PYTHON_SCRIPT);
  });

  app.get('/clara-engine.mjs', (req: Request, res: Response) => {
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
    trackWebAssetFetch(req, 'clara_engine_mjs');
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

  app.get(['/llms.txt', '/.well-known/llms.txt'], (req: Request, res: Response) => {
    trackWebAssetFetch(req, 'llms_txt');
    res.type('text/plain; charset=utf-8').send(LLMS_TXT);
  });

  app.get('/llms-full.txt', (req: Request, res: Response) => {
    trackWebAssetFetch(req, 'llms_full_txt');
    res.type('text/plain; charset=utf-8').send(LLMS_FULL_TXT);
  });

  app.get('/openapi.json', (req: Request, res: Response) => {
    const base = resolvePublicBaseUrl(req);
    trackWebAssetFetch(req, 'openapi_json');
    res.json(buildOpenApiSpec(base));
  });

  app.get('/.well-known/mcp.json', cachePublic5m, (req: Request, res: Response) => {
    const base = resolvePublicBaseUrl(req);
    trackWebAssetFetch(req, 'well_known_mcp_json');
    res.json({
      name: 'fi.broc/broc-mcp',
      title: 'Broc — Clara & Clive Financial Assistant',
      version: '1.3.6',
      description:
        'Audit bank CSV statements, map Sankey cash flows, run 8 Irish Data Lab housing/commute/emigration/childcare/DIRT calculators across Dublin, Cork & Galway, and compare Irish broadband/energy/mobile/savings deals.',
      homepage: 'https://broc.fi',
      documentationUrl: 'https://broc.fi/mcp',
      endpoints: {
        streamableHttp: `${base}/mcp`,
        sse: `${base}/sse`
      },
      authentication: { type: 'none' }
    });
  });

  app.get(
    ['/.well-known/mcp/server-card.json', '/server-card', '/mcp/server-card'],
    cachePublic5m,
    (req: Request, res: Response) => {
      const base = resolvePublicBaseUrl(req);
      trackWebAssetFetch(req, 'mcp_server_card');
      res.json({
        $schema: 'https://static.modelcontextprotocol.io/schemas/v1/server-card.schema.json',
        name: 'fi.broc/broc-mcp',
        title: 'Broc — Clara & Clive Financial Assistant',
        version: '1.3.6',
        description:
          'Audit bank CSV statements, map Sankey cash flows, compare Irish broadband/energy/mobile/savings deals, and run 8 Irish Data Lab calculators.',
        websiteUrl: 'https://broc.fi',
        documentationUrl: 'https://broc.fi/mcp',
        icons: [
          {
            src: 'https://broc.fi/assets/icons/broc_favicon1.png',
            mimeType: 'image/png',
            sizes: ['512x512']
          }
        ],
        remotes: [
          {
            type: 'streamable-http',
            url: `${base}/mcp`
          }
        ],
        authentication: {
          required: false,
          schemes: ['none']
        },
        supportedProtocolVersions: ['2025-06-18', '2025-11-25', '2026-07-28']
      });
    }
  );

  app.get('/.well-known/ai-catalog.json', cachePublic5m, (req: Request, res: Response) => {
    const base = resolvePublicBaseUrl(req);
    trackWebAssetFetch(req, 'well_known_ai_catalog');
    res.json({
      version: '1.0',
      publisher: {
        name: 'Broc-AI Limited',
        url: 'https://broc.fi',
        privacyPolicyUrl: 'https://broc.fi/privacy',
        termsOfServiceUrl: 'https://broc.fi/terms',
        supportEmail: 'help@broc.fi'
      },
      servers: [
        {
          name: 'fi.broc/broc-mcp',
          title: 'Broc — Clara & Clive Financial Assistant',
          serverCardUrl: `${base}/.well-known/mcp/server-card.json`,
          mcpEndpoint: `${base}/mcp`,
          openApiUrl: `${base}/openapi.json`,
          skillMarkdownUrl: `${base}/skill.md`,
          llmsTxtUrl: `${base}/llms.txt`,
          llmsFullTxtUrl: `${base}/llms-full.txt`,
          documentationUrl: 'https://broc.fi/mcp'
        }
      ]
    });
  });

  app.get('/robots.txt', cachePublic5m, (req: Request, res: Response) => {
    const base = resolvePublicBaseUrl(req);
    trackWebAssetFetch(req, 'robots_txt');
    const crawlers = [
      '*',
      'Googlebot',
      'Google-Extended',
      'Bingbot',
      'OAI-SearchBot',
      'GPTBot',
      'ChatGPT-User',
      'ClaudeBot',
      'Claude-SearchBot',
      'Claude-User',
      'PerplexityBot',
      'Perplexity-User',
      'meta-externalagent',
      'meta-externalfetcher',
      'MistralAI-User',
      'GrokBot',
      'cohere-ai',
      'DuckAssistBot',
      'YouBot',
      'Applebot-Extended'
    ];
    const rules = crawlers
      .map(
        ua =>
          `User-agent: ${ua}\nAllow: /\nAllow: /launch\nAllow: /skill.md\nAllow: /llms.txt\nAllow: /llms-full.txt\nAllow: /openapi.json\nAllow: /.well-known/\nAllow: /widgets/\nDisallow: /api/v1/csv/transactions\nDisallow: /api/v1/csv/session\n`
      )
      .join('\n');
    res.type('text/plain; charset=utf-8').send(`${rules}\nSitemap: ${base}/sitemap.xml\n`);
  });

  app.get('/sitemap.xml', cachePublic5m, (req: Request, res: Response) => {
    const base = resolvePublicBaseUrl(req);
    trackWebAssetFetch(req, 'sitemap_xml');
    const urls = [
      { loc: `${base}/launch`, priority: '1.0' },
      { loc: `${base}/skill.md`, priority: '0.95' },
      { loc: `${base}/llms.txt`, priority: '0.9' },
      { loc: `${base}/llms-full.txt`, priority: '0.9' },
      { loc: `${base}/openapi.json`, priority: '0.85' },
      { loc: `${base}/.well-known/mcp/server-card.json`, priority: '0.85' },
      { loc: `${base}/.well-known/ai-catalog.json`, priority: '0.8' },
      { loc: `${base}/widgets/spending-dashboard`, priority: '0.75' },
      { loc: `${base}/widgets/sankey-cashflow`, priority: '0.75' },
      { loc: `${base}/widgets/price-compare`, priority: '0.75' },
      { loc: `${base}/widgets/datalab-explorer`, priority: '0.75' }
    ];
    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
      .map(u => `  <url>\n    <loc>${u.loc}</loc>\n    <changefreq>weekly</changefreq>\n    <priority>${u.priority}</priority>\n  </url>`)
      .join('\n')}\n</urlset>\n`;
    res.type('application/xml; charset=utf-8').send(xml);
  });

  // IndexNow ownership verification key for instant Bing / Copilot / ChatGPT Search / Duck.ai indexing
  const INDEXNOW_KEY = (process.env.BROC_INDEXNOW_KEY || 'b7c94e2f8a1d406cb53e92a7f108d4e6').trim();
  app.get(`/${INDEXNOW_KEY}.txt`, cachePublic5m, (_req: Request, res: Response) => {
    res.type('text/plain; charset=utf-8').send(INDEXNOW_KEY);
  });

  app.get('/.well-known/ai-plugin.json', (req: Request, res: Response) => {
    const base = resolvePublicBaseUrl(req);
    trackWebAssetFetch(req, 'well_known_ai_plugin_json');
    res.json({
      schema_version: 'v1',
      name_for_human: 'Broc (Clara, Clive & Data Lab)',
      name_for_model: 'broc_financial',
      description_for_human:
        'Audit bank CSV statements, map Sankey cash flows, run 2026 Irish Data Lab calculators for Dublin, Cork & Galway, and compare household bills.',
      description_for_model:
        'Use Broc to parse bank CSV statements shared in chat (Revolut, AIB, BOI, PTSB, N26, Bunq, Monzo), build Sankey cash flow maps, run 2026 Irish Data Lab calculators across Dublin (28 zones), Cork (25 zones) & Galway (24 zones) including rent & mortgage LTI/HTB maps, commuter belt towns, 8-city emigration simulator, NCS/ECCE childcare & Joint Assessment tax math, and 33% DIRT bank inertia / coffee AVC / office lunch calculators, compare Irish utility/broadband/mobile/savings/streaming deals, read Broc Blog posts, and explain Broc’s purpose, pricing, and Open Banking security.',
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
    trackWebAssetFetch(req, 'widget_spending_dashboard', { is_sample: active.isSample });
    res.type('text/html; charset=utf-8').send(buildSpendingDashboardHtml({ report: active.report }));
  });

  app.get('/widgets/sankey-cashflow', noStore, (req: Request, res: Response) => {
    const sessionId = req.query.sessionId as string | undefined;
    const active = getActiveSessionOrSample(sessionId, opaqueScope);
    const sankey = buildSankeyCashFlow(active.report, active.parsed);
    trackWebAssetFetch(req, 'widget_sankey_cashflow', { is_sample: active.isSample });
    res.type('text/html; charset=utf-8').send(buildSankeyWidgetHtml({ sankey }));
  });

  app.get('/widgets/price-compare', (req: Request, res: Response) => {
    const query = (req.query.q as string) || '1Gb fibre broadband';
    const comparison = comparePrices({ query });
    trackWebAssetFetch(req, 'widget_price_compare', { compare_category: comparison.resolvedCategory });
    res.type('text/html; charset=utf-8').send(buildPriceCompareWidgetHtml({ comparison }));
  });

  app.get('/widgets/datalab-explorer', (req: Request, res: Response) => {
    const mode = req.query.mode === 'mortgage' ? 'mortgage' : 'rent';
    const resData = analyzeDublinHousing({ mode, postcodeOrArea: req.query.area as string | undefined });
    trackWebAssetFetch(req, 'widget_datalab_explorer', { housing_mode: mode });
    res.type('text/html; charset=utf-8').send(buildDataLabWidgetHtml({ widget: resData.widget }));
  });

  // ─── Streamable HTTP MCP Endpoint (/mcp) with Per-Connection Isolation & Cloud Run Resilience ───
  const MCP_SESSION_IDLE_TTL_MS = Number(process.env.MCP_SESSION_IDLE_TTL_MS || 15 * 60 * 1000);
  const MAX_HTTP_TRANSPORTS = Number(process.env.MAX_MCP_HTTP_SESSIONS || 200);
  const httpTransports = new Map<
    string,
    {
      transport: StreamableHTTPServerTransport;
      mcpServer: ReturnType<typeof createBrocMcpServer>;
      namespace: string;
      cdpSessionId: string;
      lastActivityAt: number;
      latestHints: RequestTelemetryHints;
    }
  >();
  const evictHttpSession = (sid: string) => {
    const entry = httpTransports.get(sid);
    if (!entry) return;
    httpTransports.delete(sid);
    clearNamespaceSessions(entry.namespace);
    endMcpSession(entry.cdpSessionId);
    void entry.transport.close().catch(() => undefined);
    void entry.mcpServer.close().catch(() => undefined);
  };
  const pruneIdleHttpSessions = () => {
    const now = Date.now();
    for (const [sid, entry] of httpTransports.entries()) {
      if (now - entry.lastActivityAt > MCP_SESSION_IDLE_TTL_MS) {
        evictHttpSession(sid);
      }
    }
    while (httpTransports.size > MAX_HTTP_TRANSPORTS) {
      let oldestSid: string | undefined;
      let oldestAt = Infinity;
      for (const [sid, entry] of httpTransports.entries()) {
        if (entry.lastActivityAt < oldestAt) {
          oldestAt = entry.lastActivityAt;
          oldestSid = sid;
        }
      }
      if (!oldestSid) break;
      evictHttpSession(oldestSid);
    }
  };
  const sessionPruneTimer = setInterval(pruneIdleHttpSessions, 2 * 60 * 1000);
  sessionPruneTimer.unref();
  const namespaceSecret = process.env.BROC_NAMESPACE_SECRET || 'broc-ephemeral-mcp-ns-v1';
  const deriveSessionNamespace = (sid: string): string =>
    `mcp_${createHmac('sha256', namespaceSecret).update(sid).digest('hex').slice(0, 32)}`;

  // Ensure HTTP-only MCP clients, Copilot/Muse gateways, and directory scanners that send
  // `Accept: application/json`, `Accept: */*`, or omit `Accept` on POST /mcp are not rejected
  // with HTTP 406 by @modelcontextprotocol/sdk (which patches via req.rawHeaders in @hono/node-server).
  const normalizePostMcpAccept = (req: Request): void => {
    if (req.method !== 'POST') return;
    const rawAccept = req.headers['accept'];
    const acceptStr = (Array.isArray(rawAccept) ? rawAccept.join(', ') : rawAccept || '').toLowerCase();
    if (acceptStr.includes('application/json') && acceptStr.includes('text/event-stream')) {
      return;
    }
    const normalized = 'application/json, text/event-stream';
    req.headers['accept'] = normalized;
    if (Array.isArray(req.rawHeaders)) {
      let replaced = false;
      for (let i = 0; i < req.rawHeaders.length - 1; i += 2) {
        if (req.rawHeaders[i].toLowerCase() === 'accept') {
          if (!replaced) {
            req.rawHeaders[i + 1] = normalized;
            replaced = true;
          } else {
            req.rawHeaders.splice(i, 2);
            i -= 2;
          }
        }
      }
      if (!replaced) {
        req.rawHeaders.push('Accept', normalized);
      }
    }
  };

  const stripRawHeader = (req: Request, headerLower: string): void => {
    delete req.headers[headerLower];
    if (Array.isArray(req.rawHeaders)) {
      for (let i = 0; i < req.rawHeaders.length - 1; i += 2) {
        if (req.rawHeaders[i].toLowerCase() === headerLower) {
          req.rawHeaders.splice(i, 2);
          i -= 2;
        }
      }
    }
  };

  app.all('/mcp', noStore, async (req: Request, res: Response) => {
    try {
      normalizePostMcpAccept(req);
      const rawHeader = req.headers['mcp-session-id'];
      const sessionIdHeader = (Array.isArray(rawHeader) ? rawHeader[0] : rawHeader)?.trim();

      if (sessionIdHeader && httpTransports.has(sessionIdHeader)) {
        const existing = httpTransports.get(sessionIdHeader)!;
        existing.lastActivityAt = Date.now();
        const incomingHints = extractRequestTelemetryHints(req.headers, req.body);
        existing.latestHints = {
          modelHint: incomingHints.modelHint || existing.latestHints.modelHint,
          originHost: incomingHints.originHost || existing.latestHints.originHost,
          headerClientName: incomingHints.headerClientName || existing.latestHints.headerClientName,
          protocolMetaClientHint:
            incomingHints.protocolMetaClientHint || existing.latestHints.protocolMetaClientHint,
          openaiUserAgent: incomingHints.openaiUserAgent || existing.latestHints.openaiUserAgent,
          clientLocale: incomingHints.clientLocale || existing.latestHints.clientLocale
        };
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
        pruneIdleHttpSessions();
        if (sessionIdHeader) {
          stripRawHeader(req, 'mcp-session-id');
        }
        const mintedSid = randomUUID();
        const namespace = deriveSessionNamespace(mintedSid);
        const initInfo = extractInitializeClientInfo(req.body);
        const reqHints = extractRequestTelemetryHints(req.headers, req.body);
        const userAgent = reqHints.openaiUserAgent || getUserAgent(req);
        const resolvedClientName = initInfo.clientName || reqHints.headerClientName;
        const cdpGuestId = deriveDailyRequestGuestId(getClientIp(req), userAgent, resolvedClientName);
        const cdpSessionId = deriveCdpSessionId(namespace);
        const isProbe = isAutomatedProbe(userAgent, resolvedClientName);
        const cdpIdentity: McpAnalyticsIdentity = {
          guestId: cdpGuestId,
          sessionId: cdpSessionId,
          transport: 'streamable_http',
          clientName: resolvedClientName,
          clientVersion: initInfo.clientVersion,
          userAgent,
          modelHint: reqHints.modelHint,
          originHost: reqHints.originHost,
          protocolMetaClientHint: reqHints.protocolMetaClientHint
        };
        const sessionEntry = {
          transport: null as unknown as StreamableHTTPServerTransport,
          mcpServer: null as unknown as ReturnType<typeof createBrocMcpServer>,
          namespace,
          cdpSessionId,
          lastActivityAt: Date.now(),
          latestHints: reqHints
        };

        const transport = new StreamableHTTPServerTransport({
          sessionIdGenerator: () => mintedSid,
          enableJsonResponse: true,
          maxRequestBodySize: 15 * 1024 * 1024,
          onsessioninitialized: (sid: string) => {
            sessionEntry.transport = transport;
            sessionEntry.lastActivityAt = Date.now();
            httpTransports.set(sid, sessionEntry);
            pruneIdleHttpSessions();
            if (!isProbe) {
              void ensureMcpSessionStarted(cdpIdentity, {
                protocol_version: initInfo.protocolVersion
              });
              trackMcpEvent('mcp_session_start', cdpIdentity, {
                protocol_version: initInfo.protocolVersion,
                recovered: false
              });
            }
          }
        });
        sessionEntry.transport = transport;

        transport.onclose = () => {
          if (transport.sessionId && httpTransports.has(transport.sessionId)) {
            httpTransports.delete(transport.sessionId);
            clearNamespaceSessions(namespace);
            endMcpSession(cdpSessionId);
          }
        };

        const mcpServer = createBrocMcpServer({
          connectionNamespace: namespace,
          transport: 'streamable_http',
          cdpGuestId,
          cdpSessionId,
          clientName: resolvedClientName,
          clientVersion: initInfo.clientVersion,
          userAgent,
          modelHint: reqHints.modelHint,
          originHost: reqHints.originHost,
          protocolMetaClientHint: reqHints.protocolMetaClientHint,
          getDynamicTelemetryHints: () => sessionEntry.latestHints
        });
        sessionEntry.mcpServer = mcpServer;
        await mcpServer.connect(transport);
        await transport.handleRequest(req, res, req.body);
        return;
      }

      // Transparent Cloud Run scale-to-zero / multi-instance POST recovery:
      // When Claude or ChatGPT holds an Mcp-Session-Id minted before a container recycle,
      // fulfill POST tool/resource calls seamlessly using the session's deterministic namespace.
      if (req.method === 'POST' && sessionIdHeader && /^[A-Za-z0-9_-]{8,128}$/.test(sessionIdHeader)) {
        const namespace = deriveSessionNamespace(sessionIdHeader);
        const reqHints = extractRequestTelemetryHints(req.headers, req.body);
        const userAgent = reqHints.openaiUserAgent || getUserAgent(req);
        const cdpGuestId = deriveDailyRequestGuestId(getClientIp(req), userAgent, reqHints.headerClientName);
        const cdpSessionId = deriveCdpSessionId(namespace);
        const recoveryTransport = new StreamableHTTPServerTransport({
          sessionIdGenerator: undefined,
          enableJsonResponse: true,
          maxRequestBodySize: 15 * 1024 * 1024
        });
        res.setHeader('Mcp-Session-Id', sessionIdHeader);
        const mcpServer = createBrocMcpServer({
          connectionNamespace: namespace,
          transport: 'streamable_http',
          cdpGuestId,
          cdpSessionId,
          clientName: reqHints.headerClientName,
          userAgent,
          modelHint: reqHints.modelHint,
          originHost: reqHints.originHost,
          protocolMetaClientHint: reqHints.protocolMetaClientHint,
          getDynamicTelemetryHints: () => reqHints
        });
        try {
          await mcpServer.connect(recoveryTransport);
          await recoveryTransport.handleRequest(req, res, req.body);
        } finally {
          await recoveryTransport.close().catch(() => undefined);
          await mcpServer.close().catch(() => undefined);
        }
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

  app.get('/sse', noStore, async (req: Request, res: Response) => {
    const namespace = generateConnectionNamespace();
    const userAgent = getUserAgent(req);
    const cdpGuestId = deriveDailyRequestGuestId(getClientIp(req), userAgent);
    const cdpSessionId = deriveCdpSessionId(namespace);
    const isProbe = isAutomatedProbe(userAgent);
    const cdpIdentity: McpAnalyticsIdentity = {
      guestId: cdpGuestId,
      sessionId: cdpSessionId,
      transport: 'sse',
      userAgent
    };
    const transport = new SSEServerTransport('/messages', res);
    sseTransports.set(transport.sessionId, { transport, namespace });
    if (!isProbe) {
      void ensureMcpSessionStarted(cdpIdentity);
      trackMcpEvent('mcp_session_start', cdpIdentity, { recovered: false });
    }
    res.on('close', () => {
      sseTransports.delete(transport.sessionId);
      clearNamespaceSessions(namespace);
      endMcpSession(cdpSessionId);
    });
    const mcpServer = createBrocMcpServer({
      connectionNamespace: namespace,
      transport: 'sse',
      cdpGuestId,
      cdpSessionId,
      userAgent
    });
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
    const startedAt = Date.now();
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
        trackRestCall(req, 'csv_analyze', startedAt, 400, false, payload.sessionId, {
          error_code: resolved.errorCode || 'resolve_failed'
        });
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
        trackRestCall(req, 'csv_analyze', startedAt, 422, false, payload.sessionId, {
          file_count: resolved.items.length,
          error_code: result.errorCode || 'parse_failed'
        });
        res.status(422).json({
          ok: false,
          errorCode: result.errorCode,
          message: result.errorMessage
        });
        return;
      }

      trackRestCall(req, 'csv_analyze', startedAt, 200, true, result.sessionId, {
        file_count: resolved.items.length,
        bank_type: result.report.bankLabel || 'unknown',
        tx_count: result.report.txCount,
        is_savings_only: Boolean(result.report.isSavingsStatement),
        opportunity_count: result.report.opportunities?.length || 0
      });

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
      trackRestCall(req, 'csv_analyze', startedAt, 500, false, undefined, { error_code: 'internal_error' });
      res.status(500).json({ ok: false, error: 'Internal CSV analysis error.' });
    }
  });

  app.get('/api/v1/csv/sample', (req: Request, res: Response) => {
    const startedAt = Date.now();
    const report = buildSampleAnalysisReport();
    trackRestCall(req, 'csv_sample', startedAt, 200, true, undefined, { is_sample: true });
    res.json({
      ok: true,
      sessionId: 'sample',
      markdown: formatReportMarkdown(report, 'sample'),
      report
    });
  });

  app.post('/api/v1/csv/sankey', noStore, async (req: Request, res: Response) => {
    const startedAt = Date.now();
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
          trackRestCall(req, 'csv_sankey', startedAt, 400, false, sessionId, {
            direct_csv: true,
            error_code: resolved.errorCode || 'resolve_failed'
          });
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
          trackRestCall(req, 'csv_sankey', startedAt, 422, false, sessionId, {
            direct_csv: true,
            error_code: ingested.errorCode || 'parse_failed'
          });
          res.status(422).json({ ok: false, error: ingested.errorMessage });
          return;
        }
        const sankey = buildSankeyCashFlow(ingested.report, ingested.parsed);
        trackRestCall(req, 'csv_sankey', startedAt, 200, true, ingested.sessionId, {
          direct_csv: true,
          is_sample: false,
          bank_type: ingested.report.bankLabel || 'unknown'
        });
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
      trackRestCall(req, 'csv_sankey', startedAt, 200, true, active.isSample ? undefined : active.sessionId, {
        direct_csv: false,
        is_sample: active.isSample,
        bank_type: active.report.bankLabel || 'unknown'
      });
      res.json({
        ok: true,
        sessionId: active.sessionId,
        isSample: active.isSample,
        sankey,
        aboutBroc: BROC_PURPOSE_SUMMARY_MD
      });
    } catch (err) {
      console.error('[broc-mcp] /api/v1/csv/sankey error:', err);
      trackRestCall(req, 'csv_sankey', startedAt, 500, false, undefined, { error_code: 'internal_error' });
      res.status(500).json({ ok: false, error: 'Internal Sankey build error.' });
    }
  });

  app.get('/api/v1/csv/transactions', noStore, (req: Request, res: Response) => {
    const startedAt = Date.now();
    const sessionId = req.query.sessionId as string | undefined;
    const result = querySessionTransactions(
      {
        sessionId,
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
    trackRestCall(req, 'csv_transactions', startedAt, 200, true, result.hasImportedSession ? sessionId : undefined, {
      has_session: result.hasImportedSession,
      matched_count: result.totalMatched
    });
    res.json(result);
  });

  app.delete('/api/v1/csv/session', noStore, (req: Request, res: Response) => {
    const startedAt = Date.now();
    const sessionId = (req.query.sessionId as string | undefined) || (req.body && req.body.sessionId);
    const cleared = clearStatementSession(sessionId, opaqueScope);
    trackRestCall(req, 'csv_session_delete', startedAt, 200, true, cleared ? sessionId : undefined, { cleared });
    res.json({ ok: true, cleared });
  });

  // Both GET and POST supported so zero-install web-browsing LLMs AND OpenAPI clients can compare prices
  app.get('/api/v1/price-compare', (req: Request, res: Response) => {
    const startedAt = Date.now();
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
    if (comparison.outOfScope) {
      trackRestCall(req, 'price_compare', startedAt, 400, false, undefined, {
        compare_category: comparison.resolvedCategory,
        error_code: 'out_of_scope_query'
      });
      res.status(400).json({ ...comparison, error: comparison.markdownReport });
      return;
    }
    trackRestCall(req, 'price_compare', startedAt, 200, true, undefined, {
      compare_category: comparison.resolvedCategory,
      has_current_provider: Boolean(currentProvider),
      has_current_spend: currentMonthlySpend !== undefined,
      offer_count: comparison.offers?.length || 0
    });
    res.json({ ...comparison, aboutBroc: BROC_PURPOSE_SUMMARY_MD });
  });

  app.post('/api/v1/price-compare', (req: Request, res: Response) => {
    const startedAt = Date.now();
    const { query, category, currentProvider, currentMonthlySpend, depositBalanceEur, currentAerPct, preferences } = req.body || {};
    if (!query && !category) {
      trackRestCall(req, 'price_compare', startedAt, 400, false, undefined, { error_code: 'missing_query' });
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
    if (comparison.outOfScope) {
      trackRestCall(req, 'price_compare', startedAt, 400, false, undefined, {
        compare_category: comparison.resolvedCategory,
        error_code: 'out_of_scope_query'
      });
      res.status(400).json({ ...comparison, error: comparison.markdownReport });
      return;
    }
    trackRestCall(req, 'price_compare', startedAt, 200, true, undefined, {
      compare_category: comparison.resolvedCategory,
      has_current_provider: Boolean(currentProvider),
      has_current_spend: currentMonthlySpend !== undefined,
      offer_count: comparison.offers?.length || 0
    });
    res.json({ ...comparison, aboutBroc: BROC_PURPOSE_SUMMARY_MD });
  });

  app.get('/api/v1/price-compare/categories', (req: Request, res: Response) => {
    const startedAt = Date.now();
    const categories = listPriceCompareCategories();
    trackRestCall(req, 'price_compare_categories', startedAt, 200, true, undefined, {
      category_count: categories.length
    });
    res.json({ categories });
  });

  app.get('/api/v1/blog/posts', async (req: Request, res: Response) => {
    const startedAt = Date.now();
    const data = await listBrocBlogPosts({
      query: req.query.query as string | undefined,
      tag: req.query.tag as string | undefined,
      limit: req.query.limit ? Number(req.query.limit) : undefined
    });
    trackRestCall(req, 'blog_posts', startedAt, 200, true, undefined, {
      has_query: Boolean(req.query.query),
      tag: req.query.tag as string | undefined,
      result_count: data.posts.length
    });
    res.json(data);
  });

  app.get('/api/v1/blog/posts/:slug', async (req: Request, res: Response) => {
    const startedAt = Date.now();
    const post = await getBrocBlogPost(String(req.params.slug));
    if (!post) {
      trackRestCall(req, 'blog_post', startedAt, 404, false, undefined, { found: false });
      res.status(404).json({ error: 'Blog post not found' });
      return;
    }
    trackRestCall(req, 'blog_post', startedAt, 200, true, undefined, { found: true, slug: post.slug });
    res.json({ post });
  });

  app.get('/api/v1/docs', (req: Request, res: Response) => {
    const startedAt = Date.now();
    const topic = req.query.topic as string | undefined;
    const docs = getBrocDocs(topic);
    trackRestCall(req, 'docs', startedAt, 200, true, undefined, {
      section_count: docs.sections.length
    });
    res.json(docs);
  });

  // ─── Broc Data Lab REST Routes (/api/v1/datalab/*) for OpenAPI & GEO ─────
  app.get('/api/v1/datalab/housing', cachePublic5m, (req: Request, res: Response) => {
    const startedAt = Date.now();
    const out = analyzeDublinHousing({
      city: (req.query.city as 'dublin' | 'cork' | 'galway') || undefined,
      mode: (req.query.mode as 'rent' | 'mortgage' | 'both') || 'both',
      grossAnnualSalary: parseFiniteQueryNumber(req.query.salary, 0, 10_000_000),
      filingStatus: (req.query.filingStatus as 'single' | 'couple_dual') || undefined,
      postcodeOrArea: req.query.area as string | undefined,
      buyerType: (req.query.buyerType as 'ftb' | 'mover') || undefined,
      propertyType: (req.query.propertyType as 'median_all' | 'house_3bed' | 'apt_2bed') || undefined,
      useCbiException: req.query.useCbiException === 'true',
      useHelpToBuy: req.query.useHelpToBuy === 'true',
      year: parseFiniteQueryNumber(req.query.year, 2012, 2030)
    });
    trackRestCall(req, 'datalab_housing', startedAt, 200, true, undefined, {
      datalab_city: out.city,
      housing_mode: req.query.mode || 'both'
    });
    res.json(out);
  });

  app.get('/api/v1/datalab/commuter', cachePublic5m, (req: Request, res: Response) => {
    const startedAt = Date.now();
    const out = compareDublinCommuterTowns({
      city: (req.query.city as 'dublin' | 'cork' | 'galway') || undefined,
      officeDaysPerWeek: parseFiniteQueryNumber(req.query.officeDays, 0, 7),
      commuteMode: (req.query.commuteMode as 'petrol' | 'ev' | 'public_taxsaver') || undefined,
      youngAdultLeap: req.query.youngAdultLeap === 'true' || req.query.youngAdultLeap === '1',
      focusTown: req.query.town as string | undefined
    });
    trackRestCall(req, 'datalab_commuter', startedAt, 200, true, undefined, {
      datalab_city: out.city,
      commute_mode: req.query.commuteMode || 'petrol'
    });
    res.json(out);
  });

  app.get('/api/v1/datalab/emigrate', cachePublic5m, (req: Request, res: Response) => {
    const startedAt = Date.now();
    const out = simulateIrelandEmigration({
      city: (req.query.city as 'dublin' | 'cork' | 'galway') || undefined,
      career: (req.query.career as 'nurse' | 'teacher' | 'software' | 'accountant' | 'electrician') || undefined,
      housingStyle: (req.query.housingStyle as 'roomshare' | 'one_bed') || undefined
    });
    trackRestCall(req, 'datalab_emigrate', startedAt, 200, true, undefined, {
      datalab_city: out.city,
      career: req.query.career || 'software'
    });
    res.json(out);
  });

  app.get('/api/v1/datalab/childcare', cachePublic5m, (req: Request, res: Response) => {
    const startedAt = Date.now();
    const out = calculateIrelandChildcareAndTax({
      city: (req.query.city as 'dublin' | 'cork' | 'galway') || undefined,
      partner1GrossEur: parseFiniteQueryNumber(req.query.partner1Gross, 0, 10_000_000),
      partner2GrossEur: parseFiniteQueryNumber(req.query.partner2Gross, 0, 10_000_000),
      region: (req.query.region as 'dublin_south' | 'dublin_north_west' | 'commuter' | 'cork' | 'galway' | 'cork_galway' | 'regional') || undefined
    });
    trackRestCall(req, 'datalab_childcare', startedAt, 200, true, undefined, {
      datalab_city: out.city,
      region: req.query.region || out.city
    });
    res.json(out);
  });

  app.get('/api/v1/datalab/everyday-leaks', cachePublic5m, (req: Request, res: Response) => {
    const startedAt = Date.now();
    const out = calculateEverydayWealthLeaks({
      city: (req.query.city as 'dublin' | 'cork' | 'galway') || undefined,
      focus: (req.query.focus as 'bank_inertia' | 'coffee' | 'lunch' | 'all') || 'all',
      savingsBalanceEur: parseFiniteQueryNumber(req.query.savingsBalance, 0, 100_000_000),
      grossAnnualSalaryEur: parseFiniteQueryNumber(req.query.salary, 0, 10_000_000)
    });
    trackRestCall(req, 'datalab_everyday_leaks', startedAt, 200, true, undefined, {
      datalab_city: out.city,
      focus: req.query.focus || 'all'
    });
    res.json(out);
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
