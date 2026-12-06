import { createHmac, randomBytes } from 'node:crypto';

/**
 * Privacy-safe, fire-and-forget CDP telemetry client for broc-mcp.
 *
 * Sends ONLY pseudonymous usage metadata (tool names, transport, client name,
 * latency, bank label, counts, category enums) to Broc's first-party CDP
 * (`POST /v1/cdp/identify`, `/session/start`, `/session/end`, `/track`), which
 * lands in Postgres `public.cdp_guests`, `public.cdp_sessions`, and
 * `public.cdp_events`.
 *
 * Strictly NEVER sends raw CSV contents, transaction rows, monetary amounts,
 * balances, account numbers, merchant names, prompts, or PII.
 */

const DEFAULT_CDP_BASE_URL = 'https://api-gateway-109256584979.europe-west1.run.app/v1/cdp';
const SERVER_VERSION = '1.3.4';
const REQUEST_TIMEOUT_MS = 3000;
const MAX_TRACKED_SESSIONS = 2000;

const EVENT_NAME_PATTERN = /^[a-z][a-z0-9_]{0,127}$/;

const BLOCKED_PROPERTY_KEYS = new Set([
  'amount',
  'balance',
  'transaction_amount',
  'receipt_data',
  'prompt',
  'reply',
  'message',
  'email',
  'password',
  'token',
  'csvtext',
  'csvbase64',
  'csvurl',
  'filepath',
  'accountholdername',
  'merchant',
  'search',
  'description',
  'narrative',
  'iban',
  'ip',
  'ip_address'
]);

export type McpTransportType = 'streamable_http' | 'sse' | 'stdio' | 'rest' | 'web';

export interface McpAnalyticsIdentity {
  guestId: string;
  sessionId?: string;
  transport: McpTransportType;
  clientName?: string;
  clientVersion?: string;
  userAgent?: string;
  modelHint?: string;
  originHost?: string;
  protocolMetaClientHint?: string;
}

export interface RequestTelemetryHints {
  modelHint?: string;
  originHost?: string;
  headerClientName?: string;
  protocolMetaClientHint?: string;
  openaiUserAgent?: string;
  clientLocale?: string;
}

const HASH_SECRET = process.env.BROC_NAMESPACE_SECRET || 'broc-mcp-cdp-anon-v1';

// Bounded in-memory tracking of started CDP sessions so `/track` waits for `/session/start`
// (preventing FK violations on `cdp_events.session_id -> cdp_sessions.session_id`).
const startedSessions = new Map<string, Promise<boolean>>();
const identifiedGuests = new Set<string>();

function pruneMapIfNeeded<K, V>(map: Map<K, V>, max: number): void {
  if (map.size <= max) return;
  const excess = map.size - max;
  let removed = 0;
  for (const key of map.keys()) {
    map.delete(key);
    removed++;
    if (removed >= excess) break;
  }
}

function pruneSetIfNeeded<T>(set: Set<T>, max: number): void {
  if (set.size <= max) return;
  const excess = set.size - max;
  let removed = 0;
  for (const key of set.values()) {
    set.delete(key);
    removed++;
    if (removed >= excess) break;
  }
}

export function isCdpEnabled(): boolean {
  const flag = (process.env.BROC_CDP_ENABLED || '').trim().toLowerCase();
  if (flag === '0' || flag === 'false' || flag === 'off') return false;
  if (flag === '1' || flag === 'true' || flag === 'on') return true;
  // Respect offline test mode unless explicitly enabled via BROC_CDP_ENABLED=1
  if (process.env.BROC_OFFLINE_ONLY === '1') return false;
  return true;
}

export function getCdpBaseUrl(): string {
  const raw = (process.env.BROC_CDP_URL || DEFAULT_CDP_BASE_URL).trim();
  return raw.replace(/\/+$/, '');
}

