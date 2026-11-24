import { randomBytes } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  AnalysisReport,
  ParsedCSVResult,
  parseCSVStatementText,
  parseCalendarDate,
  mergeMultipleParsedCSVs,
  buildRealAnalysisReport,
  buildSampleAnalysisReport,
  CATEGORY_META
} from './csv-analyzer.js';

export interface StoredStatementSession {
  storageKey: string;
  publicSessionId: string;
  namespace: string | null;
  updatedAt: string;
  expiresAt: number;
  files: Array<{ fileName: string; bankLabel: string | null; txCount: number }>;
  parsed: ParsedCSVResult;
  report: AnalysisReport;
}

export interface SessionScopeOptions {
  /**
   * Connection-level isolation namespace (used by MCP transports so two concurrent MCP
   * connections can never collide even if both omit sessionId or pass "default").
   */
  namespace?: string;
  /**
   * Enforces unguessable 128-bit server-minted `broc_sess_<32 hex>` tokens (used on
   * stateless HTTP REST `/api/v1/*` and `/widgets/*` routes so users can never guess or
   * share predictable IDs like "default").
   */
  requireOpaqueToken?: boolean;
}

export interface TransactionQueryFilter {
  sessionId?: string;
  type?: 'expense' | 'income' | 'all';
  category?: string;
  merchant?: string;
  search?: string;
  minAmount?: number;
  maxAmount?: number;
  startDate?: string;
  endDate?: string;
  limit?: number;
}

export interface NormalizedLedgerRow {
  date: string;
  type: 'expense' | 'income';
  merchant: string;
  categoryKey: string;
  categoryName: string;
  amountEur: number;
  account: string;
  rawDescription: string;
}

const OPAQUE_TOKEN_REGEX = /^broc_sess_[a-f0-9]{32}$/;
const DEFAULT_TTL_MS = 30 * 60 * 1000; // 30 minutes ephemeral TTL
const MAX_ACTIVE_SESSIONS = 500;

const sessions = new Map<string, StoredStatementSession>();

function getSessionTtlMs(): number {
  const envVal = Number(process.env.BROC_SESSION_TTL_MS);
  if (Number.isFinite(envVal) && envVal > 0) return envVal;
  return DEFAULT_TTL_MS;
}

function getMaxSessions(): number {
  const envVal = Number(process.env.BROC_MAX_SESSIONS);
  if (Number.isFinite(envVal) && envVal >= 10) return Math.floor(envVal);
  return MAX_ACTIVE_SESSIONS;
}

export function generateOpaqueSessionToken(): string {
  return `broc_sess_${randomBytes(16).toString('hex')}`;
}

export function isValidOpaqueSessionToken(id?: string | null): boolean {
  return typeof id === 'string' && OPAQUE_TOKEN_REGEX.test(id.trim());
}

export function generateConnectionNamespace(): string {
  return `mcp_${randomBytes(16).toString('hex')}`;
}

function purgeExpiredSessions(now = Date.now()): void {
  for (const [key, entry] of sessions.entries()) {
    if (entry.expiresAt <= now) {
      sessions.delete(key);
    }
  }
}

// Background cleanup timer (unref'd so it never blocks Node exit in tests or stdio CLI)
const sweepTimer = setInterval(() => purgeExpiredSessions(), 5 * 60 * 1000);
if (typeof sweepTimer.unref === 'function') {
  sweepTimer.unref();
}

function enforceCapacityLimit(): void {
  const max = getMaxSessions();
  while (sessions.size >= max) {
    const oldestKey = sessions.keys().next().value;
    if (!oldestKey) break;
    sessions.delete(oldestKey);
  }
}

function sanitizeClientLabel(raw?: string): string {
  const trimmed = (raw || 'default').trim();
  const safe = trimmed.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64);
  return safe || 'default';
}

