import fs from 'node:fs';
import path from 'node:path';
import {
  AnalysisReport,
  ParsedCSVResult,
  ExpenseTx,
  IncomeTx,
  parseCSVStatementText,
  mergeMultipleParsedCSVs,
  buildRealAnalysisReport,
  buildSampleAnalysisReport,
  CATEGORY_META
} from './csv-analyzer.js';

export interface StoredStatementSession {
  sessionId: string;
  updatedAt: string;
  files: Array<{ fileName: string; bankLabel: string | null; txCount: number }>;
  parsed: ParsedCSVResult;
  report: AnalysisReport;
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

const sessions = new Map<string, StoredStatementSession>();

function getOptionalPersistenceFile(sessionId: string): string | null {
  const dir = process.env.BROC_DATA_DIR;
  if (!dir) return null;
  const safeId = sessionId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64) || 'default';
  return path.join(dir, `session-${safeId}.json`);
}

function persistSessionIfConfigured(session: StoredStatementSession): void {
  const filePath = getOptionalPersistenceFile(session.sessionId);
  if (!filePath) return;
  try {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, JSON.stringify(session, null, 2), 'utf8');
  } catch {
    // Non-fatal in read-only container environments
  }
}

function loadSessionIfPersisted(sessionId: string): StoredStatementSession | null {
  const existing = sessions.get(sessionId);
  if (existing) return existing;
  const filePath = getOptionalPersistenceFile(sessionId);
  if (!filePath || !fs.existsSync(filePath)) return null;
  try {
    const raw = fs.readFileSync(filePath, 'utf8');
    const loaded = JSON.parse(raw) as StoredStatementSession;
    sessions.set(sessionId, loaded);
    return loaded;
  } catch {
    return null;
  }
}

export function ingestCSVStatements(params: {
  sessionId?: string;
  csvFiles: Array<{ fileName?: string; csvText?: string; filePath?: string }>;
  appendToExistingSession?: boolean;
}): {
  ok: boolean;
  errorCode?: string;
  errorMessage?: string;
  sessionId: string;
  parsed: ParsedCSVResult;
  report?: AnalysisReport;
} {
  const sessionId = (params.sessionId || 'default').trim() || 'default';
  const parsedBatch: ParsedCSVResult[] = [];

  for (const item of params.csvFiles) {
    let rawText = item.csvText || '';
    let fileName = item.fileName || 'statement.csv';

    if (!rawText && item.filePath) {
      // Only allow local file reading when explicitly enabled or running locally via stdio
      if (process.env.BROC_DISABLE_LOCAL_FILE_READ === '1') {
        return {
          ok: false,
          errorCode: 'file_path_disabled',
          errorMessage: 'Reading local file paths is disabled on remote HTTP servers. Pass raw CSV content in `csvText` instead.',
          sessionId,
          parsed: { ok: false, errorCode: 'file_path_disabled', fileName, bankLabel: null, currencyCode: 'EUR', currencySymbol: '€', closingBalance: null }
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
          sessionId,
          parsed: { ok: false, errorCode: 'file_read_error', fileName, bankLabel: null, currencyCode: 'EUR', currencySymbol: '€', closingBalance: null }
        };
      }
    }

    const parsed = parseCSVStatementText(rawText, fileName);
    parsedBatch.push(parsed);
  }

  const validParsed = parsedBatch.filter(p => p.ok);
  if (validParsed.length === 0) {
    const firstErr = parsedBatch[0];
    return {
      ok: false,
      errorCode: firstErr?.errorCode || 'parse_failed',
      errorMessage:
        firstErr?.errorCode === 'unrecognized_columns'
          ? `Could not detect Date and Amount columns in ${firstErr.fileName} (header preview: "${firstErr.previewHeader || 'none'}").`
          : `Failed to parse transactions from CSV (${firstErr?.errorCode || 'empty'}).`,
      sessionId,
      parsed: firstErr
    };
  }

  const existing = params.appendToExistingSession ? loadSessionIfPersisted(sessionId) : null;
  const toMerge = existing ? [existing.parsed, ...validParsed] : validParsed;
  const mergedParsed = mergeMultipleParsedCSVs(toMerge);
  const report = buildRealAnalysisReport(mergedParsed);

  const sessionRecord: StoredStatementSession = {
    sessionId,
    updatedAt: new Date().toISOString(),
    files: [
      ...(existing ? existing.files : []),
      ...validParsed.map(p => ({
        fileName: p.fileName,
        bankLabel: p.bankLabel,
        txCount: (p.expenseTxs?.length || 0) + (p.incomeTxs?.length || 0) + (p.savingsSummary?.rowCount || 0)
      }))
    ],
    parsed: mergedParsed,
    report
  };

  sessions.set(sessionId, sessionRecord);
  persistSessionIfConfigured(sessionRecord);

  return {
    ok: true,
    sessionId,
    parsed: mergedParsed,
    report
  };
}

export function getActiveSessionOrSample(sessionId = 'default'): {
  isSample: boolean;
  sessionId: string;
  parsed: ParsedCSVResult | null;
  report: AnalysisReport;
} {
  const session = loadSessionIfPersisted(sessionId);
  if (session) {
    return {
      isSample: false,
      sessionId,
      parsed: session.parsed,
      report: session.report
    };
  }
  return {
    isSample: true,
    sessionId,
    parsed: null,
    report: buildSampleAnalysisReport()
  };
}

export function querySessionTransactions(filter: TransactionQueryFilter = {}): {
  hasImportedSession: boolean;
  sessionId: string;
  totalMatched: number;
  totalAmountEur: number;
  transactions: NormalizedLedgerRow[];
} {
  const sessionId = (filter.sessionId || 'default').trim() || 'default';
  const session = loadSessionIfPersisted(sessionId);
  if (!session) {
    return {
      hasImportedSession: false,
      sessionId,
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
    sessionId,
    totalMatched: matched.length,
    totalAmountEur,
    transactions: matched.slice(0, limit)
  };
}

export function clearStatementSession(sessionId = 'default'): boolean {
  const existed = sessions.delete(sessionId);
  const filePath = getOptionalPersistenceFile(sessionId);
  if (filePath && fs.existsSync(filePath)) {
    try {
      fs.unlinkSync(filePath);
    } catch {
      // ignore
    }
  }
  return existed;
}