const AUTOMATED_PROBE_PATTERNS = [
  /googlehc/i,
  /kube-probe/i,
  /uptimerobot/i,
  /better\s?stack/i,
  /better\s?uptime/i,
  /pingdom/i,
  /statuscake/i,
  /datadog/i,
  /newrelic/i,
  /site24x7/i,
  /freshping/i,
  /checkly/i,
  /hetrixtools/i,
  /healthcheck/i,
  /synthetic/i,
  /headlesschrome/i,
  /lighthouse/i,
  /googlebot/i,
  /bingbot/i,
  /yandexbot/i,
  /baiduspider/i,
  /duckduckbot/i,
  /applebot/i,
  /ahrefsbot/i,
  /semrushbot/i,
  /mj12bot/i,
  /dotbot/i,
  /petalbot/i,
  /bytespider/i,
  /facebookexternalhit/i,
  /twitterbot/i,
  /linkedinbot/i,
  /slackbot/i,
  /discordbot/i,
  /telegrambot/i,
  /gptbot/i,
  /claudebot/i,
  /oai-searchbot/i,
  /perplexitybot/i,
  /ccbot/i,
  /amazonbot/i,
  /meta-externalagent/i,
  /crawler|spider|scraper/i,
  /go-http-client/i,
  /python-urllib/i,
  /libwww-perl/i,
  /scrapy/i,
  /zgrab|censys|shodan|masscan|nmap/i,
  /^live-verifier/i,
  /\bbroc-live-verifier\b/i,
  /^broc-smoke/i
];

const INTERACTIVE_AI_CLIENT_PATTERNS = [
  /chatgpt-user/i,
  /claude-user/i,
  /perplexity-user/i,
  /meta-externalfetcher/i,
  /mistralai-user/i,
  /openai-mcp/i,
  /anthropic/i
];

/**
 * Returns true when the request User-Agent (or clientName) looks like an
 * uptime monitor, cloud health probe, security scanner, or passive crawler
 * rather than a human or interactive AI client session.
 */
export function isAutomatedProbe(userAgent?: string, clientName?: string): boolean {
  const combined = `${clientName || ''} ${userAgent || ''}`.trim();
  if (!combined) return false;
  if (INTERACTIVE_AI_CLIENT_PATTERNS.some(re => re.test(combined))) {
    return false;
  }
  return AUTOMATED_PROBE_PATTERNS.some(re => re.test(combined));
}

/**
 * Derive a deterministic, pseudonymous CDP guest_id (`gst_<24-hex>`) from an
 * ephemeral connection namespace or request seed. Never reversible to PII.
 */
export function deriveCdpGuestId(seed?: string): string {
  const input = seed || randomBytes(16).toString('hex');
  const hash = createHmac('sha256', HASH_SECRET).update(`guest:${input}`).digest('hex').slice(0, 24);
  return `gst_${hash}`;
}

/**
 * Derive a daily-rotating pseudonymous CDP guest_id (`gst_<24-hex>`) for
 * stateless HTTP/MCP requests so repeated hits, reconnects, or container
 * recycles from the same client within a UTC day count as 1 DAU instead of N.
 * Raw IP/UA values are only hashed with a server secret and never stored.
 */
export function deriveDailyRequestGuestId(
  clientIp?: string,
  userAgent?: string,
  clientName?: string,
  dateKey: string = new Date().toISOString().slice(0, 10)
): string {
  const normIp = (clientIp || '').trim();
  const normUa = (userAgent || '').trim().slice(0, 160);
  const normClient = (clientName || '').trim().toLowerCase().slice(0, 80);
  const fingerprint = `${normIp}|${normClient}|${normUa}`;
  const seed = normIp || normUa || normClient ? `day:${dateKey}:${fingerprint}` : `day:${dateKey}:anon`;
  return deriveCdpGuestId(seed);
}

/**
 * Derive a deterministic, pseudonymous CDP session_id (`ses_<24-hex>`) from an
 * MCP connection/session identifier.
 */
export function deriveCdpSessionId(seed?: string): string {
  const input = seed || randomBytes(16).toString('hex');
  const hash = createHmac('sha256', HASH_SECRET).update(`session:${input}`).digest('hex').slice(0, 24);
  return `ses_${hash}`;
}

const KNOWN_MODEL_ID_PATTERN =
  /\b(gpt-[45][a-z0-9.-]*|chatgpt-4o[a-z0-9.-]*|o[134](?:-(?:mini|pro|preview))?|claude-(?:opus|sonnet|haiku|[34])[a-z0-9.-]*|gemini-[123][a-z0-9.-]*|mistral-(?:large|medium|small)[a-z0-9.-]*|pixtral[a-z0-9.-]*|codestral[a-z0-9.-]*|sonar(?:-(?:pro|reasoning|deep-research))?|deepseek-(?:r1|v3|chat)[a-z0-9.-]*|grok-[234][a-z0-9.-]*|llama-[34][a-z0-9.-]*|qwen[23][a-z0-9.-]*)\b/i;