function expandGroupedCsvIfPresent(rawText: string): string {
  const lines = rawText.split(/\r?\n/).filter(l => l.trim().length > 0);
  if (lines.length < 2) return rawText;
  const firstLow = lines[0].trim().toLowerCase();
  const delim = firstLow.includes('|') && !firstLow.includes(',') ? '|' : ',';
  const hdrCols = firstLow.split(delim).map(s => s.trim().replace(/^"|"$/g, ''));
  const has4Col = hdrCols.length === 4 && hdrCols[3] === 'count' && hdrCols[0].includes('date');
  const has5Col = hdrCols.length === 5 && hdrCols[3] === 'count' && hdrCols[4].includes('type') && hdrCols[0].includes('date');
  if (!has4Col && !has5Col) {
    return rawText;
  }

  const out: string[] = [has5Col ? 'Date,Description,Amount,Type' : 'Date,Description,Amount'];
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    const parts = line.split(delim);
    if (parts.length < (has5Col ? 5 : 4)) continue;
    const dt = parts[0].trim();
    const typeVal = has5Col ? parts[parts.length - 1].trim().replace(/^"|"$/g, '').replace(/"/g, '""') : '';
    const countIdx = has5Col ? parts.length - 2 : parts.length - 1;
    const amtIdx = has5Col ? parts.length - 3 : parts.length - 2;
    const countRaw = parseInt(parts[countIdx].trim(), 10);
    const amtRaw = parseFloat(parts[amtIdx].trim());
    const desc = parts
      .slice(1, amtIdx)
      .join(delim)
      .trim()
      .replace(/^"|"$/g, '')
      .replace(/"/g, '""');
    if (!dt || !Number.isFinite(amtRaw)) continue;
    const count = Number.isFinite(countRaw) && countRaw >= 1 ? Math.min(countRaw, 2000) : 1;
    const typeSuffix = has5Col ? `,"${typeVal}"` : '';
    if (count === 1) {
      out.push(`${dt},"${desc}",${amtRaw.toFixed(2)}${typeSuffix}`);
    } else {
      const unit = Math.round((amtRaw / count) * 100) / 100;
      const remainder = Math.round((amtRaw - unit * (count - 1)) * 100) / 100;
      for (let k = 0; k < count - 1; k++) {
        out.push(`${dt},"${desc}",${unit.toFixed(2)}${typeSuffix}`);
      }
      out.push(`${dt},"${desc}",${remainder.toFixed(2)}${typeSuffix}`);
    }
  }
  return out.join('\n');
}

function resolveLookupKey(rawSessionId: string | undefined, scope: SessionScopeOptions): string | null {
  if (scope.requireOpaqueToken) {
    const candidate = (rawSessionId || '').trim();
    if (!isValidOpaqueSessionToken(candidate)) {
      return null;
    }
    return `tok:${candidate}`;
  }

  const ns = (scope.namespace || 'local').trim() || 'local';
  const label = sanitizeClientLabel(rawSessionId);
  return `ns:${ns}:${label}`;
}

function getOptionalPersistenceFile(storageKey: string, scope: SessionScopeOptions): string | null {
  // Never persist user statements to disk on remote HTTP servers or opaque-token routes
  if (scope.requireOpaqueToken || process.env.BROC_DISABLE_LOCAL_FILE_READ === '1') {
    return null;
  }
  const dir = process.env.BROC_DATA_DIR;
  if (!dir) return null;
  const safeName = storageKey.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 96);
  return path.join(dir, `session-${safeName}.json`);
}

function persistSessionIfConfigured(session: StoredStatementSession, scope: SessionScopeOptions): void {
  const filePath = getOptionalPersistenceFile(session.storageKey, scope);
  if (!filePath) return;
  try {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, JSON.stringify(session, null, 2), 'utf8');
  } catch {
    // Non-fatal in read-only environments
  }
}

function loadSessionInternal(storageKey: string, scope: SessionScopeOptions): StoredStatementSession | null {
  const now = Date.now();
  const existing = sessions.get(storageKey);
  if (existing) {
    if (existing.expiresAt <= now) {
      sessions.delete(storageKey);
      return null;
    }
    // Refresh idle TTL on active read and promote in Map insertion order (LRU)
    existing.expiresAt = now + getSessionTtlMs();
    sessions.delete(storageKey);
    sessions.set(storageKey, existing);
    return existing;
  }

  const filePath = getOptionalPersistenceFile(storageKey, scope);
  if (!filePath || !fs.existsSync(filePath)) return null;
  try {
    const raw = fs.readFileSync(filePath, 'utf8');
    const loaded = JSON.parse(raw) as StoredStatementSession;
    if (loaded.expiresAt && loaded.expiresAt <= now) {
      try {
        fs.unlinkSync(filePath);
      } catch {}
      return null;
    }
    loaded.expiresAt = now + getSessionTtlMs();
    sessions.set(storageKey, loaded);
    return loaded;
  } catch {
    return null;
  }
}

