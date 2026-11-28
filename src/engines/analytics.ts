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
const SERVER_VERSION = '1.3.0';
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
 * Derive a deterministic, pseudonymous CDP session_id (`ses_<24-hex>`) from an
 * MCP connection/session identifier.
 */
export function deriveCdpSessionId(seed?: string): string {
  const input = seed || randomBytes(16).toString('hex');
  const hash = createHmac('sha256', HASH_SECRET).update(`session:${input}`).digest('hex').slice(0, 24);
  return `ses_${hash}`;
}

export function inferClientHint(userAgent?: string, clientName?: string): string {
  const raw = `${clientName || ''} ${userAgent || ''}`.toLowerCase();
  if (!raw.trim()) return 'unknown';
  if (raw.includes('claude')) return 'claude';
  if (raw.includes('chatgpt') || raw.includes('openai')) return 'chatgpt';
  if (raw.includes('cursor')) return 'cursor';
  if (raw.includes('vscode') || raw.includes('vs code') || raw.includes('copilot')) return 'vscode';
  if (raw.includes('perplexity')) return 'perplexity';
  if (raw.includes('gemini') || raw.includes('google')) return 'gemini';
  if (raw.includes('mistral') || raw.includes('le chat')) return 'mistral';
  if (raw.includes('grok') || raw.includes('xai')) return 'grok';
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
  return sanitizeCdpScalars({
    app_surface: 'mcp',
    transport: identity.transport,
    client_name: identity.clientName,
    client_version: identity.clientVersion,
    client_hint: inferClientHint(identity.userAgent, identity.clientName),
    server_version: SERVER_VERSION,
    ...extra
  });
}

export function ensureMcpSessionStarted(
  identity: McpAnalyticsIdentity,
  extraContext: Record<string, unknown> = {}
): Promise<boolean> {
  if (!isCdpEnabled() || !identity.sessionId) {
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
          client_hint: inferClientHint(identity.userAgent, identity.clientName)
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