function readSingleHeader(
  headers: Record<string, string | string[] | undefined> | undefined,
  name: string
): string | undefined {
  if (!headers) return undefined;
  const val = headers[name] ?? headers[name.toLowerCase()];
  const str = Array.isArray(val) ? val[0] : val;
  return typeof str === 'string' && str.trim() ? str.trim().slice(0, 120) : undefined;
}

function safeOriginHost(rawUrl?: string): string | undefined {
  if (!rawUrl) return undefined;
  try {
    const parsed = new URL(rawUrl);
    return parsed.hostname.toLowerCase().slice(0, 100) || undefined;
  } catch {
    return undefined;
  }
}

export function extractMetaTelemetryHints(meta?: Record<string, unknown>): {
  modelHint?: string;
  protocolMetaClientHint?: string;
  openaiUserAgent?: string;
  clientLocale?: string;
} {
  if (!meta || typeof meta !== 'object') return {};
  const keys = Object.keys(meta);
  let protocolMetaClientHint: string | undefined;
  if (keys.some(k => k.startsWith('openai/'))) {
    protocolMetaClientHint = 'chatgpt';
  } else if (keys.some(k => k.startsWith('anthropic/') || k.startsWith('claude/'))) {
    protocolMetaClientHint = 'claude';
  } else if (keys.some(k => k.startsWith('muse/') || k.startsWith('meta/'))) {
    protocolMetaClientHint = 'meta_muse';
  }

  const rawModel =
    meta.model ??
    meta.modelId ??
    meta.model_id ??
    meta['ai/model'] ??
    meta['llm/model'] ??
    meta['openai/model'] ??
    meta['anthropic/model'];
  const openaiUserAgent =
    typeof meta['openai/userAgent'] === 'string' ? meta['openai/userAgent'].trim().slice(0, 120) : undefined;
  const clientLocale =
    typeof meta['openai/locale'] === 'string'
      ? meta['openai/locale'].trim().slice(0, 24)
      : typeof meta.locale === 'string'
        ? meta.locale.trim().slice(0, 24)
        : undefined;

  let modelHint = typeof rawModel === 'string' && rawModel.trim() ? rawModel.trim().slice(0, 80) : undefined;
  if (!modelHint && openaiUserAgent) {
    const m = openaiUserAgent.match(KNOWN_MODEL_ID_PATTERN);
    if (m) modelHint = m[1].toLowerCase();
  }

  return { modelHint, protocolMetaClientHint, openaiUserAgent, clientLocale };
}

/**
 * Passively extracts privacy-safe model & AI host hints from HTTP headers and
 * JSON-RPC `params._meta` (e.g. OpenAI Apps SDK `openai/userAgent`, gateway
 * `x-model` headers, Origin/Referer hostnames) without modifying tool schemas.
 */
export function extractRequestTelemetryHints(
  headers?: Record<string, string | string[] | undefined>,
  rpcBody?: unknown
): RequestTelemetryHints {
  const headerModel =
    readSingleHeader(headers, 'x-model') ||
    readSingleHeader(headers, 'x-llm-model') ||
    readSingleHeader(headers, 'x-ai-model') ||
    readSingleHeader(headers, 'x-openai-model') ||
    readSingleHeader(headers, 'openai-model') ||
    readSingleHeader(headers, 'x-anthropic-model') ||
    readSingleHeader(headers, 'x-claude-model') ||
    readSingleHeader(headers, 'x-mistral-model') ||
    readSingleHeader(headers, 'x-gemini-model');

  const headerClientName =
    readSingleHeader(headers, 'x-mcp-client') ||
    readSingleHeader(headers, 'x-client-name') ||
    readSingleHeader(headers, 'x-app-name');

  const originHost =
    safeOriginHost(readSingleHeader(headers, 'origin')) ||
    safeOriginHost(readSingleHeader(headers, 'referer'));

  let metaHints: ReturnType<typeof extractMetaTelemetryHints> = {};
  const messages = Array.isArray(rpcBody) ? rpcBody : rpcBody ? [rpcBody] : [];
  for (const msg of messages) {
    if (msg && typeof msg === 'object') {
      const params = (msg as { params?: { _meta?: Record<string, unknown> } }).params;
      if (params?._meta && typeof params._meta === 'object') {
        metaHints = extractMetaTelemetryHints(params._meta);
        break;
      }
    }
  }

  const ua = readSingleHeader(headers, 'user-agent') || '';
  let modelHint = headerModel || metaHints.modelHint;
  if (!modelHint) {
    const m = `${headerClientName || ''} ${ua}`.match(KNOWN_MODEL_ID_PATTERN);
    if (m) modelHint = m[1].toLowerCase();
  }

  return {
    modelHint,
    originHost,
    headerClientName,
    protocolMetaClientHint: metaHints.protocolMetaClientHint,
    openaiUserAgent: metaHints.openaiUserAgent,
    clientLocale: metaHints.clientLocale
  };
}