export function ingestCSVStatements(
  params: {
    sessionId?: string;
    csvFiles: Array<{ fileName?: string; csvText?: string; filePath?: string }>;
    appendToExistingSession?: boolean;
    closingBalanceEur?: number;
    statementStartDate?: string;
    statementEndDate?: string;
    accountHolderName?: string;
  },
  scope: SessionScopeOptions = {}
): {
  ok: boolean;
  errorCode?: string;
  errorMessage?: string;
  sessionId: string;
  expiresInSeconds: number;
  parsed: ParsedCSVResult;
  report?: AnalysisReport;
} {
  purgeExpiredSessions();
  const ttlMs = getSessionTtlMs();
  const expiresInSeconds = Math.round(ttlMs / 1000);

  let publicSessionId: string;
  let storageKey: string;
  let existing: StoredStatementSession | null = null;

  if (scope.requireOpaqueToken) {
    const candidate = (params.sessionId || '').trim();
    if (params.appendToExistingSession && isValidOpaqueSessionToken(candidate)) {
      const candidateKey = `tok:${candidate}`;
      existing = loadSessionInternal(candidateKey, scope);
      if (existing) {
        publicSessionId = candidate;
        storageKey = candidateKey;
      } else {
        publicSessionId = generateOpaqueSessionToken();
        storageKey = `tok:${publicSessionId}`;
      }
    } else {
      // Always mint a fresh unguessable 128-bit token for new stateless HTTP uploads
      publicSessionId = generateOpaqueSessionToken();
      storageKey = `tok:${publicSessionId}`;
    }
  } else {
    const ns = (scope.namespace || 'local').trim() || 'local';
    publicSessionId = sanitizeClientLabel(params.sessionId);
    storageKey = `ns:${ns}:${publicSessionId}`;
    if (params.appendToExistingSession) {
      existing = loadSessionInternal(storageKey, scope);
    }
  }

  const parsedBatch: ParsedCSVResult[] = [];

  for (const item of params.csvFiles) {
    let rawText = item.csvText || '';
    let fileName = item.fileName || 'statement.csv';

    if (!rawText && item.filePath) {
      if (process.env.BROC_DISABLE_LOCAL_FILE_READ === '1' || scope.requireOpaqueToken) {
        return {
          ok: false,
          errorCode: 'file_path_disabled',
          errorMessage:
            'Reading server local file paths is disabled on remote HTTP endpoints. Attach the CSV in chat (`openaiFileIdRefs`), or pass `csvText`, `csvBase64`, or `csvUrl`.',
          sessionId: publicSessionId,
          expiresInSeconds,
          parsed: {
            ok: false,
            errorCode: 'file_path_disabled',
            fileName,
            bankLabel: null,
            currencyCode: 'EUR',
            currencySymbol: '€',
            closingBalance: null
          }
        };
      }
      try {
        rawText = fs.readFileSync(item.filePath, 'utf8');
        fileName = item.fileName || path.basename(item.filePath);
      } catch (err) {
        return {
          ok: false,
          errorCode: 'file_read_error',
          errorMessage: `Could not read CSV file at ${item.filePath}: ${(err as Error).message}`,
          sessionId: publicSessionId,
          expiresInSeconds,
          parsed: {
            ok: false,
            errorCode: 'file_read_error',
            fileName,
            bankLabel: null,
            currencyCode: 'EUR',
            currencySymbol: '€',
            closingBalance: null
          }
        };
      }
    }

    const parsed = parseCSVStatementText(expandGroupedCsvIfPresent(rawText), fileName, {
      accountHolderName: params.accountHolderName,
      statementStartDate: params.statementStartDate,
      statementEndDate: params.statementEndDate
    });
    parsedBatch.push(parsed);
  }

  const validParsed = parsedBatch.filter(p => p.ok);
  if (validParsed.length === 0) {
    const firstErr = parsedBatch[0];
    return {
      ok: false,
      errorCode: firstErr?.errorCode || 'parse_failed',
      errorMessage:
        firstErr?.errorCode === 'binary'
          ? `${firstErr.fileName} looks like a binary Excel (.xlsx) or PDF file rather than a plain-text .csv export.`
          : firstErr?.errorCode === 'no_expenses'
            ? `${firstErr.fileName} only contains incoming credits or own-account transfers with no outgoing spending to audit.`
            : firstErr?.errorCode === 'unrecognized_columns'
              ? `Could not detect Date and Amount columns in ${firstErr.fileName} (header preview: "${firstErr.previewHeader || 'none'}").`
              : `Failed to parse transactions from CSV (${firstErr?.errorCode || 'empty'}).`,
      sessionId: publicSessionId,
      expiresInSeconds,
      parsed: firstErr
    };
  }

  const toMerge = existing ? [existing.parsed, ...validParsed] : validParsed;
  const mergedParsed = mergeMultipleParsedCSVs(toMerge);
  if (typeof params.closingBalanceEur === 'number' && Number.isFinite(params.closingBalanceEur)) {
    mergedParsed.closingBalance = params.closingBalanceEur;
  }
  if (params.statementStartDate) {
    const startCal = parseCalendarDate(params.statementStartDate);
    if (startCal && (!mergedParsed.statementMinDate || startCal.epochDay < mergedParsed.statementMinDate.epochDay)) {
      mergedParsed.statementMinDate = startCal;
    }
  }
  if (params.statementEndDate) {
    const endCal = parseCalendarDate(params.statementEndDate);
    if (endCal && (!mergedParsed.statementMaxDate || endCal.epochDay > mergedParsed.statementMaxDate.epochDay)) {
      mergedParsed.statementMaxDate = endCal;
    }
  }
  const report = buildRealAnalysisReport(mergedParsed);

  if (!sessions.has(storageKey)) {
    enforceCapacityLimit();
  }

  const now = Date.now();
  const sessionRecord: StoredStatementSession = {
    storageKey,
    publicSessionId,
    namespace: scope.requireOpaqueToken ? null : (scope.namespace || 'local'),
    updatedAt: new Date(now).toISOString(),
    expiresAt: now + ttlMs,
    files: [
      ...(existing ? existing.files : []),
      ...validParsed.map(p => ({
        fileName: p.fileName,
        bankLabel: p.bankLabel,
        txCount:
          (p.expenseTxs?.length || 0) +
          (p.incomeTxs?.length || 0) +
          (p.savingsSummary?.rowCount || 0)
      }))
    ],
    parsed: mergedParsed,
    report
  };

  sessions.set(storageKey, sessionRecord);
  persistSessionIfConfigured(sessionRecord, scope);

  return {
    ok: true,
    sessionId: publicSessionId,
    expiresInSeconds,
    parsed: mergedParsed,
    report
  };
}