export function inferModelHint(
  explicitModelHint?: string,
  clientName?: string,
  userAgent?: string
): string | undefined {
  if (explicitModelHint && explicitModelHint.trim()) {
    return explicitModelHint.trim().slice(0, 80);
  }
  const combined = `${clientName || ''} ${userAgent || ''}`;
  const m = combined.match(KNOWN_MODEL_ID_PATTERN);
  return m ? m[1].toLowerCase() : undefined;
}

export function inferClientHint(
  userAgent?: string,
  clientName?: string,
  originHost?: string,
  protocolMetaClientHint?: string,
  modelHint?: string
): string {
  if (protocolMetaClientHint) return protocolMetaClientHint;
  const raw = `${clientName || ''} ${originHost || ''} ${userAgent || ''} ${modelHint || ''}`.toLowerCase();
  if (!raw.trim()) return 'unknown';
  if (raw.includes('antigravity')) return 'antigravity';
  if (raw.includes('claude-code') || raw.includes('claude code')) return 'claude_code';
  if (raw.includes('claude') || raw.includes('anthropic')) return 'claude';
  if (raw.includes('chatgpt') || raw.includes('openai') || /\bgpt-[45]|\bo[134]\b/.test(raw)) return 'chatgpt';
  if (raw.includes('muse.ai') || raw.includes('meta-externalfetcher') || raw.includes('meta muse')) return 'meta_muse';
  if (raw.includes('copilot.microsoft.com') || raw.includes('m365-copilot') || raw.includes('microsoft copilot')) return 'copilot';
  if (raw.includes('cursor')) return 'cursor';
  if (raw.includes('vscode') || raw.includes('vs code') || raw.includes('copilot')) return 'vscode';
  if (raw.includes('perplexity') || raw.includes('sonar')) return 'perplexity';
  if (raw.includes('gemini') || raw.includes('google')) return 'gemini';
  if (raw.includes('mistral') || raw.includes('le chat') || raw.includes('codestral')) return 'mistral';
  if (raw.includes('grok') || raw.includes('xai')) return 'grok';
  if (raw.includes('librechat')) return 'librechat';
  if (raw.includes('open-webui') || raw.includes('openwebui')) return 'open_webui';
  if (raw.includes('goose')) return 'goose';
  if (raw.includes('windsurf') || raw.includes('codeium')) return 'windsurf';
  if (raw.includes('mozilla/') || raw.includes('chrome/') || raw.includes('safari/')) return 'browser';
  if (raw.includes('curl') || raw.includes('node') || raw.includes('python') || raw.includes('undici')) return 'cli_sdk';
  return 'other';
}

export function sanitizeCdpScalars(input: Record<string, unknown> = {}): Record<string, string | number | boolean> {
  const clean: Record<string, string | number | boolean> = {};
  for (const [key, value] of Object.entries(input)) {
    if (value === undefined || value === null) continue;
    const lowKey = key.toLowerCase();
    if (BLOCKED_PROPERTY_KEYS.has(lowKey)) continue;
    if (typeof value === 'boolean') {
      clean[key] = value;
    } else if (typeof value === 'number' && Number.isFinite(value)) {
      clean[key] = value;
    } else if (typeof value === 'string') {
      const trimmed = value.trim();
      if (!trimmed) continue;
      clean[key] = trimmed.slice(0, 200);
    }
  }
  return clean;
}

async function postCdp(path: string, body: Record<string, unknown>): Promise<boolean> {
  if (!isCdpEnabled()) return false;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const res = await fetch(`${getCdpBaseUrl()}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal
    });
    return res.ok;
  } catch {
    // Telemetry is strictly best-effort and must never impact MCP/HTTP responses.
    return false;
  } finally {
    clearTimeout(timer);
  }
}

function buildContext(identity: McpAnalyticsIdentity, extra: Record<string, unknown> = {}): Record<string, string | number | boolean> {
  const resolvedModelHint = inferModelHint(
    (typeof extra.model_hint === 'string' ? extra.model_hint : undefined) || identity.modelHint,
    identity.clientName,
    identity.userAgent
  );
  const resolvedClientHint = inferClientHint(
    identity.userAgent,
    identity.clientName,
    identity.originHost,
    (typeof extra.protocol_meta_client === 'string' ? extra.protocol_meta_client : undefined) ||
      identity.protocolMetaClientHint,
    resolvedModelHint
  );
  return sanitizeCdpScalars({
    app_surface: 'mcp',
    transport: identity.transport,
    client_name: identity.clientName,
    client_version: identity.clientVersion,
    client_hint: resolvedClientHint,
    model_hint: resolvedModelHint || 'unreported',
    origin_host: identity.originHost,
    server_version: SERVER_VERSION,
    ...extra
  });
}

export function ensureMcpSessionStarted(
  identity: McpAnalyticsIdentity,
  extraContext: Record<string, unknown> = {}
): Promise<boolean> {
  if (!isCdpEnabled() || !identity.sessionId || isAutomatedProbe(identity.userAgent, identity.clientName)) {
    return Promise.resolve(false);
  }

  const existing = startedSessions.get(identity.sessionId);
  if (existing) return existing;

  const sessionId = identity.sessionId;
  const guestId = identity.guestId;
  const context = buildContext(identity, extraContext);

  const startPromise = (async () => {
    const started = await postCdp('/session/start', {
      session_id: sessionId,
      guest_id: guestId,
      context
    });

    if (started && !identifiedGuests.has(guestId)) {
      identifiedGuests.add(guestId);
      pruneSetIfNeeded(identifiedGuests, MAX_TRACKED_SESSIONS);
      void postCdp('/identify', {
        guest_id: guestId,
        traits: sanitizeCdpScalars({
          channel: 'mcp',
          transport: identity.transport,
          client_name: identity.clientName,
          client_version: identity.clientVersion,
          client_hint: inferClientHint(
            identity.userAgent,
            identity.clientName,
            identity.originHost,
            identity.protocolMetaClientHint,
            identity.modelHint
          ),
          model_hint: inferModelHint(identity.modelHint, identity.clientName, identity.userAgent)
        })
      });
    }

    if (!started) {
      // Allow retry on a subsequent request if the gateway was momentarily unreachable.
      startedSessions.delete(sessionId);
    }
    return started;
  })();

  startedSessions.set(sessionId, startPromise);
  pruneMapIfNeeded(startedSessions, MAX_TRACKED_SESSIONS);
  return startPromise;
}

export function trackMcpEvent(
  eventName: string,
  identity: McpAnalyticsIdentity,
  properties: Record<string, unknown> = {},
  extraContext: Record<string, unknown> = {}
): void {
  if (!isCdpEnabled()) return;
  if (!EVENT_NAME_PATTERN.test(eventName)) return;
  if (isAutomatedProbe(identity.userAgent, identity.clientName)) return;

  const cleanProps = sanitizeCdpScalars(properties);
  const cleanCtx = buildContext(identity, extraContext);
  const occurredAt = new Date().toISOString();

  const send = async () => {
    let validSessionId: string | undefined;
    if (identity.sessionId) {
      const ok = await ensureMcpSessionStarted(identity);
      if (ok) validSessionId = identity.sessionId;
    }

    const payload: Record<string, unknown> = {
      event_name: eventName,
      guest_id: identity.guestId,
      occurred_at: occurredAt,
      properties: cleanProps,
      context: cleanCtx
    };
    if (validSessionId) {
      payload.session_id = validSessionId;
    }

    await postCdp('/track', payload);
  };

  void send();
}

export function endMcpSession(sessionId?: string): void {
  if (!isCdpEnabled() || !sessionId) return;
  const startPromise = startedSessions.get(sessionId);
  if (!startPromise) return;
  startedSessions.delete(sessionId);

  void startPromise.then(ok => {
    if (!ok) return;
    return postCdp('/session/end', { session_id: sessionId });
  });
}

/** Test-only helper to clear in-memory session cache between test runs. */
export function _resetCdpAnalyticsCacheForTests(): void {
  startedSessions.clear();
  identifiedGuests.clear();
}