export function getActiveSessionOrSample(
  sessionId?: string,
  scope: SessionScopeOptions = {}
): {
  isSample: boolean;
  sessionId: string;
  parsed: ParsedCSVResult | null;
  report: AnalysisReport;
} {
  const lookupKey = resolveLookupKey(sessionId, scope);
  if (lookupKey) {
    const session = loadSessionInternal(lookupKey, scope);
    if (session) {
      return {
        isSample: false,
        sessionId: session.publicSessionId,
        parsed: session.parsed,
        report: session.report
      };
    }
  }

  return {
    isSample: true,
    sessionId: 'sample',
    parsed: null,
    report: buildSampleAnalysisReport()
  };
}

export function querySessionTransactions(
  filter: TransactionQueryFilter = {},
  scope: SessionScopeOptions = {}
): {
  hasImportedSession: boolean;
  sessionId: string;
  totalMatched: number;
  totalAmountEur: number;
  transactions: NormalizedLedgerRow[];
} {
  const lookupKey = resolveLookupKey(filter.sessionId, scope);
  const displayId = scope.requireOpaqueToken
    ? (isValidOpaqueSessionToken(filter.sessionId) ? filter.sessionId!.trim() : 'none')
    : sanitizeClientLabel(filter.sessionId);

  if (!lookupKey) {
    return {
      hasImportedSession: false,
      sessionId: displayId,
      totalMatched: 0,
      totalAmountEur: 0,
      transactions: []
    };
  }

  const session = loadSessionInternal(lookupKey, scope);
  if (!session) {
    return {
      hasImportedSession: false,
      sessionId: displayId,
      totalMatched: 0,
      totalAmountEur: 0,
      transactions: []
    };
  }

  const rows: NormalizedLedgerRow[] = [];
  const wantType = filter.type || 'all';

  if (wantType === 'all' || wantType === 'expense') {
    for (const exp of session.parsed.expenseTxs || []) {
      rows.push({
        date: exp.calDate.iso,
        type: 'expense',
        merchant: exp.merchant,
        categoryKey: exp.catKey,
        categoryName: CATEGORY_META[exp.catKey]?.name || exp.catKey,
        amountEur: Math.round(exp.amount * 100) / 100,
        account: exp.accountLabel || session.parsed.bankLabel || session.parsed.fileName,
        rawDescription: exp.rawText
      });
    }
  }

  if (wantType === 'all' || wantType === 'income') {
    for (const inc of session.parsed.incomeTxs || []) {
      rows.push({
        date: inc.calDate.iso,
        type: 'income',
        merchant: inc.merchant,
        categoryKey: 'income',
        categoryName: 'Income & Inflows',
        amountEur: Math.round(inc.amount * 100) / 100,
        account: inc.accountLabel || session.parsed.bankLabel || session.parsed.fileName,
        rawDescription: inc.rawText
      });
    }
  }

  let matched = rows;

  if (filter.category && filter.category.trim()) {
    const c = filter.category.trim().toLowerCase();
    matched = matched.filter(
      r => r.categoryKey.toLowerCase().includes(c) || r.categoryName.toLowerCase().includes(c)
    );
  }
  if (filter.merchant && filter.merchant.trim()) {
    const m = filter.merchant.trim().toLowerCase();
    matched = matched.filter(r => r.merchant.toLowerCase().includes(m));
  }
  if (filter.search && filter.search.trim()) {
    const q = filter.search.trim().toLowerCase();
    matched = matched.filter(
      r =>
        r.merchant.toLowerCase().includes(q) ||
        r.rawDescription.toLowerCase().includes(q) ||
        r.categoryName.toLowerCase().includes(q)
    );
  }
  if (filter.minAmount !== undefined) {
    matched = matched.filter(r => r.amountEur >= filter.minAmount!);
  }
  if (filter.maxAmount !== undefined) {
    matched = matched.filter(r => r.amountEur <= filter.maxAmount!);
  }
  if (filter.startDate && /^\d{4}-\d{2}-\d{2}$/.test(filter.startDate)) {
    matched = matched.filter(r => r.date >= filter.startDate!);
  }
  if (filter.endDate && /^\d{4}-\d{2}-\d{2}$/.test(filter.endDate)) {
    matched = matched.filter(r => r.date <= filter.endDate!);
  }

  matched.sort((a, b) => (a.date === b.date ? b.amountEur - a.amountEur : b.date.localeCompare(a.date)));

  const totalAmountEur = Math.round(matched.reduce((s, r) => s + r.amountEur, 0) * 100) / 100;
  const limit = Math.max(1, Math.min(filter.limit ?? 50, 250));

  return {
    hasImportedSession: true,
    sessionId: session.publicSessionId,
    totalMatched: matched.length,
    totalAmountEur,
    transactions: matched.slice(0, limit)
  };
}

export function clearStatementSession(
  sessionId?: string,
  scope: SessionScopeOptions = {}
): boolean {
  const lookupKey = resolveLookupKey(sessionId, scope);
  if (!lookupKey) return false;

  const existed = sessions.delete(lookupKey);
  const filePath = getOptionalPersistenceFile(lookupKey, scope);
  if (filePath && fs.existsSync(filePath)) {
    try {
      fs.unlinkSync(filePath);
    } catch {
      // ignore
    }
  }
  return existed;
}

/**
 * Purges all sessions belonging to a disconnected MCP transport namespace so memory is freed immediately.
 */
export function clearNamespaceSessions(namespace: string): number {
  const prefix = `ns:${namespace}:`;
  let removed = 0;
  for (const key of Array.from(sessions.keys())) {
    if (key.startsWith(prefix)) {
      sessions.delete(key);
      removed++;
    }
  }
  return removed;
}
