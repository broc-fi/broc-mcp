export interface CalDate {
  year: number;
  month: number;
  day: number;
  epochDay: number;
  iso: string;
}

export interface ExpenseTx {
  calDate: CalDate;
  amount: number;
  merchant: string;
  rawText: string;
  catKey: string;
  accountLabel?: string;
}

export interface IncomeTx {
  calDate: CalDate;
  amount: number;
  merchant: string;
  rawText: string;
  accountLabel?: string;
}

export interface SavingsDatedRow {
  rowIndex: number;
  calDate: CalDate;
  signedAmount: number;
  balance: number | null;
  desc: string;
  ratePct: number | null;
}

export interface ParsedCSVResult {
  ok: boolean;
  errorCode?: string;
  previewHeader?: string;
  isSavingsAccountOnly?: boolean;
  fileName: string;
  bankLabel: string | null;
  currencyCode: string;
  currencySymbol: string;
  closingBalance: number | null;
  statementMinDate?: CalDate;
  statementMaxDate?: CalDate;
  expenseTxs?: ExpenseTx[];
  incomeTxs?: IncomeTx[];
  transferTxs?: Array<{ calDate: CalDate; amount: number }>;
  savingsFlowTxs?: Array<{ calDate: CalDate; signedAmount: number }>;
  savingsTransfersTotal?: number;
  savingsSummary?: {
    rowCount: number;
    interestEarnedTotal: number;
    depositsTotal: number;
    withdrawalsTotal: number;
    dirtTaxWithheld: number;
    detectedRatePct: number | null;
    excessRatePct: number | null;
    tierCap: number | null;
    datedRows: SavingsDatedRow[];
  };
}

export interface MerchantSummary {
  name: string;
  total: number;
  monthlyAmount: number;
  count: number;
  catKey?: string;
  lastEpochDay?: number;
  lastCalDate?: CalDate;
  latestAmount?: number;
  isActive?: boolean;
  activePlanRate?: number | null;
}

export interface CategoryBreakdown {
  key: string;
  name: string;
  iconClass: string;
  bucket: 'need' | 'want' | 'saving' | 'save';
  tag: string;
  total: number;
  monthlyAmount: number;
  normMonths: number;
  txCount: number;
  pct: number;
  badgeText?: string;
  badgeTone?: string;
  subtitle?: string;
  merchants: MerchantSummary[];
}

export interface SavingsOpportunity {
  title: string;
  tag: string;
  iconClass: string;
  monthlySavings: number;
  annualSavings: number;
  description: string;
  suggestedAction: string | null;
}

export interface TrendChartPoint {
  x: number;
  y: number;
  label: string;
  value: number;
  valueText: string;
  isPeak: boolean;
  isLast: boolean;
}

export interface TrendChartModel {
  title: string;
  spikeBadgeText: string;
  spikeBadgeTone: string;
  avgLabel: string;
  avgY: number;
  points: TrendChartPoint[];
  linePath: string;
  areaPath: string;
  ariaLabel: string;
}

export interface AnalysisReport {
  ok: boolean;
  errorCode?: string;
  previewHeader?: string;
  isSample: boolean;
  isSavingsStatement?: boolean;
  fileName: string;
  bankLabel: string | null;
  currencyCode: string;
  currencySymbol: string;
  txCount: number;
  periodLabel: string;
  fullHistoryLabel?: string;
  isLongHistoryTrimmed?: boolean;
  extraordinaryItems?: Array<{ name: string; total: number; count: number; isTax: boolean }>;
  extraordinaryTotal?: number;
  spanDays: number;
  durationLabel: string;
  monthsLabel: string;
  isShortPeriod: boolean;
  isMultiMonth: boolean;
  monthsCovered: number;
  totalSpend: number;
  monthlySpend: number;
  totalIncome: number;
  monthlyIncome: number;
  paydayNormalized?: boolean;
  excludedTransferCount?: number;
  incomeSources?: Array<{ name: string; total: number; monthlyAmount: number; count: number; isPaydayNormalized?: boolean }>;
  closingBalance: number | null;
  totalMonthlySavings: number;
  totalAnnualSavings: number;
  chart: TrendChartModel;
  displayCategories: CategoryBreakdown[];
  allCategories: CategoryBreakdown[];
  categoriesByKey: Record<string, CategoryBreakdown>;
  allMerchants: MerchantSummary[];
  opportunities: SavingsOpportunity[];
  overlapCount: number;
  activeSubCount?: number;
  activeSubRunRate?: number;
  endedSubMonthLabel?: string | null;
  needsPct: number;
  wantsPct: number;
  savingsPct: number;
}

const MONTH_NAMES_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTH_NAME_MAP: Record<string, number> = {
  jan: 1, january: 1, feb: 2, february: 2, mar: 3, march: 3, apr: 4, april: 4,
  may: 5, jun: 6, june: 6, jul: 7, july: 7, aug: 8, august: 8,
  sep: 9, sept: 9, september: 9, oct: 10, october: 10, nov: 11, november: 11, dec: 12, december: 12
};

export const CURRENCY_SYMBOLS: Record<string, string> = {
  EUR: '€', GBP: '£', USD: '$', CHF: 'CHF ', PLN: 'zł', SEK: 'kr ', NOK: 'kr ', DKK: 'kr ', CAD: 'CA$', AUD: 'A$'
};
export const FX_TO_EUR: Record<string, number> = {
  EUR: 1.0, GBP: 1.17, USD: 0.92, CHF: 1.06, PLN: 0.23, SEK: 0.088, NOK: 0.086, DKK: 0.134, CAD: 0.67, AUD: 0.60
};

export const CATEGORY_META: Record<string, { key: string; name: string; iconClass: string; bucket: 'need' | 'want' | 'saving'; tag: string }> = {
  housing: { key: 'housing', name: 'Housing & Rent', iconClass: 'cat-housing', bucket: 'need', tag: 'HOUSING ›' },
  groceries: { key: 'groceries', name: 'Groceries', iconClass: 'cat-food', bucket: 'need', tag: 'GROCERIES ›' },
  dining: { key: 'dining', name: 'Dining & Delivery', iconClass: 'cat-food', bucket: 'want', tag: 'DINING OUT ›' },
  groceries_dining: { key: 'groceries_dining', name: 'Groceries & Dining Out', iconClass: 'cat-food', bucket: 'need', tag: 'FOOD & DINING ›' },
  utilities: { key: 'utilities', name: 'Utilities & Broadband', iconClass: 'cat-utilities', bucket: 'need', tag: 'UTILITIES ›' },
  insurance: { key: 'insurance', name: 'Insurance & Protection', iconClass: 'cat-health', bucket: 'need', tag: 'INSURANCE ›' },
  subscriptions: { key: 'subscriptions', name: 'Subscriptions & Streaming', iconClass: 'cat-entertainment', bucket: 'want', tag: 'SUBSCRIPTIONS ›' },
  transport: { key: 'transport', name: 'Transport & Commute', iconClass: 'cat-transport', bucket: 'need', tag: 'TRANSPORT ›' },
  travel: { key: 'travel', name: 'Travel & Holidays', iconClass: 'cat-travel', bucket: 'want', tag: 'TRAVEL ›' },
  card_bill: { key: 'card_bill', name: 'Debt, Loans & Card Bills', iconClass: 'cat-card', bucket: 'need', tag: 'DEBT & BILLS ›' },
  household_transfer: { key: 'household_transfer', name: 'Bank Transfers & Commitments', iconClass: 'cat-housing', bucket: 'need', tag: 'TRANSFERS ›' },
  shopping: { key: 'shopping', name: 'Shopping & Lifestyle', iconClass: 'cat-shopping', bucket: 'want', tag: 'SHOPPING ›' },
  health: { key: 'health', name: 'Health & Pharmacy', iconClass: 'cat-health', bucket: 'need', tag: 'HEALTH ›' },
  savings: { key: 'savings', name: 'Savings & Cash', iconClass: 'cat-savings', bucket: 'saving', tag: 'FINANCE ›' },
  other: { key: 'other', name: 'Everyday & Other', iconClass: 'cat-other', bucket: 'want', tag: 'EVERYDAY ›' }
};

export function formatMoney(val: number, sym = '€'): string {
  const n = Number.isFinite(val) ? Math.abs(val) : 0;
  return `${sym}${n.toLocaleString('en-IE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function formatMoneyInt(val: number, sym = '€'): string {
  const n = Number.isFinite(val) ? Math.round(Math.abs(val)) : 0;
  return `${sym}${n.toLocaleString('en-IE', { maximumFractionDigits: 0 })}`;
}

export function formatMoneyCompact(val: number, sym = '€'): string {
  const n = Number.isFinite(val) ? Math.abs(val) : 0;
  if (n >= 1000) {
    const k = n / 1000;
    const decimals = k >= 10 ? 1 : (Math.abs(Math.round(k * 10) - k * 10) < 0.05 ? 1 : 2);
    return `${sym}${k.toFixed(decimals).replace(/\.0+$/, '').replace(/(\.\d)0$/, '$1')}k`;
  }
  if (n >= 10) return `${sym}${Math.round(n)}`;
  return `${sym}${n.toFixed(2)}`;
}

function detectCSVDelimiter(text: string): string {
  const candidates = [',', ';', '\t'];
  const nonEmptyLines = text.split(/\r?\n/).filter(l => l.trim().length > 0);
  const sampleLines = nonEmptyLines.length <= 60
    ? nonEmptyLines
    : [...nonEmptyLines.slice(0, 30), ...nonEmptyLines.slice(Math.floor(nonEmptyLines.length / 2), Math.floor(nonEmptyLines.length / 2) + 30)];
  if (!sampleLines.length) return ',';
  let bestDelim = ',';
  let bestScore = -1;
  for (const delim of candidates) {
    const counts: number[] = [];
    for (const line of sampleLines) {
      let inQuotes = false;
      let count = 0;
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === '"') {
          if (inQuotes && line[i + 1] === '"') i++;
          else inQuotes = !inQuotes;
        } else if (!inQuotes && ch === delim) {
          count++;
        }
      }
      if (count >= 2) counts.push(count);
    }
    if (!counts.length) continue;
    counts.sort((a, b) => a - b);
    const median = counts[Math.floor(counts.length / 2)];
    const consistency = counts.filter(c => Math.abs(c - median) <= 1).length;
    const score = consistency * 10 + Math.min(median, 15);
    if (score > bestScore) {
      bestScore = score;
      bestDelim = delim;
    }
  }
  return bestDelim;
}

function tokenizeCSVRows(rawText: string, maxRows = 50000): string[][] {
  const text = rawText.replace(/^\uFEFF/, '');
  const delim = detectCSVDelimiter(text);
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delim) {
      row.push(field.trim());
      field = '';
    } else if (ch === '\r' || ch === '\n') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(field.trim());
      field = '';
      if (row.some(c => c.length > 0)) {
        rows.push(row);
        if (rows.length >= maxRows) break;
      }
      row = [];
    } else {
      field += ch;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field.trim());
    if (row.some(c => c.length > 0) && rows.length < maxRows) {
      rows.push(row);
    }
  }
  return rows;
}

export function makeCalDate(year: number, month: number, day: number): CalDate | null {
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) return null;
  if (year < 1995 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) return null;
  const utcMs = Date.UTC(year, month - 1, day);
  const check = new Date(utcMs);
  if (check.getUTCFullYear() !== year || check.getUTCMonth() + 1 !== month || check.getUTCDate() !== day) return null;
  const iso = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  return { year, month, day, epochDay: Math.floor(utcMs / 86400000), iso };
}

export function parseCalendarDate(raw: unknown, preferMDY = false): CalDate | null {
  if (!raw) return null;
  let s = String(raw).trim().replace(/^["']+|["']+$/g, '');
  if (!s) return null;

  s = s.replace(/^\d{1,2}:\d{2}(?::\d{2})?\s*,\s*/, '').replace(/^\d{1,2}:\d{2}(?::\d{2})?\s+(?=\d{1,4}[-/.])/, '').trim();
  if (!s) return null;

  let m = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:[T\s,].*)?$/);
  if (m) return makeCalDate(Number(m[1]), Number(m[2]), Number(m[3]));

  m = s.match(/^((?:19|20)\d{2})(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])$/);
  if (m) return makeCalDate(Number(m[1]), Number(m[2]), Number(m[3]));

  m = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})(?:[T\s,].*)?$/);
  if (m) {
    const a = Number(m[1]);
    const b = Number(m[2]);
    let y = Number(m[3]);
    if (y < 100) y += y >= 70 ? 1900 : 2000;
    if (a > 12 && b <= 12) return makeCalDate(y, b, a);
    if (b > 12 && a <= 12) return makeCalDate(y, a, b);
    return preferMDY ? makeCalDate(y, a, b) : makeCalDate(y, b, a);
  }

  m = s.match(/^(\d{1,2})[\s\-./]*([A-Za-z]{3,9})[\s\-.,/]*(\d{2,4})(?:[\sT,].*)?$/);
  if (m) {
    const day = Number(m[1]);
    const mon = MONTH_NAME_MAP[m[2].toLowerCase()];
    let y = Number(m[3]);
    if (y < 100) y += y >= 70 ? 1900 : 2000;
    if (mon) return makeCalDate(y, mon, day);
  }

  m = s.match(/^([A-Za-z]{3,9})[\s\-./]+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{2,4})(?:[\sT,].*)?$/);
  if (m) {
    const mon = MONTH_NAME_MAP[m[1].toLowerCase()];
    const day = Number(m[2]);
    let y = Number(m[3]);
    if (y < 100) y += y >= 70 ? 1900 : 2000;
    if (mon) return makeCalDate(y, mon, day);
  }

  return null;
}

function detectInlineCurrency(raw: unknown): string | null {
  if (!raw) return null;
  const s = String(raw);
  if (s.includes('€') || /\bEUR\b/i.test(s)) return 'EUR';
  if (s.includes('£') || /\bGBP\b/i.test(s)) return 'GBP';
  if (/\bUSD\b|US\$/i.test(s) || (s.includes('$') && !/CA\$|A\$|NZ\$/i.test(s))) return 'USD';
  if (/\bCHF\b/i.test(s)) return 'CHF';
  if (/zł|\bPLN\b/i.test(s)) return 'PLN';
  return null;
}

export function parseNumericAmount(raw: unknown): number {
  if (raw === null || raw === undefined) return NaN;
  let s = String(raw).trim();
  if (!s || s === '-' || s === '—' || s === '--') return NaN;

  let negative = false;
  if (/^\(.*\)$/.test(s)) {
    negative = true;
    s = s.slice(1, -1).trim();
  }
  if (/\b(DR|DEBIT)\s*$/i.test(s)) {
    negative = true;
    s = s.replace(/\b(DR|DEBIT)\s*$/i, '').trim();
  } else if (/\b(CR|CREDIT)\s*$/i.test(s)) {
    s = s.replace(/\b(CR|CREDIT)\s*$/i, '').trim();
  }
  if (s.endsWith('-')) {
    negative = true;
    s = s.slice(0, -1).trim();
  }
  if (s.startsWith('-')) {
    negative = true;
    s = s.slice(1).trim();
  } else if (s.startsWith('+')) {
    s = s.slice(1).trim();
  }

  s = s.replace(/[€£$¥₹]|CHF|EUR|GBP|USD|PLN|CAD|AUD/gi, '').replace(/[\s\u00A0']/g, '');
  if (!s || !/\d/.test(s)) return NaN;

  const lastComma = s.lastIndexOf(',');
  const lastDot = s.lastIndexOf('.');
  if (lastComma !== -1 && lastDot !== -1) {
    if (lastComma > lastDot) {
      s = s.replace(/\./g, '').replace(',', '.');
    } else {
      s = s.replace(/,/g, '');
    }
  } else if (lastComma !== -1) {
    const afterComma = s.slice(lastComma + 1);
    const commaCount = (s.match(/,/g) || []).length;
    if (commaCount === 1 && afterComma.length <= 2) {
      s = s.replace(',', '.');
    } else {
      s = s.replace(/,/g, '');
    }
  }

  if (!/^\d+(?:\.\d+)?$/.test(s)) return NaN;
  const val = parseFloat(s);
  if (!Number.isFinite(val)) return NaN;
  return negative ? -val : val;
}

function extractAmountAndCurrency(raw: unknown): { amount: number; currency: string | null } {
  if (raw === null || raw === undefined) return { amount: NaN, currency: null };
  const str = String(raw).trim();
  if (!str) return { amount: NaN, currency: null };

  const dualMatch = str.match(/^(.*\d[^()]*)\(([-+€£$¥₹A-Za-z\s\d,.']+)\)\s*$/);
  if (dualMatch) {
    const outerPart = dualMatch[1].trim();
    const innerPart = dualMatch[2].trim();
    const innerCurr = detectInlineCurrency(innerPart);
    const innerVal = parseNumericAmount(innerPart);
    if (Number.isFinite(innerVal) && innerCurr) {
      return { amount: innerVal, currency: innerCurr };
    }
    return { amount: parseNumericAmount(outerPart), currency: detectInlineCurrency(outerPart) };
  }

  return { amount: parseNumericAmount(str), currency: detectInlineCurrency(str) };
}

function normalizeHeaderCell(cell: unknown): string {
  return String(cell || '')
    .toLowerCase()
    .replace(/^["']+|["']+$/g, '')
    .replace(/[_\-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

interface CSVSchema {
  headerRow: number;
  startRow: number;
  bankLabel: string | null;
  isSavingsStatement: boolean;
  interestRateIdx: number;
  dateIndices: number[];
  merchantIndices: number[];
  descIndices: number[];
  debitIdx: number;
  creditIdx: number;
  amountIdx: number;
  amountIncludesFee: boolean;
  amountHeaderNorm: string | null;
  debitHeaderNorm: string | null;
  feeIdx: number;
  balanceIdx: number;
  currencyIdx: number;
  categoryIdx: number;
  typeIdx: number;
  stateIdx: number;
  headerCurrencyHint: string | null;
}

function detectCSVSchema(rows: string[][], fileName = ''): CSVSchema | null {
  const norm = normalizeHeaderCell;
  const safeFile = String(fileName || '');
  const preambleText = rows.slice(0, Math.min(rows.length, 30)).map(r => (r || []).join(' ')).join('\n');
  const hasN26Preamble = /bank\s+statement\s+nr\.|ntsbdeb1|\bn26\s+bank\b|\bn26\s+gmbh\b/i.test(preambleText) || /\bn26\b/i.test(safeFile);
  const hasPtsbPreamble = /general\s+details|report\s+printed\s+date|permanent\s+tsb|\bopen24\b/i.test(preambleText) || /\bptsb\b|\bopen24\b/i.test(safeFile);

  const maxScan = Math.min(rows.length, 1500);
  let bestSchema: CSVSchema | null = null;
  let bestScore = 0;

  for (let r = 0; r < maxScan; r++) {
    const rawRow = rows[r];
    if (!rawRow || rawRow.length < 2) continue;
    const headers = rawRow.map(norm);

    const dateCols: Array<{ idx: number; h: string }> = [];
    const merchantCols: number[] = [];
    const descCols: number[] = [];
    let debitIdx = -1;
    let creditIdx = -1;
    let amountIdx = -1;
    let amountIncludesFee = false;
    let feeIdx = -1;
    let balanceIdx = -1;
    let currencyIdx = -1;
    let categoryIdx = -1;
    let typeIdx = -1;
    let stateIdx = -1;
    let interestRateIdx = -1;
    let headerCurrencyHint: string | null = null;

    headers.forEach((h, idx) => {
      if (!h) return;
      if (/^(completed date|processed|started date|transaction date|trans date|booking date|posted transactions date|posting date|value date|interest date|date|timestamp|datum|fecha)$/.test(h) ||
          (h.includes('date') && !h.includes('update') && !h.includes('birth') && !h.includes('opening') && !h.includes('closing') && !h.includes('printed'))) {
        dateCols.push({ idx, h });
      }

      if (/^(merchant|merchant name|partner name|partner|payee|payee name|counterparty|beneficiary|vendor|retailer|shop|name)$/.test(h)) {
        merchantCols.push(idx);
      } else if (/^(description|description ?1|description ?2|description ?3|details|transaction details|narrative|payment reference|reference|memo|particulars|purpose|text|note|notes)$/.test(h) ||
                 (h.startsWith('description') && !h.includes('symbol'))) {
        descCols.push(idx);
      }

      if (interestRateIdx === -1 && (/^(gross interest rate earned|interest rate|aer)$/.test(h) || h.includes('interest rate'))) {
        interestRateIdx = idx;
      }

      const isCombinedInOut = /\b(?:money|paid|cash)\s+in\s*[/&]?\s*out\b|^in\s*[/&]\s*out$/.test(h);

      if (isCombinedInOut) {
        if (amountIdx === -1) {
          amountIdx = idx;
          amountIncludesFee = true;
        }
      } else {
        if (debitIdx === -1 && (/^(debit|debit amount|paid out|money out|outflow|withdrawn|withdrawal|withdrawals|dr amount|spent|charges?)$/.test(h) || /^debit\b|^paid out\b|^money out\b|^outflow\b|^withdrawn\b/.test(h))) {
          debitIdx = idx;
        } else if (creditIdx === -1 && (/^(credit|credit amount|paid in|money in|inflow|deposit|deposits|lodgement|lodgements|cr amount|received)$/.test(h) || /^credit\b|^paid in\b|^money in\b|^inflow\b/.test(h))) {
          creditIdx = idx;
        }

        if (/^(amount|transaction amount|billing amount|value|total|net amount|eur|gbp|usd)$/.test(h) ||
            /^amount\s*\([a-z€£$]{1,4}\)$/.test(h) ||
            (h.startsWith('amount') && !h.includes('original') && !h.includes('foreign') && debitIdx !== idx && creditIdx !== idx)) {
          if (amountIdx === -1) amountIdx = idx;
          const curMatch = h.match(/\((eur|gbp|usd|chf|pln)\)/i) || h.match(/^(eur|gbp|usd)$/i);
          if (curMatch) headerCurrencyHint = curMatch[1].toUpperCase();
        }
      }

      if (feeIdx === -1 && /^(fee|fees|charge fee|commission)$/.test(h)) feeIdx = idx;
      if (balanceIdx === -1 && (/^(balance|running balance|running bal|account balance|closing balance|available balance|bal)$/.test(h) || h.endsWith(' balance') || h.endsWith(' bal'))) balanceIdx = idx;
      if (currencyIdx === -1 && /^(currency|posted currency|billing currency|ccy|curr)$/.test(h)) currencyIdx = idx;
      if (categoryIdx === -1 && /^(category|spending category|merchant category|subcategory)$/.test(h)) categoryIdx = idx;
      if (typeIdx === -1 && /^(type|transaction type|txn type|dr\/cr|d\/c|credit\/debit|direction|indicator)$/.test(h)) typeIdx = idx;
      if (stateIdx === -1 && /^(state|status|transaction status)$/.test(h)) stateIdx = idx;
    });

    const hasDate = dateCols.length > 0;
    const hasMoney = amountIdx !== -1 || debitIdx !== -1 || creditIdx !== -1;
    const hasText = merchantCols.length > 0 || descCols.length > 0;

    if (hasDate && hasMoney) {
      let score = 10 + (hasText ? 6 : 0) + (balanceIdx !== -1 ? 2 : 0) + (categoryIdx !== -1 ? 1 : 0);
      dateCols.sort((a, b) => {
        const rank = (name: string) => {
          if (/^(completed date|processed|posted transactions date|booking date|transaction date|trans date|date)$/.test(name)) return 0;
          if (/^(started date|posting date)$/.test(name)) return 1;
          return 2;
        };
        return rank(a.h) - rank(b.h);
      });

      let bankLabel: string | null = null;
      let isSavingsStatement = false;
      const headerJoin = headers.join('|');

      if (headerJoin.includes('gross interest rate earned') && headerJoin.includes('money in') && headerJoin.includes('money out')) {
        bankLabel = 'Revolut Savings';
        isSavingsStatement = true;
        score += 7;
      } else if (headerJoin.includes('started date') && headerJoin.includes('state') && headerJoin.includes('product')) {
        bankLabel = 'Revolut';
        score += 5;
      } else if (headerJoin.includes('money in/out') && (headerJoin.includes('tax withheld') || headerJoin.includes('other taxes'))) {
        bankLabel = 'Revolut';
        score += 6;
      } else if (headers.includes('masked card number') && (headers.includes('processed') || headerJoin.includes('transaction date/time') || (headerJoin.includes('paid out') && headerJoin.includes('posted currency')))) {
        bankLabel = 'AIB Credit Card';
        score += 6;
      } else if (headers.includes('masked card number') && headerJoin.includes('posted transactions date')) {
        bankLabel = 'AIB Savings';
        isSavingsStatement = true;
        score += 6;
      } else if (headerJoin.includes('posted transactions date') || headerJoin.includes('posted account')) {
        const firstDataAcct = String((rows[r + 1] || [])[0] || '');
        if (/\*/.test(firstDataAcct) || /\b(online\s+saver|demand\s+deposit|savings\s+account)\b/i.test(preambleText)) {
          bankLabel = 'AIB Savings';
          isSavingsStatement = true;
          score += 6;
        } else {
          bankLabel = 'AIB';
          score += 5;
        }
      } else if ((headerJoin.includes('outflow') && headerJoin.includes('inflow')) || (headerJoin.includes('withdrawn') && headerJoin.includes('paid in'))) {
        bankLabel = 'PTSB';
        score += 5;
      } else if (headers.includes('details') && debitIdx !== -1 && creditIdx !== -1 && balanceIdx !== -1) {
        let sawPtsbNamedDate = false;
        const dCol = dateCols[0].idx;
        for (let sr = r + 1; sr < Math.min(rows.length, r + 16); sr++) {
          const sampleCell = String((rows[sr] || [])[dCol] || '').trim();
          if (/^\d{1,2}[\s\-]*[A-Za-z]{3}[\s\-]*\d{2,4}$/.test(sampleCell)) {
            sawPtsbNamedDate = true;
            break;
          }
        }
        bankLabel = (sawPtsbNamedDate || hasPtsbPreamble) ? 'PTSB' : 'Bank of Ireland';
        score += 4;
      } else if (headers.includes('money out') && headers.includes('money in') && balanceIdx !== -1 && !headers.includes('emoji') && !headers.includes('transaction id')) {
        bankLabel = 'PTSB';
        score += 4;
      } else if (headerJoin.includes('partner name') || headerJoin.includes('partner iban') || (headers.includes('payee') && headers.includes('payment reference') && (headerJoin.includes('amount (eur)') || headerJoin.includes('foreign currency'))) || (hasN26Preamble && (headers.includes('booking date') || headers.includes('amount')))) {
        bankLabel = 'N26';
        score += 5;
      } else if (headers.includes('account') && headers.includes('name') && (headers.includes('counterparty') || headers.includes('interest date'))) {
        bankLabel = 'Bunq';
        score += 5;
      } else if ((headers.includes('emoji') && (headerJoin.includes('money out') || headerJoin.includes('local amount') || headerJoin.includes('notes and #tags') || headers.includes('amount'))) ||
                 (headers.includes('transaction id') && headers.includes('time') && headers.includes('name') && headers.includes('currency'))) {
        bankLabel = 'Monzo';
        score += 5;
      } else if (headers.includes('transaction type') && headers.includes('paid out') && headers.includes('paid in') && !headers.includes('masked card number')) {
        bankLabel = 'Monzo';
        headerCurrencyHint = headerCurrencyHint || 'GBP';
        score += 5;
      } else if (headers.includes('paid out') && headers.includes('paid in') && (headers.includes('type') || headerJoin.includes('transactions')) && !headers.includes('masked card number')) {
        bankLabel = 'Nationwide';
        headerCurrencyHint = headerCurrencyHint || 'GBP';
        score += 4;
      } else if (hasPtsbPreamble) {
        bankLabel = 'PTSB';
      } else if (hasN26Preamble) {
        bankLabel = 'N26';
      } else if (/^account-statement_/i.test(safeFile)) {
        bankLabel = 'Revolut';
      }

      if (score > bestScore) {
        bestScore = score;
        bestSchema = {
          headerRow: r,
          startRow: r + 1,
          bankLabel,
          isSavingsStatement,
          interestRateIdx,
          dateIndices: dateCols.map(d => d.idx),
          merchantIndices: merchantCols,
          descIndices: descCols,
          debitIdx,
          creditIdx,
          amountIdx,
          amountIncludesFee,
          amountHeaderNorm: amountIdx !== -1 ? headers[amountIdx] : null,
          debitHeaderNorm: debitIdx !== -1 ? headers[debitIdx] : null,
          feeIdx,
          balanceIdx,
          currencyIdx,
          categoryIdx,
          typeIdx,
          stateIdx,
          headerCurrencyHint
        };
      }
    }
  }

  if (bestSchema) return bestSchema;

  const r0 = rows[0] || [];

  // Fallback 1: Headerless AIB family
  if (r0.length >= 6 && !parseCalendarDate(r0[0]) && (parseCalendarDate(r0[1]) || parseCalendarDate(r0[2]))) {
    if (r0.length === 9 && parseCalendarDate(r0[2])) {
      return {
        headerRow: -1, startRow: 0, bankLabel: 'AIB Credit Card', isSavingsStatement: false, interestRateIdx: -1,
        dateIndices: [2, 1], merchantIndices: [], descIndices: [3], debitIdx: 4, creditIdx: 5, amountIdx: -1,
        amountIncludesFee: false, amountHeaderNorm: null, debitHeaderNorm: null, feeIdx: -1, balanceIdx: -1,
        currencyIdx: 6, categoryIdx: 8, typeIdx: 7, stateIdx: -1, headerCurrencyHint: null
      };
    }

    if (r0.length === 7 && parseCalendarDate(r0[1])) {
      const col0 = String(r0[0] || '');
      const isMaskedSavings = /\*/.test(col0);
      return {
        headerRow: -1, startRow: 0, bankLabel: isMaskedSavings ? 'AIB Savings' : 'AIB', isSavingsStatement: isMaskedSavings,
        interestRateIdx: -1, dateIndices: [1], merchantIndices: [], descIndices: [2], debitIdx: 3, creditIdx: 4,
        amountIdx: -1, amountIncludesFee: false, amountHeaderNorm: null, debitHeaderNorm: null, feeIdx: -1,
        balanceIdx: 5, currencyIdx: -1, categoryIdx: -1, typeIdx: 6, stateIdx: -1, headerCurrencyHint: 'EUR'
      };
    }

    if (parseCalendarDate(r0[1])) {
      return {
        headerRow: -1, startRow: 0, bankLabel: 'AIB', isSavingsStatement: false, interestRateIdx: -1,
        dateIndices: [1], merchantIndices: [], descIndices: [2, 3, 4].filter(i => i < r0.length), debitIdx: 5,
        creditIdx: r0.length > 6 ? 6 : -1, amountIdx: -1, amountIncludesFee: false, amountHeaderNorm: null,
        debitHeaderNorm: null, feeIdx: -1, balanceIdx: r0.length > 7 ? 7 : -1, currencyIdx: r0.length > 8 ? 8 : -1,
        categoryIdx: -1, typeIdx: r0.length > 9 ? 9 : -1, stateIdx: -1, headerCurrencyHint: null
      };
    }
  }

  // Fallback 2: Headerless 5-col BOI / PTSB
  if (r0.length === 5 && parseCalendarDate(r0[0])) {
    const sampleCount = Math.min(rows.length, 15);
    let validFiveCol = 0;
    let sawPtsbNamedDate = false;
    const isNumOrBlank = (v: string) => {
      const s = String(v || '').trim();
      return !s || s === '-' || s === '—' || Number.isFinite(parseNumericAmount(s));
    };
    for (let i = 0; i < sampleCount; i++) {
      const sr = rows[i];
      if (!sr || sr.length !== 5) continue;
      if (parseCalendarDate(sr[0]) && isNumOrBlank(sr[2]) && isNumOrBlank(sr[3]) && isNumOrBlank(sr[4])) {
        validFiveCol++;
        if (/^\d{1,2}[\s\-]*[A-Za-z]{3}[\s\-]*\d{2,4}$/.test(String(sr[0] || '').trim())) {
          sawPtsbNamedDate = true;
        }
      }
    }
    if (validFiveCol > 0 && validFiveCol >= Math.ceil(sampleCount * 0.6)) {
      return {
        headerRow: -1, startRow: 0, bankLabel: (sawPtsbNamedDate || hasPtsbPreamble) ? 'PTSB' : 'Bank of Ireland',
        isSavingsStatement: false, interestRateIdx: -1, dateIndices: [0], merchantIndices: [], descIndices: [1],
        debitIdx: 2, creditIdx: 3, amountIdx: -1, amountIncludesFee: false, amountHeaderNorm: null, debitHeaderNorm: null,
        feeIdx: -1, balanceIdx: 4, currencyIdx: -1, categoryIdx: -1, typeIdx: -1, stateIdx: -1, headerCurrencyHint: 'EUR'
      };
    }
  }

  // Fallback 3: Generic 3+ col headerless
  if (r0.length >= 3) {
    let inferredDate = -1;
    let inferredAmt = -1;
    const inferredDescSet = new Set<number>();
    for (let rIdx = 0; rIdx < Math.min(rows.length, 15); rIdx++) {
      const sr = rows[rIdx] || [];
      for (let i = 0; i < sr.length; i++) {
        const cell = String(sr[i] || '').trim();
        if (!cell) continue;
        if (inferredDate === -1 && parseCalendarDate(cell)) {
          inferredDate = i;
        } else if (i !== inferredDate && inferredAmt === -1 && Number.isFinite(parseNumericAmount(cell)) && /\d/.test(cell)) {
          inferredAmt = i;
        } else if (i !== inferredDate && i !== inferredAmt && /[A-Za-z]/.test(cell) && !Number.isFinite(parseNumericAmount(cell))) {
          inferredDescSet.add(i);
        }
      }
    }
    const inferredDesc = Array.from(inferredDescSet);
    if (inferredDate !== -1 && inferredAmt !== -1 && inferredDesc.length > 0) {
      return {
        headerRow: -1, startRow: 0, bankLabel: null, isSavingsStatement: false, interestRateIdx: -1,
        dateIndices: [inferredDate], merchantIndices: [inferredDesc[0]], descIndices: inferredDesc.slice(1),
        debitIdx: -1, creditIdx: -1, amountIdx: inferredAmt, amountIncludesFee: false, amountHeaderNorm: null,
        debitHeaderNorm: null, feeIdx: -1, balanceIdx: -1, currencyIdx: -1, categoryIdx: -1, typeIdx: -1, stateIdx: -1,
        headerCurrencyHint: null
      };
    }
  }

  return null;
}

const CANONICAL_BRANDS: Array<[RegExp, string]> = [
  [/\bpaypal\s*\*\s*now\b|\bnow\s*tv\b/i, 'NOW TV'],
  [/\b123\s*-?\s*ink(?:\.ie)?\b/i, '123ink'],
  [/\b123\.ie\b/i, '123.ie Insurance'],
  [/\btesco\s*mobile\b/i, 'Tesco Mobile'],
  [/\btesco\b/i, 'Tesco'],
  [/\bdunnes\b/i, 'Dunnes Stores'],
  [/\bsupervalu\b/i, 'SuperValu'],
  [/\blidl\b/i, 'Lidl'],
  [/\baldi\b/i, 'Aldi'],
  [/\b(?:marks\s*&\s*spencer|m&s)\b/i, 'Marks & Spencer'],
  [/\bcentra\b/i, 'Centra'],
  [/\beurospar\b|\bspar\b/i, 'SPAR'],
  [/\bsainsbury/i, "Sainsbury's"],
  [/\bwaitrose\b/i, 'Waitrose'],
  [/\bdeliveroo\b/i, 'Deliveroo'],
  [/\bjust\s*eat\b/i, 'Just Eat'],
  [/\buber\s*\*?\s*eats\b/i, 'Uber Eats'],
  [/\buber\b/i, 'Uber'],
  [/\bfreenow\b|\bfree\s*now\b/i, 'FREENOW'],
  [/\bstarbucks\b/i, 'Starbucks'],
  [/\binsomnia\b/i, 'Insomnia Coffee'],
  [/\bcosta\b/i, 'Costa Coffee'],
  [/\b3fe\b/i, '3fe Coffee'],
  [/\bbutlers\s+pantry\b|\bbutler's\s+pantry\b/i, "The Butler's Pantry"],
  [/\bbutlers\b/i, 'Butlers Chocolate Café'],
  [/\bcaff[eè]\s*nero\b/i, 'Caffè Nero'],
  [/\bpret\s*a\s*manger\b|\bpret\b/i, 'Pret A Manger'],
  [/\bmcdonald/i, "McDonald's"],
  [/\bnando/i, "Nando's"],
  [/\bboojum\b/i, 'Boojum'],
  [/\bdomino/i, "Domino's"],
  [/\bnetflix\b/i, 'Netflix'],
  [/\bspotify\b/i, 'Spotify'],
  [/\bhbo\s*max\b/i, 'HBO Max'],
  [/\bdisney\s*store\b/i, 'Disney Store'],
  [/\bdisney\s*\+|disney\s*plus|\bdisneyplus\b/i, 'Disney+'],
  [/\bapple\.com\/bill\b|\bapple\s*services\b|\bicloud\b|\bapple\s*music\b/i, 'Apple Services'],
  [/\byoutube\b/i, 'YouTube Premium'],
  [/\bchatgpt\b|\bopenai\b/i, 'OpenAI / ChatGPT'],
  [/\banthropic\b|\bclaude\.ai\b/i, 'Claude AI'],
  [/\bamazon\s*prime\b|\bprime\s*video\b/i, 'Amazon Prime'],
  [/\bamzn\b|\bamazon\b/i, 'Amazon'],
  [/\belectric\s*irela(?:nd)?\b/i, 'Electric Ireland'],
  [/\bbord\s*g[aá]is\b/i, 'Bord Gáis Energy'],
  [/\bsse\s*airtricity\b|\bairtricity\b/i, 'SSE Airtricity'],
  [/\benergia\b/i, 'Energia'],
  [/\bflogas\b/i, 'Flogas'],
  [/\bprepay\s*power\b/i, 'PrePayPower'],
  [/\bpinergy\b/i, 'Pinergy'],
  [/\byuno\s*energy\b|\byuno\b/i, 'Yuno Energy'],
  [/\bcommunity\s*power\b/i, 'Community Power'],
  [/\boctopus\s*energy\b/i, 'Octopus Energy'],
  [/\bphonewatch\b/i, 'PhoneWatch'],
  [/\bverisure\b/i, 'Verisure'],
  [/\bsimplisafe\b/i, 'SimpliSafe'],
  [/\bcity\s*bin\b/i, 'The City Bin Co'],
  [/\bpanda\s*(?:waste|power)\b|^panda$/i, 'Panda Waste'],
  [/\bgreyhound\s*(?:recycling|household)\b/i, 'Greyhound Recycling'],
  [/\bthorntons\s*recycling\b/i, 'Thorntons Recycling'],
  [/\bbarna\s*recycling\b/i, 'Barna Recycling'],
  [/\bclean\s*ireland\b/i, 'Clean Ireland'],
  [/\bvirgin\s*media\b/i, 'Virgin Media'],
  [/\bvodafone\b/i, 'Vodafone'],
  [/\bthree\s*ireland\b|\b3\s*ireland\b|\bthree\.ie\b/i, 'Three'],
  [/\beir\b/i, 'eir'],
  [/\bsky\s*(?:ireland|uk|digital|tv|broadband|mobile)\b|^sky$/i, 'Sky'],
  [/\bgomo\b/i, 'GoMo'],
  [/\bclear\s*mobile\b/i, 'Clear Mobile'],
  [/\b48\.ie\b|\b48\s*months\b/i, '48 Mobile'],
  [/\ban\s*post\s*mobile\b/i, 'An Post Mobile'],
  [/\blycamobile\b|\blyca\s*mobile\b/i, 'Lycamobile'],
  [/\bgiffgaff\b/i, 'giffgaff'],
  [/\bdigiweb\b/i, 'Digiweb'],
  [/\bpure\s*telecom\b/i, 'Pure Telecom'],
  [/\bimagine\s*broadband\b/i, 'Imagine Broadband'],
  [/\baxa\b/i, 'AXA Insurance'],
  [/\baviva\b/i, 'Aviva Insurance'],
  [/\ballianz\b/i, 'Allianz Insurance'],
  [/\bzurich\b/i, 'Zurich Insurance'],
  [/\bfbd\s*insurance\b|\bfbd\b/i, 'FBD Insurance'],
  [/\bliberty\s*insurance\b/i, 'Liberty Insurance'],
  [/\bits4women\b/i, 'its4women'],
  [/\bthe\s*aa\b|\baa\s*(?:ireland|membership|roadside|insurance)\b/i, 'The AA'],
  [/\birish\s*life\s*health\b/i, 'Irish Life Health'],
  [/\bvhi\b/i, 'VHI Healthcare'],
  [/\blaya\b/i, 'Laya Healthcare'],
  [/\bflyefit\b/i, 'FLYEfit'],
  [/\bpuregym\b/i, 'PureGym'],
  [/\bwestwood\b/i, 'Westwood Club'],
  [/\bcenter\s*parcs\b/i, 'Center Parcs'],
  [/\btfi\s*leap\b|\bleap\s*card\b/i, 'TFI Leap Card'],
  [/\birish\s*rail\b|\biarnrod\b/i, 'Irish Rail'],
  [/\bdublin\s+port\s+tunnel\b/i, 'Dublin Port Tunnel'],
  [/\byourparkingspace\b/i, 'YourParkingSpace'],
  [/\bryanair\b/i, 'Ryanair'],
  [/\baer\s*lingus\b|\baerlingus\b/i, 'Aer Lingus'],
  [/\bcircle\s*k\b/i, 'Circle K'],
  [/\bapplegreen\b/i, 'Applegreen'],
  [/\bpenneys\b|\bprimark\b/i, 'Penneys'],
  [/\bzara\b/i, 'Zara'],
  [/\basos\b/i, 'ASOS'],
  [/\bikea\b/i, 'IKEA'],
  [/\bmater\s+private\b/i, 'Mater Private'],
  [/\bboots\b/i, 'Boots'],
  [/\baib\s+card\s+pymt\b/i, 'AIB Credit Card D/D'],
  [/\brevolut\s+credit\b/i, 'Revolut Credit Card'],
  [/\brevolut\s+loan\b/i, 'Revolut Personal Loan'],
  [/\bcard\s+pymt\b/i, 'Credit Card D/D'],
  [/\btutao\b|\btuta\s*mail\b/i, 'Tuta Mail (Tutao)'],
  [/\bproton\s*(?:mail|vpn|ag)\b/i, 'Proton'],
  [/\bnational\s+lottery\b|\bpremier\s+lotteries\b/i, 'National Lottery'],
  [/\bstamp\s+duty\b/i, 'Gov Card Stamp Duty'],
  [/\b(?:revolut\b.*\b(?:metal|premium|plus|ultra)\b|(?:metal|premium|plus|ultra)\s+plan(?:\s+fee)?\b|plus\s+repricing.*plan\s+fee\b)/i, 'Revolut Plan']
];

export function cleanMerchantName(primaryRaw: string, secondaryRaw: string, amountMag = 0): string {
  const combined = `${primaryRaw || ''} ${secondaryRaw || ''}`.trim();

  if (/^apple$/i.test(String(primaryRaw || secondaryRaw || '').trim())) {
    return amountMag > 35 ? 'Apple Store' : 'Apple Services';
  }

  for (const [regex, brand] of CANONICAL_BRANDS) {
    if (regex.test(combined)) return brand;
  }

  let s = String(primaryRaw || secondaryRaw || 'Card Purchase').trim();
  s = s
    .replace(/^(?:POS|ATM)\d{1,2}[A-Z]{3}\s+/i, '')
    .replace(/^\*(?:MOBI|TPP|POS)\s+/i, '')
    .replace(/^(?:VDP|VDC|CNC|POS|DEB|CHG|BPM|FPO|CPT|TFR)[-\s]+/i, '')
    .replace(/^(?:D\/D|DD|SO|STO|DIRECT DEBIT|STANDING ORDER|CARD PAYMENT TO|PAYMENT TO|PAYMENT FROM|TRANSFER TO|TRANSFER FROM|SEPA CREDIT FROM|PURCHASE AT|CONTACTLESS)\s+/i, '')
    .replace(/^(?:SQ|SUMUP|NYX|ZETTLE|IZ|PAYPAL|STRIPE|GOOGLE|CRV)\s*\*\s*/i, '')
    .replace(/^www\.([a-z0-9-]+)\.[a-z.]+\*.*$/i, '$1')
    .replace(/\*[A-Za-z\s]+$/, '')
    .replace(/\s*\*\s*$/, '')
    .replace(/\s+SEPA\s+DD\b.*$/i, '')
    .replace(/\bIE\d{6,}[A-Z0-9]*\b/gi, ' ')
    .replace(/\bNOTPROVIDED\b/gi, ' ')
    .replace(/\s+Ltd\.?$/i, '')
    .replace(/\b\d{1,2}[A-Z]{3}\d{0,4}\b/gi, ' ')
    .replace(/\b(?:XX+|ending\s+in\s+)\d{2,4}\b/gi, ' ')
    .replace(/\s+(?:IRL|[A-Z]{2})\s*$/i, (m) => (/^(?:\s+(?:IRL|IE|UK|GB|US|NL|DE|FR|ES|LU|LT))$/i.test(m) ? '' : m))
    .replace(/[#*]+\d+/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();

  if (!s) s = String(secondaryRaw || primaryRaw || 'General Spend').trim();
  if (s.length > 32) s = s.slice(0, 32).trim();

  const upperCheck = s.replace(/^Transfer\s+to\s+/i, '');
  if (upperCheck === upperCheck.toUpperCase() && /[A-Z]{3}/.test(upperCheck)) {
    const keepUpper = new Set(['ESB', 'AA', 'HSE', 'NCT', 'TFI', 'BOI', 'AIB', 'PTSB', 'KFC', 'IKEA', 'ASOS', 'SPAR', 'ATM', 'DART', 'LUAS', 'GAA', 'UCD', 'TCD', 'DCU', 'NHS', 'TFL']);
    s = s.split(/\s+/).map(w => {
      const clean = w.replace(/[^A-Z0-9]/gi, '');
      if (keepUpper.has(clean.toUpperCase())) return w.toUpperCase();
      return w.split("'").map(part => part ? (part.charAt(0).toUpperCase() + part.slice(1).toLowerCase()) : '').join("'");
    }).join(' ');
  }
  return s || 'Card Spend';
}

const TRANSFER_REGEX = /\b(internal transfer|inter-account|between accounts|own account|top-?up|top\s+up|card topup|open banking top|apple\s+pay\s+top|google\s+pay\s+top|auto\s+top-?up|easy\s+bank\s+transfer|revolut top|wise top|monzo top|monzo\.me|currency exchange|exchanged to|fx transfer|(?:to|from)\s+(?:instant\s+access\s+)?savings|instant\s+access\s+savings|flexible\s+cash\s+funds|pocket\s+withdrawal|(?:to|from)\s+pocket\b|to\s+(?:eur|gbp|usd|holiday|rainy|emergency|tax|wedding|car|home)?\s*(?:pocket|vault|saver|savings)|from\s+(?:pocket|vault|savings)|savings\s+(?:vault|pocket|deposit|transfer)|to\s+investment\s+account|revolut\s+digital\s+assets|stichting\s+degiro|degiro|trading\s*212|lightyear|vanguard|interactive brokers|ibkr|etoro|coinbase|payment\s*-\s*thank\s*you|direct\s*debit\s*-\s*thank\s*you|online\s*payment\s*-\s*thank\s*you)\b|^to\s+(?:eur|gbp|usd|chf|pln)\s+\S+|(?:^|\s)\*mobi\s+joint\b|\bjoint\s+account\b/i;
const NEOBANK_SELF_FUND_REGEX = /^(monzo|revolut|wise|transferwise|bunq|n26)$/i;
const OWN_BANK_SELF_TOPUP_REGEX = /^(?:(?:payment|transfer|top-?up|bank\s+transfer)\s+(?:from|to)\s+)?(?:aib|allied\s+irish\s+banks?|bank\s+of\s+ireland|boi|ptsb|permanent\s+tsb|ebs|ulster\s+bank|n26|bunq|monzo|starling|revolut|wise|transferwise|barclays|hsbc|natwest|lloyds|halifax|nationwide|santander)(?:\s+(?:ie|irl|uk|account|current|iban|plc|dac))?$/i;
const EXPENSE_OVERRIDE_REGEX = /\b(rent|landlord|mortgage|home loan|loan repayment|vodafone|three|eir|gomo|clear\s*mobile|phonewatch|verisure|simplisafe|tesco|leap|tfi|electric|bord g[aá]is|airtricity|energia|virgin|sky|insurance|metal plan|premium plan|plus plan|ultra plan|revolut plan|account fee|monthly fee|stamp duty)\b/i;

const SUBSCRIPTION_MERCHANT_REGEX = /\bdisney\s*\+|\b(netflix|spotify|hbo\s*max|disney\s*plus|disneyplus|apple\s*services|apple\.com\/bill|icloud|apple\s*music|youtube|amazon\s*prime|prime\s*video|audible|kindle|openai|chatgpt|claude|anthropic|github|microsoft\s*365|adobe|canva|notion|dropbox|google\s*(?:one|storage|play)|tutao|tuta\s*mail|proton(?:\s*mail|\s*vpn|\s*ag)?|1password|bitwarden|nordvpn|expressvpn|surfshark|mullvad|squarespace|vercel|cloudflare|namecheap|godaddy|linear|figma|zoom|slack|setapp|cursor|replit|supabase|railway|digitalocean|strava|whoop|garmin|fitbit|peloton|headspace|calm|duolingo|babbel|coursera|udemy|linkedin|patreon|substack|irish\s*times|nytimes|financial\s*times|playstation|xbox|nintendo|steam|now\s*tv|dazn|paramount|crunchyroll|flyefit|puregym|ben\s*dunne|westwood|gym|fitness|revolut\s*plan|metal\s*plan|premium\s*plan|plus\s*plan|render)\b/i;
const VIDEO_STREAM_REGEX = /\bdisney\s*\+|\b(netflix|hbo\s*max|disney\s*plus|disneyplus|amazon\s*prime|prime\s*video|apple\s*tv|now\s*tv|youtube\s*premium|paramount|dazn|crunchyroll)\b/i;
const AUDIO_CLOUD_REGEX = /\b(spotify|apple\s*services|apple\.com\/bill|apple\s*music|youtube|audible|deezer|tidal|icloud|google\s*one|dropbox)\b/i;
const TAX_AUTHORITY_REGEX = /\b(revenue\.ie|revenue\s*commissioners|collector\s*general|hmrc\b|hm\s*revenue|irs\s*treasury)\b/i;

function isInternalTransferFlow(
  merchant: string,
  fullDesc: string,
  csvCategory: string,
  rawType: string,
  holderTokens: { first: string; last: string } | null,
  biDirEntities: Set<string>,
  isOutflow = true
): boolean {
  const text = `${merchant || ''} ${fullDesc || ''}`.trim();
  const trimmedDesc = String(fullDesc || '').trim();
  const trimmedMerchant = String(merchant || '').trim();
  const catHint = String(csvCategory || '').toLowerCase().trim();
  const typeHint = String(rawType || '').toLowerCase().trim();

  if (EXPENSE_OVERRIDE_REGEX.test(text)) return false;

  if ((/^(main\s+account|spaces?)$/i.test(trimmedMerchant) || /\bspaces?$/i.test(trimmedMerchant)) &&
      /\b(?:debit|credit|outgoing|incoming)\s+transfer\b|\bspaces?\b/i.test(`${typeHint} ${trimmedDesc}`)) {
    return true;
  }

  if (typeHint === 'exchange' ||
      /^(savings|exchange)$/.test(catHint) ||
      TRANSFER_REGEX.test(text) ||
      TRANSFER_REGEX.test(trimmedDesc) ||
      NEOBANK_SELF_FUND_REGEX.test(trimmedMerchant) ||
      NEOBANK_SELF_FUND_REGEX.test(trimmedDesc) ||
      OWN_BANK_SELF_TOPUP_REGEX.test(trimmedDesc) ||
      OWN_BANK_SELF_TOPUP_REGEX.test(trimmedMerchant)) {
    return true;
  }

  if (isOutflow) {
    if (typeHint === 'topup' || /top-?up/.test(typeHint) ||
        /^(transfer|transfers|topup|top up|top-up)$/.test(catHint)) {
      return true;
    }
  } else {
    // On incoming credits, Revolut & EU banks use Type="TOPUP" or Category="Transfers" for SEPA employer salaries (e.g. Optum).
    // Only treat incoming TOPUP/Transfers as internal when the description looks like a card/wallet/generic self-topup.
    if ((typeHint === 'topup' || /top-?up/.test(typeHint) || /^(topup|top up|top-up)$/.test(catHint)) &&
        (!trimmedDesc || /^(?:top-?up|card\s+top-?up|bank\s+transfer|money\s+added)$/i.test(trimmedDesc) || /\*\d{3,4}\b/.test(trimmedDesc))) {
      return true;
    }
  }

  if (holderTokens && holderTokens.first) {
    const low = text.toLowerCase();
    const prefixMatch = trimmedDesc.match(/^(?:to\s+|from\s+|payment\s+(?:to|from)\s+|transfer\s+(?:to|from)\s+|standing\s+order\s+to\s+|so\s+|\*(?:tpp|mobi)\s+)(.+)$/i);
    if (prefixMatch) {
      const counterpartyClean = prefixMatch[1]
        .trim()
        .toLowerCase()
        .replace(/^(?:mr|mrs|ms|miss|dr)\.?\s+/, '');
      const firstPrefix = holderTokens.first.slice(0, Math.min(3, holderTokens.first.length));
      if (holderTokens.last) {
        const lastPrefix = holderTokens.last.slice(0, Math.min(5, holderTokens.last.length));
        if (low.includes(holderTokens.first) && low.includes(lastPrefix) &&
            (isOutflow || counterpartyClean.startsWith(firstPrefix) || counterpartyClean.startsWith(lastPrefix))) {
          return true;
        }
        // Also match exact single-first-name own transfer (e.g. "To Ruairi" when holder is "Ruairi Hickson")
        if (counterpartyClean === holderTokens.first) {
          return true;
        }
      } else if (counterpartyClean === holderTokens.first || counterpartyClean.startsWith(`${holderTokens.first} `)) {
        return true;
      }
    }
  }

  if (biDirEntities && biDirEntities.size > 0) {
    const m = trimmedDesc.match(/^(?:transfer\s+(?:to|from)|payment\s+(?:to|from)|to|from)\s+(.+)$/i);
    if (m && biDirEntities.has(m[1].trim().toUpperCase())) {
      return true;
    }
  }

  return false;
}

function categorizeExpense(
  merchant: string,
  rawText: string,
  csvCategory: string,
  rawType: string,
  holderTokens: { first: string; last: string } | null,
  biDirEntities: Set<string>
): string {
  if (isInternalTransferFlow(merchant, rawText, csvCategory, rawType, holderTokens, biDirEntities)) {
    return 'transfer';
  }

  const text = `${merchant} ${rawText}`.toLowerCase();
  const catHint = String(csvCategory || '').toLowerCase().trim();
  const typeHint = String(rawType || '').toLowerCase().trim();

  if (/\b(aib\s+card\s+pymt|credit\s+card\s+d\/d|card\s+pymt|credit\s+card(?:\s+(?:payment|repayment|bill))?|revolut\s+credit|barclaycard(?:\s+payment)?|mbna(?:\s+payment)?|avant\s*(?:card|money)|an\s+post\s+money|loan\s+repayment|personal\s+loan|car\s+(?:loan|finance)|revolut\s+loan|aib\s+loan|boi\s+loan|ptsb\s+loan|credit\s+union|finance\s+ireland|volkswagen\s+financial|klarna|humm\b)\b/i.test(text)) {
    return 'card_bill';
  }

  if (/\b(rent|landlord|letting|property\s*mgmt|hap\b|mortgage|home\s*loan|local\s*property\s*tax|council\s*tax|management\s*fee)\b/i.test(text)) {
    return 'housing';
  }

  if (!/\bdisney\s*store\b/i.test(text) && SUBSCRIPTION_MERCHANT_REGEX.test(text)) {
    return 'subscriptions';
  }

  if (/\b123\s*-?\s*ink\b/i.test(text)) {
    return 'shopping';
  }

  if (/\b(vhi\b|laya\b|irish\s*life(?:\s*health)?|aviva|axa\b|allianz|zurich|fbd\b|123\.ie|its4women|the\s*aa\b|aa\s*(?:ireland|membership|roadside|insurance)|liberty\s*insurance|redclick|chill\s*insurance|outsource|cornmarket|acorn\s*life|royal\s*london|new\s*ireland|health\s*insurance|home\s*insurance|car\s*insurance|motor\s*insurance|life\s*(?:insurance|assurance)|pet\s*insurance|travel\s*insurance)\b/i.test(text)) {
    return 'insurance';
  }

  if (/\b(electric\s*irela(?:nd)?|bord\s*g[aá]is|airtricity|energia|flogas|pinergy|prepay\s*power|yuno|community\s*power|octopus\s*energy|british\s*gas|oil\s*&\s*gas\s*services|esb|phonewatch|verisure|simplisafe|virgin\s*media|vodafone|three\b|eir\b|sky\b|gomo|clear\s*mobile|48\s*mobile|tesco\s*mobile|an\s*post\s*mobile|lyca|giffgaff|digiweb|pure\s*telecom|imagine\s*broadband|irish\s*water|uisce\s*eireann|panda\s*(?:waste|power)?|greyhound|city\s*bin|thorntons\s*recycling|barna\s*recycling|clean\s*ireland|electricity|broadband|utility|utilities|telecom|tv\s*licen[cs]e)\b/i.test(text)) {
    return 'utilities';
  }

  if (/\b(deliveroo|just\s*eat|uber\s*\*?\s*eats|doordash|wolt|starbucks|insomnia|costa|3fe|butlers\s+chocolate|caff[eè]\s*nero|pret|nero|coffee|kafie|cafe|caf[eé]|espresso|bakery|artybaker|bretzel|gourmet\s*tart|roasters|eatery|roots\s*a[cç]a[ií]|mcdonald|burger\s*king|burgers?\b|bunsen\b|yamamori\b|kfc|nando|boojum|domino|apache\s*pizza|supermac|camile|five\s*guys|subway|chopped|zambrero|milano|kanum|chipper|beshoff|strand\s*fare|brownes\s+of\s+sandymount|mulligans|baxterstorey|lolly\s+and\s+cooks|sprout\b|kc\s+peaches|brother\s+hubbard|shoe\s+lane|bear\s+market|cloud\s+picker|restaurant|bistro|brasserie|trattoria|pizzeria|pizza|sushi|ramen|thai|tapas|steakhouse|kitchen|diner|pub\b|bar\b|tavern|inn\b|lounge|takeaway|take\s*away|catering|canteen)\b/i.test(text)) {
    return 'dining';
  }

  if (/\b(tesco|dunnes|supervalu|lidl|aldi|marks\s*&\s*spencer|m&s|centra|spar\b|eurospar|londis|mace\b|gala\b|fresh\s*the\s*good\s*food|donnybrook\s*fair|sainsbury|waitrose|asda|morrisons|whole\s*foods|trader\s*joe|carrefour|rewe|edeka|mercadona|avoca|musgrave|parcmarket|lotts\s*&\s*co|butler'?s\s+pantry|supermarket|grocer|butcher|fishmonger|greengrocer|food\s*hall)\b/i.test(text)) {
    return 'groceries';
  }

  if (/\b(center\s*parcs|ryanair|aer\s*lingus|aerlingus|british\s*airways|easyjet|lufthansa|klm|booking\.com|airbnb|hostelworld|hotel\b|hotels\b|resort|airlines?)\b/i.test(text)) {
    return 'travel';
  }

  if (/\b(leap\s*card|tfi\b|dublin\s*bus|irish\s*rail|iarnrod|bus\s*eireann|luas|dart\b|tfl\b|trainline|uber\b|freenow|free\s*now|bolt\b|bleeper|taxi|cab\b|circle\s*k|applegreen|maxol|top\s*oil|certa|texaco|shell\b|bp\b|esso|petrol|diesel|fuel|service\s*station|apcoa|parkbytext|yourparkingspace|parking|port\s*tunnel|eurolink|motorway|eflow|m50\b|toll|nct\b|national\s+car\s+testing|motor\s*tax)\b/i.test(text)) {
    return 'transport';
  }

  if (/\b(mater\s+private|beacon\s+hospital|blackrock\s+clinic|pharmacy|chemist|boots\b|hickeys|mccabes|mccauley|lloyds|specsavers|vision\s*express|optician|dental|dentist|orthodont|doctor|gp\b|medical|clinic|hospital|physio|physiofusion|spine\s+academy|vetpet|veterinary|therapy|health)\b/i.test(text)) {
    return 'health';
  }

  if (/\b(amazon|amzn|apple\s*store|123ink|des\s+kelly|ez\s+living|pat\s+mcdonnell|homebase|penneys|primark|zara|asos|vinted|h&m|next\b|uniqlo|nike|adidas|lululemon|brown\s*thomas|arnotts|tk\s*maxx|lifestyle\s*sports|jd\s*sports|decathlon|currys|harvey\s*norman|argos|smyths|ikea|woodies|b&q|screwfix|homestore|dealz|rituals|l'occitane|handmade\s+soap|sephora|eason|dubray|gutter\s+bookshop|hanna'?s\s+bookshop|hodges\s*figgis|bookshop|paper\s+republic|art\s+and\s+hobby|evans\s+art|disney\s*store|card\s+factory|fujifilm|vistaprint|stubble|barber|fresha|treatwell|phorest|salon|hairdresser|maxi\s*zoo|petstop|petworld|an\s*post|national\s+lottery|premier\s+lotteries|\blotto\b|paddy\s*power|boylesports|betfair|ticketmaster|eventbrite|cinema|odeon|omniplex|lighthouse\s*cinema|leisuredome|ebay|etsy|zalando|shein|temu)\b/i.test(text)) {
    return 'shopping';
  }

  if (/^(housing|rent|mortgage)$/.test(catHint)) return 'housing';
  if (/\b(subscription|streaming|membership)\b/i.test(catHint)) return 'subscriptions';
  if (/^(insurance)$/.test(catHint)) return 'insurance';
  if (/^(utilities|bills|bills & utilities|energy|internet|phone)$/.test(catHint)) return 'utilities';
  if (/^(groceries|supermarket)$/.test(catHint)) return 'groceries';
  if (/^(restaurants?|dining|eating out|food & drink|coffee|takeaway|fast food|bars?)$/.test(catHint)) return 'dining';
  if (/^(holidays?|flights?|accommodation|hotels?)$/.test(catHint)) return 'travel';
  if (/^(transport|transportation|travel|fuel|commute|auto)$/.test(catHint)) return 'transport';
  if (/^(health|healthcare|medical|pharmacy|wellness)$/.test(catHint)) return 'health';
  if (/^(shopping|entertainment|general merchandise|clothing|electronics|home|home improvement|gifts|hobbies|personal care)$/.test(catHint)) return 'shopping';

  // Direct outgoing bank/standing-order transfers to a person or entity (e.g. "To Ruairi", "Transfer to Sarah")
  // are household/commitment transfers rather than discretionary lifestyle "Wants".
  if (
    /^(?:transfer|credit\s+transfer|standing\s+order|so|faster\s+payment|sepa\s+transfer)$/.test(typeHint) ||
    /^(?:transfer\s+to|payment\s+to|standing\s+order\s+to|faster\s+payment\s+to|sepa\s+(?:credit|transfer)\s+to|so\s+|to\s+)[a-z]/i.test(String(rawText || '').trim())
  ) {
    return 'household_transfer';
  }

  return 'other';
}

export interface ParseCSVOptions {
  accountHolderName?: string;
  statementStartDate?: string;
  statementEndDate?: string;
}

export function parseCSVStatementText(rawText: string, fileName = 'statement.csv', options: ParseCSVOptions = {}): ParsedCSVResult {
  if (!rawText || typeof rawText !== 'string') {
    return { ok: false, errorCode: 'empty', fileName, bankLabel: null, currencyCode: 'EUR', currencySymbol: '€', closingBalance: null };
  }
  if (rawText.includes('\u0000') || rawText.startsWith('PK\u0003\u0004') || rawText.startsWith('%PDF')) {
    return { ok: false, errorCode: 'binary', fileName, bankLabel: null, currencyCode: 'EUR', currencySymbol: '€', closingBalance: null };
  }

  const rows = tokenizeCSVRows(rawText);
  if (rows.length < 2) {
    return { ok: false, errorCode: 'empty', fileName, bankLabel: null, currencyCode: 'EUR', currencySymbol: '€', closingBalance: null };
  }

  const schema = detectCSVSchema(rows, fileName);
  if (!schema) {
    const previewHeader = (rows[0] || []).slice(0, 5).filter(Boolean).join(', ');
    return { ok: false, errorCode: 'unrecognized_columns', fileName, previewHeader, bankLabel: null, currencyCode: 'EUR', currencySymbol: '€', closingBalance: null };
  }

  let holderTokens: { first: string; last: string } | null = null;
  const extractHolderFromName = (rawName: string, allowSingle = false) => {
    const parts = String(rawName || '').trim().toLowerCase().split(/\s+/).filter(p => p.length >= 3 && /^[a-z'-]+$/.test(p));
    if (parts.length >= 2) return { first: parts[0], last: parts[parts.length - 1] };
    if (allowSingle && parts.length === 1) return { first: parts[0], last: '' };
    return null;
  };
  if (options.accountHolderName) {
    holderTokens = extractHolderFromName(options.accountHolderName, true);
  }
  for (let r = 0; !holderTokens && r < Math.min(rows.length, 600); r++) {
    const row = rows[r];
    if (!row || row.length === 0) continue;
    const c0 = String(row[0] || '').trim();
    if (row.length >= 2 && /^(account\s+name|account\s+holder)$/i.test(c0) && row[1]) {
      holderTokens = extractHolderFromName(row[1]);
      if (holderTokens) break;
    }
    const singleCellMatch = c0.match(/^(?:account\s+name|account\s+holder)\s*:\s*(.+)$/i);
    if (singleCellMatch) {
      holderTokens = extractHolderFromName(singleCellMatch[1]);
      if (holderTokens) break;
    }
  }

  let sawFirstGT12 = false;
  let sawSecondGT12 = false;
  for (let r = schema.startRow; r < Math.min(rows.length, schema.startRow + 250); r++) {
    const row = rows[r];
    if (!row) continue;
    for (const dIdx of schema.dateIndices) {
      const cell = String(row[dIdx] || '').trim().replace(/^\d{1,2}:\d{2}(?::\d{2})?\s*,\s*/, '');
      const m = cell.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})/);
      if (m) {
        const p1 = Number(m[1]);
        const p2 = Number(m[2]);
        if (p1 > 12 && p2 <= 12) sawFirstGT12 = true;
        if (p2 > 12 && p1 <= 12) sawSecondGT12 = true;
      }
    }
  }
  const preferMDY = sawSecondGT12 && !sawFirstGT12;

  const currencyCounts: Record<string, number> = {};
  const bumpCurrency = (code: string | null) => {
    if (!code) return;
    const up = code.toUpperCase();
    if (CURRENCY_SYMBOLS[up]) currencyCounts[up] = (currencyCounts[up] || 0) + 1;
  };
  if (schema.headerCurrencyHint) bumpCurrency(schema.headerCurrencyHint);

  let initialSubAccount = '';
  for (let r = schema.headerRow - 1; r >= Math.max(0, schema.headerRow - 6); r--) {
    const nonEmpty = (rows[r] || []).filter(Boolean);
    if (nonEmpty.length === 1 && !/^transaction\s+statement/i.test(nonEmpty[0]) && !/^-{3,}$/.test(nonEmpty[0])) {
      initialSubAccount = nonEmpty[0];
      break;
    }
  }

  let currentSubAccount = initialSubAccount;
  let inCompatibleTable = true;
  const datedBalanceCandidates: Array<{ rowIndex: number; calDate: CalDate; balance: number; currency: string | null; isMainAccount: boolean }> = [];
  const savingsDatedRows: SavingsDatedRow[] = [];
  const rawParsedRows: Array<{
    rowIndex: number;
    calDate: CalDate;
    signedAmount: number;
    fee: number;
    balance: number | null;
    currency: string | null;
    primaryMerchant: string;
    secondaryDesc: string;
    typeStr: string;
    catStr: string;
    isMainAccount: boolean;
  }> = [];
  let singleColNegCount = 0;
  let singleColPosCount = 0;
  const isSplitCols = schema.debitIdx !== -1 || schema.creditIdx !== -1;

  for (let r = schema.startRow; r < rows.length; r++) {
    const row = rows[r];
    if (!row || row.length === 0) continue;

    const nonEmptyCells = row.filter(Boolean);
    if (nonEmptyCells.length === 0) continue;

    const firstCellRaw = String(row[0] || '').trim();
    const firstCellNorm = normalizeHeaderCell(firstCellRaw);

    if (nonEmptyCells.length === 1 && !parseCalendarDate(nonEmptyCells[0], preferMDY)) {
      const heading = nonEmptyCells[0].trim();
      if (/^-{3,}$/.test(heading)) continue;
      if (/^(savings accounts|flexible cash funds|investment services|crypto)\s+transaction\s+statements$/i.test(heading) ||
          /^glossary$/i.test(heading)) {
        inCompatibleTable = false;
        continue;
      }
      if (!/^transaction\s+statement/i.test(heading)) {
        currentSubAccount = heading;
      }
      continue;
    }

    if (firstCellNorm === 'total') continue;

    if (row.length >= 2 && (/^(date|started date|completed date|transaction date|trans date|booking date|posted account|masked card number|posted transactions date|transaction id|purchase date|receipt date)$/.test(firstCellNorm) || firstCellNorm.startsWith('date ('))) {
      if (schema.amountIdx !== -1 && schema.amountHeaderNorm) {
        inCompatibleTable = normalizeHeaderCell(row[schema.amountIdx]) === schema.amountHeaderNorm;
      } else if (schema.debitIdx !== -1 && schema.debitHeaderNorm) {
        inCompatibleTable = normalizeHeaderCell(row[schema.debitIdx]) === schema.debitHeaderNorm;
      } else {
        inCompatibleTable = false;
      }
      continue;
    }

    if (!inCompatibleTable) continue;
    if (row.length < 2) continue;

    if (schema.stateIdx !== -1) {
      const st = String(row[schema.stateIdx] || '').trim().toLowerCase();
      if (st && /^(reverted|failed|declined|cancelled|canceled|rejected|voided)$/.test(st)) {
        continue;
      }
    }

    let calDate: CalDate | null = null;
    for (const dIdx of schema.dateIndices) {
      calDate = parseCalendarDate(row[dIdx], preferMDY);
      if (calDate) break;
    }
    if (!calDate) continue;

    let rowCurrency: string | null = null;
    if (schema.currencyIdx !== -1 && row[schema.currencyIdx]) {
      const cClean = String(row[schema.currencyIdx]).trim().toUpperCase();
      if (/^[A-Z]{3}$/.test(cClean)) rowCurrency = cClean;
    }

    const balExtracted = schema.balanceIdx !== -1
      ? extractAmountAndCurrency(row[schema.balanceIdx])
      : { amount: NaN, currency: null };
    const isMainAccount = !initialSubAccount || currentSubAccount === initialSubAccount;
    if (Number.isFinite(balExtracted.amount)) {
      if (balExtracted.currency) bumpCurrency(balExtracted.currency);
      datedBalanceCandidates.push({
        rowIndex: r,
        calDate,
        balance: balExtracted.amount,
        currency: balExtracted.currency || rowCurrency,
        isMainAccount
      });
    }

    let signedAmount = NaN;
    if (isSplitCols) {
      const dRaw = schema.debitIdx !== -1 ? row[schema.debitIdx] : '';
      const cRaw = schema.creditIdx !== -1 ? row[schema.creditIdx] : '';
      const dExt = extractAmountAndCurrency(dRaw);
      const cExt = extractAmountAndCurrency(cRaw);
      rowCurrency = rowCurrency || dExt.currency || cExt.currency;
      if (Number.isFinite(dExt.amount) && Math.abs(dExt.amount) > 0.004) {
        signedAmount = -Math.abs(dExt.amount);
      } else if (Number.isFinite(cExt.amount) && Math.abs(cExt.amount) > 0.004) {
        signedAmount = Math.abs(cExt.amount);
      } else if (schema.amountIdx !== -1) {
        const aExt = extractAmountAndCurrency(row[schema.amountIdx]);
        rowCurrency = rowCurrency || aExt.currency;
        signedAmount = aExt.amount;
      }
    } else if (schema.amountIdx !== -1) {
      const aExt = extractAmountAndCurrency(row[schema.amountIdx]);
      rowCurrency = rowCurrency || aExt.currency;
      signedAmount = aExt.amount;
      if (Number.isFinite(signedAmount)) {
        if (signedAmount < -0.004) singleColNegCount++;
        else if (signedAmount > 0.004) singleColPosCount++;
      }
    }

    const primaryMerchant = schema.merchantIndices.map(i => row[i]).filter(Boolean).join(' ').trim();
    const secondaryDesc = schema.descIndices.map(i => row[i]).filter(Boolean).join(' ').trim();

    if (schema.isSavingsStatement) {
      const rawRateCell = schema.interestRateIdx !== -1 ? String(row[schema.interestRateIdx] || '').trim() : '';
      const rateCellMatch = rawRateCell.match(/(\d+(?:\.\d+)?)\s*%?/);
      savingsDatedRows.push({
        rowIndex: r,
        calDate,
        signedAmount: Number.isFinite(signedAmount) ? signedAmount : 0,
        balance: Number.isFinite(balExtracted.amount) ? balExtracted.amount : null,
        desc: `${primaryMerchant} ${secondaryDesc}`.trim(),
        ratePct: rateCellMatch ? parseFloat(rateCellMatch[1]) : null
      });
    }

    const feeExt = schema.feeIdx !== -1 ? extractAmountAndCurrency(row[schema.feeIdx]) : { amount: NaN, currency: null };
    let feeMag = Number.isFinite(feeExt.amount) ? Math.abs(feeExt.amount) : 0;

    if ((!Number.isFinite(signedAmount) || Math.abs(signedAmount) < 0.005) && !schema.amountIncludesFee && feeMag > 0.005) {
      signedAmount = -feeMag;
      feeMag = 0;
    }

    if (!Number.isFinite(signedAmount) || Math.abs(signedAmount) < 0.005) continue;

    if (schema.amountIncludesFee || Math.abs(Math.abs(signedAmount) - feeMag) < 0.005) {
      feeMag = 0;
    }

    if (rowCurrency) bumpCurrency(rowCurrency);

    const typeStr = schema.typeIdx !== -1 ? String(row[schema.typeIdx] || '').trim() : '';
    const catStr = schema.categoryIdx !== -1 ? String(row[schema.categoryIdx] || '').trim() : '';

    rawParsedRows.push({
      rowIndex: r,
      calDate,
      signedAmount,
      fee: feeMag,
      balance: Number.isFinite(balExtracted.amount) ? balExtracted.amount : null,
      currency: rowCurrency,
      primaryMerchant,
      secondaryDesc,
      typeStr,
      catStr,
      isMainAccount
    });
  }

  if (rawParsedRows.length === 0 && (!schema.isSavingsStatement || savingsDatedRows.length === 0)) {
    return { ok: false, errorCode: 'no_transactions', fileName, bankLabel: schema.bankLabel, currencyCode: 'EUR', currencySymbol: '€', closingBalance: null };
  }

  let primaryCurrency = schema.headerCurrencyHint || 'EUR';
  let topCurrCount = 0;
  for (const [code, cnt] of Object.entries(currencyCounts)) {
    if (cnt > topCurrCount) {
      topCurrCount = cnt;
      primaryCurrency = code;
    }
  }
  const currencySymbol = CURRENCY_SYMBOLS[primaryCurrency] || '€';
  const targetFx = FX_TO_EUR[primaryCurrency] || 1.0;

  const resolveClosingBalance = (): number | null => {
    const primaryBalRows = datedBalanceCandidates.filter(r => !r.currency || r.currency === primaryCurrency);
    const mainAccountBalRows = primaryBalRows.filter(r => r.isMainAccount);
    const rowsWithBalance = mainAccountBalRows.length > 0 ? mainAccountBalRows : primaryBalRows;
    if (rowsWithBalance.length === 0) return null;
    const firstEpoch = rowsWithBalance[0].calDate.epochDay;
    const lastEpoch = rowsWithBalance[rowsWithBalance.length - 1].calDate.epochDay;
    const newestFirst = firstEpoch > lastEpoch;
    const sameDayNewestTop = newestFirst && !/^AIB/i.test(schema.bankLabel || '');
    const sortedBal = [...rowsWithBalance].sort((a, b) => {
      if (b.calDate.epochDay !== a.calDate.epochDay) return b.calDate.epochDay - a.calDate.epochDay;
      return sameDayNewestTop ? (a.rowIndex - b.rowIndex) : (b.rowIndex - a.rowIndex);
    });
    return sortedBal[0].balance;
  };

  const positiveOnlySingleCol = !isSplitCols && singleColNegCount === 0 && singleColPosCount > 0;

  const transferToCounts = new Map<string, number>();
  const transferFromCounts = new Map<string, number>();
  for (const item of rawParsedRows) {
    const desc = `${item.primaryMerchant} ${item.secondaryDesc}`.trim();
    const mTo = desc.match(/^(?:transfer\s+to|payment\s+to|to)\s+(.+)$/i);
    if (mTo && item.signedAmount < 0) {
      const key = mTo[1].trim().toUpperCase();
      transferToCounts.set(key, (transferToCounts.get(key) || 0) + 1);
    }
    const mFrom = desc.match(/^(?:transfer\s+from|payment\s+from|from)\s+(.+)$/i);
    if (mFrom && item.signedAmount > 0) {
      const key = mFrom[1].trim().toUpperCase();
      transferFromCounts.set(key, (transferFromCounts.get(key) || 0) + 1);
    }
  }
  const biDirEntities = new Set<string>();
  for (const [entity, toCnt] of transferToCounts.entries()) {
    const fromCnt = transferFromCounts.get(entity) || 0;
    const isCorporate = /\b(?:LIMITED|LTD|INC|GMBH|PLC|DAC)\b/.test(entity);
    if (fromCnt >= 1 && ((isCorporate && toCnt >= 1) || toCnt >= 2 || fromCnt >= 2)) {
      biDirEntities.add(entity);
    }
  }

  const waivedRowIndices = new Set<number>();
  const feeWaiverCredits = rawParsedRows.filter(r =>
    r.signedAmount > 0 && /\b(no\s+fees|fee\s+waiver|fee\s+refund|fee\s+rebate)\b/i.test(`${r.primaryMerchant} ${r.secondaryDesc}`)
  );
  for (const cr of feeWaiverCredits) {
    const matchDebit = rawParsedRows.find(dr =>
      !waivedRowIndices.has(dr.rowIndex) &&
      dr.signedAmount < 0 &&
      dr.calDate.epochDay === cr.calDate.epochDay &&
      Math.abs(Math.abs(dr.signedAmount) - cr.signedAmount) < 0.01 &&
      /\b(fee[-\s]*qtr|quarterly\s+fee|account\s+fee|maintenance\s+fee|fee\b)\b/i.test(`${dr.primaryMerchant} ${dr.secondaryDesc}`)
    );
    if (matchDebit) {
      waivedRowIndices.add(cr.rowIndex);
      waivedRowIndices.add(matchDebit.rowIndex);
    }
  }

  const DEDICATED_SAVINGS_DEPOSIT_REGEX = /\b(vault|saver|instant\s+access\s+savings|savings\s+(?:pot|pocket|vault|deposit|account|transfer)|to\s+savings|degiro|trading\s*212|lightyear|vanguard|interactive\s*brokers|ibkr)\b/i;
  const DEDICATED_SAVINGS_WITHDRAWAL_REGEX = /\b(from\s+(?:instant\s+access\s+)?savings|from\s+(?:vault|saver)|savings\s+withdrawal|withdrawal\s+from\s+['"]?instant\s+access\s+savings)\b/i;
  const isCreditCardStatement = schema.bankLabel === 'AIB Credit Card';
  const accountLabel = schema.bankLabel || fileName;

  const expenseTxs: ExpenseTx[] = [];
  const incomeTxs: IncomeTx[] = [];
  const refundCredits: Array<{ calDate: CalDate; amount: number; merchant: string }> = [];
  const transferTxs: Array<{ calDate: CalDate; amount: number }> = [];
  const savingsFlowTxs: Array<{ calDate: CalDate; signedAmount: number }> = [];
  let savingsTransfersTotal = 0;

  for (const item of rawParsedRows) {
    if (waivedRowIndices.has(item.rowIndex)) continue;

    const srcCurr = item.currency || primaryCurrency;
    const srcFx = FX_TO_EUR[srcCurr] || targetFx;
    const fxRatio = srcCurr === primaryCurrency ? 1.0 : (srcFx / targetFx);

    let isOutflow = false;
    const tLower = item.typeStr.toLowerCase();
    const cLower = item.catStr.toLowerCase();
    const fullDesc = `${item.primaryMerchant} ${item.secondaryDesc}`.trim();

    if (positiveOnlySingleCol) {
      if (/^(credit|cr|c|in|inflow|topup|deposit|refund|card_refund|credit transfer)$/.test(tLower)) {
        isOutflow = false;
      } else if (/^(debit|dr|d|out|outflow|sale|purchase|card_payment|atm|fee|debit transfer|direct debit|presentment)$/.test(tLower)) {
        isOutflow = true;
      } else {
        isOutflow = !/\b(payment received|payment - thank you|direct debit - thank you|salary|payroll|wages|dividend|refund|cashback)\b/i.test(fullDesc);
      }
    } else {
      isOutflow = item.signedAmount < 0;
    }

    const normalizedMag = (Math.abs(item.signedAmount) + (isOutflow ? item.fee : 0)) * fxRatio;
    const merchant = cleanMerchantName(item.primaryMerchant, item.secondaryDesc, normalizedMag);

    if (isOutflow) {
      const catKey = categorizeExpense(merchant, fullDesc, item.catStr, item.typeStr, holderTokens, biDirEntities);
      if (catKey === 'transfer') {
        savingsTransfersTotal += normalizedMag;
        transferTxs.push({ calDate: item.calDate, amount: normalizedMag });
        if (DEDICATED_SAVINGS_DEPOSIT_REGEX.test(fullDesc)) {
          savingsFlowTxs.push({ calDate: item.calDate, signedAmount: normalizedMag });
        }
      } else {
        expenseTxs.push({
          calDate: item.calDate,
          amount: normalizedMag,
          merchant,
          rawText: fullDesc,
          catKey,
          accountLabel
        });
      }
    } else {
      const isExplicitRefund = /^(refund|card_refund)$/.test(cLower) || /^(refund|card_refund)$/.test(tLower);
      const isCashback = cLower === 'cashback' || tLower === 'cashback';
      const isCardBillRepayment = isCreditCardStatement && /\b(direct\s+debit|payment\s+received|online\s+payment|card\s+pymt|thank\s+you|autopay)\b/i.test(fullDesc);
      const isTransferIn = isCardBillRepayment || isInternalTransferFlow(merchant, fullDesc, item.catStr, item.typeStr, holderTokens, biDirEntities, false);

      if (isTransferIn && DEDICATED_SAVINGS_WITHDRAWAL_REGEX.test(fullDesc)) {
        savingsFlowTxs.push({ calDate: item.calDate, signedAmount: -normalizedMag });
      }

      if (isExplicitRefund || (isCreditCardStatement && !isTransferIn)) {
        refundCredits.push({ calDate: item.calDate, amount: normalizedMag, merchant });
      } else if (!isCashback && !isTransferIn) {
        incomeTxs.push({
          calDate: item.calDate,
          amount: normalizedMag,
          merchant,
          rawText: fullDesc,
          accountLabel
        });
      }
    }
  }

  for (const rf of refundCredits) {
    const matchIdx = expenseTxs.findIndex(exp =>
      exp.merchant === rf.merchant &&
      rf.calDate.epochDay >= exp.calDate.epochDay &&
      (rf.calDate.epochDay - exp.calDate.epochDay) <= 35
    );
    if (matchIdx !== -1) {
      const target = expenseTxs[matchIdx];
      if (Math.abs(target.amount - rf.amount) <= 0.02) {
        if (expenseTxs.length > 1) expenseTxs.splice(matchIdx, 1);
      } else if (rf.amount < target.amount - 0.02) {
        target.amount -= rf.amount;
      }
    }
  }

  const reimbursedIncomeIndices = new Set<number>();
  for (let i = 0; i < incomeTxs.length; i++) {
    const inc = incomeTxs[i];
    if (inc.amount < 20 || inc.amount >= 1500) continue;
    if (/\b(salary|payroll|wages|stipend|dividend|interest|pension|revenue|social\s*protection|child\s*benefit|grant|incentive|reward|bonus)\b/i.test(inc.rawText || '')) {
      continue;
    }
    const matchExpIdx = expenseTxs.findIndex(exp =>
      !['housing', 'utilities', 'subscriptions', 'card_bill'].includes(exp.catKey) &&
      Math.abs(exp.amount - inc.amount) <= 0.02 &&
      Math.abs(exp.calDate.epochDay - inc.calDate.epochDay) <= 7
    );
    if (matchExpIdx !== -1 && expenseTxs.length > 1) {
      expenseTxs.splice(matchExpIdx, 1);
      reimbursedIncomeIndices.add(i);
    }
  }
  const filteredIncomeTxs = reimbursedIncomeIndices.size > 0
    ? incomeTxs.filter((_, idx) => !reimbursedIncomeIndices.has(idx))
    : incomeTxs;

  const closingBalance = resolveClosingBalance();

  if (expenseTxs.length === 0 && schema.isSavingsStatement && savingsDatedRows.length > 0) {
    let sMin = savingsDatedRows[0].calDate;
    let sMax = savingsDatedRows[0].calDate;
    let interestEarnedTotal = 0;
    let depositsTotal = 0;
    let withdrawalsTotal = 0;
    let dirtTaxWithheld = 0;
    let detectedRatePct: number | null = null;
    let excessRatePct: number | null = null;
    let tierCap: number | null = null;

    for (const sr of savingsDatedRows) {
      if (sr.calDate.epochDay < sMin.epochDay) sMin = sr.calDate;
      if (sr.calDate.epochDay > sMax.epochDay) sMax = sr.calDate;
      if (sr.ratePct !== null && detectedRatePct === null) detectedRatePct = sr.ratePct;

      const tierRateMatch = sr.desc.match(/credit\s*@\s*(\d+(?:\.\d+)?)\s*%/i);
      if (tierRateMatch) detectedRatePct = parseFloat(tierRateMatch[1]);
      const aboveRateMatch = sr.desc.match(/(\d+(?:\.\d+)?)\s*%\s*above/i);
      if (aboveRateMatch) excessRatePct = parseFloat(aboveRateMatch[1]);
      const capMatch = sr.desc.match(/up\s+to\s+[e€£]?\s*([\d,]+)/i);
      if (capMatch) tierCap = parseFloat(capMatch[1].replace(/,/g, ''));
      const dirtMatch = sr.desc.match(/dirt\s*@\s*\d+%\s+([\d,.]+)/i);
      if (dirtMatch) dirtTaxWithheld += parseNumericAmount(dirtMatch[1]) || 0;

      if (sr.signedAmount > 0.005) {
        if (/\b(interest\s+paid|interest\s+allowed|gross\s+interest|net\s+interest|credit\s+interest)\b/i.test(sr.desc)) {
          interestEarnedTotal += sr.signedAmount;
        } else {
          depositsTotal += sr.signedAmount;
        }
      } else if (sr.signedAmount < -0.005) {
        withdrawalsTotal += Math.abs(sr.signedAmount);
      }
    }

    return {
      ok: true,
      isSavingsAccountOnly: true,
      fileName,
      bankLabel: schema.bankLabel,
      currencyCode: primaryCurrency,
      currencySymbol,
      closingBalance,
      statementMinDate: sMin,
      statementMaxDate: sMax,
      savingsSummary: {
        rowCount: savingsDatedRows.length,
        interestEarnedTotal,
        depositsTotal,
        withdrawalsTotal,
        dirtTaxWithheld,
        detectedRatePct,
        excessRatePct,
        tierCap,
        datedRows: savingsDatedRows
      }
    };
  }

  if (expenseTxs.length === 0) {
    return {
      ok: false,
      errorCode: filteredIncomeTxs.length > 0 || savingsTransfersTotal > 0 ? 'no_expenses' : 'no_transactions',
      fileName,
      bankLabel: schema.bankLabel,
      currencyCode: primaryCurrency,
      currencySymbol,
      closingBalance
    };
  }

  let statementMinDate = rawParsedRows[0].calDate;
  let statementMaxDate = rawParsedRows[0].calDate;
  for (const item of rawParsedRows) {
    if (item.calDate.epochDay < statementMinDate.epochDay) statementMinDate = item.calDate;
    if (item.calDate.epochDay > statementMaxDate.epochDay) statementMaxDate = item.calDate;
  }
  if (options.statementStartDate) {
    const startOverride = parseCalendarDate(options.statementStartDate);
    if (startOverride && startOverride.epochDay < statementMinDate.epochDay) {
      statementMinDate = startOverride;
    }
  }
  if (options.statementEndDate) {
    const endOverride = parseCalendarDate(options.statementEndDate);
    if (endOverride && endOverride.epochDay > statementMaxDate.epochDay) {
      statementMaxDate = endOverride;
    }
  }

  return {
    ok: true,
    fileName,
    bankLabel: schema.bankLabel,
    currencyCode: primaryCurrency,
    currencySymbol,
    expenseTxs,
    incomeTxs: filteredIncomeTxs,
    transferTxs,
    savingsFlowTxs,
    savingsTransfersTotal,
    closingBalance,
    statementMinDate,
    statementMaxDate
  };
}

function daysInCalendarMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

function shiftCalDateByMonths(calDate: CalDate, deltaMonths = 0, deltaDays = 0): CalDate {
  const totalZeroMonths = (calDate.year * 12 + (calDate.month - 1)) + deltaMonths;
  const targetYear = Math.floor(totalZeroMonths / 12);
  const targetMonth = ((totalZeroMonths % 12) + 12) % 12 + 1;
  const clampedDay = Math.min(calDate.day, daysInCalendarMonth(targetYear, targetMonth));
  const baseCal = makeCalDate(targetYear, targetMonth, clampedDay)!;
  if (!deltaDays) return baseCal;
  const shiftedMs = (baseCal.epochDay + deltaDays) * 86400000;
  const d = new Date(shiftedMs);
  return makeCalDate(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate())!;
}

function formatDaySpanLabel(spanDays: number): string {
  const days = Math.max(1, Math.round(spanDays));
  return `${days} ${days === 1 ? 'day' : 'days'}`;
}

function formatMonthsCoveredLabel(monthsCovered: number): string {
  const rounded = Math.round(monthsCovered * 10) / 10;
  if (Math.abs(rounded - Math.round(rounded)) < 0.08) {
    const whole = Math.max(1, Math.round(rounded));
    return `${whole} ${whole === 1 ? 'mo' : 'mos'}`;
  }
  return `${rounded.toFixed(1)} mos`;
}

function formatDatePeriodLabel(minDate?: CalDate, maxDate?: CalDate): string {
  if (!minDate || !maxDate) return 'Recent statement';
  if (minDate.epochDay === maxDate.epochDay) {
    return `${minDate.day} ${MONTH_NAMES_SHORT[minDate.month - 1]} ${minDate.year}`;
  }
  if (minDate.year === maxDate.year && minDate.month === maxDate.month) {
    return `${minDate.day}–${maxDate.day} ${MONTH_NAMES_SHORT[minDate.month - 1]} ${minDate.year}`;
  }
  if (minDate.year === maxDate.year) {
    return `${minDate.day} ${MONTH_NAMES_SHORT[minDate.month - 1]} – ${maxDate.day} ${MONTH_NAMES_SHORT[maxDate.month - 1]} ${maxDate.year}`;
  }
  return `${MONTH_NAMES_SHORT[minDate.month - 1]} ${minDate.year} – ${MONTH_NAMES_SHORT[maxDate.month - 1]} ${maxDate.year}`;
}

function buildTrendChartModel(
  expenseTxs: ExpenseTx[],
  sym: string,
  periodMeta: { minDate?: CalDate; maxDate?: CalDate; spanDays?: number; monthlySpend?: number; isShortPeriod?: boolean } = {}
): TrendChartModel {
  const sorted = [...expenseTxs].sort((a, b) => a.calDate.epochDay - b.calDate.epochDay);
  const minDate = periodMeta.minDate || sorted[0].calDate;
  const maxDate = periodMeta.maxDate || sorted[sorted.length - 1].calDate;
  const spanDays = periodMeta.spanDays || Math.max(1, maxDate.epochDay - minDate.epochDay + 1);

  const monthMap = new Map<string, { label: string; year: number; month: number; total: number; everydaySum: number; largeSum: number; plotValue?: number }>();
  for (const tx of sorted) {
    const ym = `${tx.calDate.year}-${String(tx.calDate.month).padStart(2, '0')}`;
    if (!monthMap.has(ym)) {
      monthMap.set(ym, {
        label: MONTH_NAMES_SHORT[tx.calDate.month - 1],
        year: tx.calDate.year,
        month: tx.calDate.month,
        total: 0,
        everydaySum: 0,
        largeSum: 0
      });
    }
    const entry = monthMap.get(ym)!;
    entry.total += tx.amount;
    if (tx.amount >= 250) entry.largeSum += tx.amount;
    else entry.everydaySum += tx.amount;
  }

  const isShortPeriod = Boolean(periodMeta.isShortPeriod);
  const monthlySpend = Number.isFinite(periodMeta.monthlySpend) ? periodMeta.monthlySpend! : null;

  let buckets: Array<{ label: string; value: number }> = [];
  let chartTitle = 'Spending Trend';
  let avgPrefix = 'Avg';
  let avgSuffix = '';

  if (monthMap.size >= 3 && spanDays >= 70) {
    const allMonths = Array.from(monthMap.values());
    if (allMonths.length > 0) {
      const first = allMonths[0];
      if (first.year === minDate.year && first.month === minDate.month) {
        const dim = daysInCalendarMonth(first.year, first.month);
        const covered = dim - minDate.day + 1;
        if (covered < 10 && allMonths.length > 3) {
          allMonths.shift();
        } else if (covered < dim - 4) {
          first.plotValue = first.largeSum + first.everydaySum * (dim / Math.max(10, covered));
          first.label = `${first.label}*`;
        }
      }
    }
    if (allMonths.length > 0) {
      const last = allMonths[allMonths.length - 1];
      if (last.year === maxDate.year && last.month === maxDate.month) {
        const dim = daysInCalendarMonth(last.year, last.month);
        const covered = maxDate.day;
        if (covered < 10 && allMonths.length > 3) {
          allMonths.pop();
        } else if (covered < dim - 4) {
          last.plotValue = last.largeSum + last.everydaySum * (dim / Math.max(10, covered));
          last.label = `${last.label}*`;
        }
      }
    }
    buckets = allMonths.slice(-6).map(m => ({ label: m.label, value: m.plotValue ?? m.total }));
    chartTitle = `Monthly Spending Trend (${buckets.length}-Month)`;
    avgPrefix = `${buckets.length}m Avg`;
    avgSuffix = '/mo';
  } else if (!isShortPeriod && spanDays >= 21) {
    const bucketCount = Math.min(6, Math.max(4, Math.round(spanDays / 7)));
    const bucketSpan = spanDays / bucketCount;
    buckets = Array.from({ length: bucketCount }, (_, i) => {
      const c = shiftCalDateByMonths(minDate, 0, Math.floor(i * bucketSpan));
      return { label: `${c.day} ${MONTH_NAMES_SHORT[c.month - 1]}`, value: 0 };
    });
    for (const tx of sorted) {
      const idx = Math.min(buckets.length - 1, Math.max(0, Math.floor((tx.calDate.epochDay - minDate.epochDay) / bucketSpan)));
      buckets[idx].value += tx.amount;
    }
    chartTitle = 'Weekly Spending Pace';
    avgPrefix = 'Wk Avg';
  } else if (spanDays >= 10) {
    const bucketCount = Math.min(5, Math.max(3, Math.ceil(spanDays / 4)));
    const bucketSpan = spanDays / bucketCount;
    buckets = Array.from({ length: bucketCount }, (_, i) => {
      const c = shiftCalDateByMonths(minDate, 0, Math.floor(i * bucketSpan));
      return { label: `${c.day} ${MONTH_NAMES_SHORT[c.month - 1]}`, value: 0 };
    });
    for (const tx of sorted) {
      const idx = Math.min(buckets.length - 1, Math.max(0, Math.floor((tx.calDate.epochDay - minDate.epochDay) / bucketSpan)));
      buckets[idx].value += tx.amount;
    }
    chartTitle = `Statement Window (${spanDays} Days)`;
    avgPrefix = 'Bucket Avg';
  } else {
    const dayMap = new Map<number, { label: string; value: number }>();
    for (const tx of sorted) {
      const k = tx.calDate.epochDay;
      if (!dayMap.has(k)) {
        dayMap.set(k, { label: `${tx.calDate.day} ${MONTH_NAMES_SHORT[tx.calDate.month - 1]}`, value: 0 });
      }
      dayMap.get(k)!.value += tx.amount;
    }
    buckets = Array.from(dayMap.values()).slice(-6);
    if (buckets.length === 1) {
      const prev = shiftCalDateByMonths(minDate, 0, -1);
      buckets = [{ label: `${prev.day} ${MONTH_NAMES_SHORT[prev.month - 1]}`, value: 0 }, buckets[0]];
    }
    chartTitle = `Statement Window (${spanDays} ${spanDays === 1 ? 'Day' : 'Days'})`;
    avgPrefix = 'Day Avg';
  }

  const values = buckets.map(b => b.value);
  const sum = values.reduce((a, b) => a + b, 0);
  const avg = values.length ? sum / values.length : 0;
  const maxVal = Math.max(...values, avg, 1);

  let peakIdx = 0;
  values.forEach((v, i) => {
    if (v >= values[peakIdx]) peakIdx = i;
  });

  const lastVal = values[values.length - 1] || 0;
  const pctVsAvg = avg > 0 ? Math.round(((lastVal - avg) / avg) * 100) : 0;
  let spikeBadgeText = 'Steady vs Avg';
  let spikeBadgeTone = 'is-neutral';
  if (isShortPeriod && monthlySpend !== null) {
    spikeBadgeText = `Est. ${formatMoneyCompact(monthlySpend, sym)}/mo`;
    spikeBadgeTone = 'is-neutral';
  } else if (pctVsAvg >= 6) {
    spikeBadgeText = `+${pctVsAvg}% vs Avg`;
    spikeBadgeTone = 'is-warn';
  } else if (pctVsAvg <= -6) {
    spikeBadgeText = `${pctVsAvg}% vs Avg`;
    spikeBadgeTone = 'is-good';
  } else if (values[peakIdx] > avg * 1.15) {
    const peakPct = Math.round(((values[peakIdx] - avg) / avg) * 100);
    spikeBadgeText = `Peak +${peakPct}% (${buckets[peakIdx].label})`;
    spikeBadgeTone = 'is-warn';
  }

  const xStart = 42;
  const xEnd = 338;
  const yBottom = 88;
  const yTop = 26;
  const scaleMax = maxVal * 1.12;
  const valToY = (v: number) => Math.round(yBottom - (Math.max(0, v) / scaleMax) * (yBottom - yTop));

  const points: TrendChartPoint[] = buckets.map((b, idx) => {
    const x = buckets.length === 1 ? 190 : Math.round(xStart + (idx / (buckets.length - 1)) * (xEnd - xStart));
    const y = valToY(b.value);
    return {
      x,
      y,
      label: b.label,
      value: b.value,
      valueText: formatMoneyCompact(b.value, sym),
      isPeak: idx === peakIdx && b.value > avg * 1.08,
      isLast: idx === buckets.length - 1
    };
  });

  const avgY = Math.max(22, Math.min(84, valToY(avg)));
  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  const areaPath = `${linePath} L ${points[points.length - 1].x} 92 L ${points[0].x} 92 Z`;
  const ariaSummary = points.map(p => `${p.label} ${p.valueText}`).join(', ');

  return {
    title: chartTitle,
    spikeBadgeText,
    spikeBadgeTone,
    avgLabel: `${avgPrefix}: ${formatMoneyCompact(avg, sym)}${avgSuffix}`,
    avgY,
    points,
    linePath,
    areaPath,
    ariaLabel: `${chartTitle} showing ${ariaSummary}`
  };
}

function buildSavingsStatementReport(parsed: ParsedCSVResult): AnalysisReport {
  const AVG_DAYS_PER_MONTH = 30.4375;
  const sym = parsed.currencySymbol || '€';
  const summary = parsed.savingsSummary!;
  const datedRows = summary.datedRows || [];
  const minDate = parsed.statementMinDate || (datedRows[0] && datedRows[0].calDate);
  const maxDate = parsed.statementMaxDate || (datedRows[datedRows.length - 1] && datedRows[datedRows.length - 1].calDate) || minDate;
  const spanDays = (minDate && maxDate) ? Math.max(1, maxDate.epochDay - minDate.epochDay + 1) : 30;

  const hasCashFlows = (summary.interestEarnedTotal > 0) || (summary.depositsTotal > 0) || (summary.withdrawalsTotal > 0);
  const isShortPeriod = hasCashFlows && spanDays < 28;
  let monthsCovered = 1;
  if (isShortPeriod) {
    monthsCovered = Math.max(spanDays, 7) / AVG_DAYS_PER_MONTH;
  } else if (spanDays > 33) {
    monthsCovered = spanDays / AVG_DAYS_PER_MONTH;
  }

  const isMultiMonth = !isShortPeriod && monthsCovered > 1.15;
  const periodLabel = formatDatePeriodLabel(minDate, maxDate);
  const durationLabel = formatDaySpanLabel(spanDays);
  const monthsLabel = isShortPeriod ? `${spanDays}d` : formatMonthsCoveredLabel(monthsCovered);

  const closingBalance = parsed.closingBalance;
  const detectedRatePct = summary.detectedRatePct;
  const excessRatePct = summary.excessRatePct;
  const tierCap = summary.tierCap;
  const dirtTaxWithheld = summary.dirtTaxWithheld || 0;

  const dayBalMap = new Map<number, { label: string; value: number }>();
  const runningBal = Number.isFinite(closingBalance) ? closingBalance! : 0;
  for (const r of datedRows) {
    if (!r.calDate) continue;
    const val = r.balance !== null && Number.isFinite(r.balance) ? r.balance : Math.max(0, r.signedAmount);
    dayBalMap.set(r.calDate.epochDay, {
      label: `${r.calDate.day} ${MONTH_NAMES_SHORT[r.calDate.month - 1]}`,
      value: val
    });
  }
  let buckets = Array.from(dayBalMap.values());
  if (buckets.length > 6) {
    const step = (buckets.length - 1) / 5;
    buckets = Array.from({ length: 6 }, (_, i) => buckets[Math.round(i * step)]);
  } else if (buckets.length === 1) {
    const prev = minDate ? shiftCalDateByMonths(minDate, 0, -1) : null;
    buckets = [{ label: prev ? `${prev.day} ${MONTH_NAMES_SHORT[prev.month - 1]}` : 'Start', value: buckets[0].value }, buckets[0]];
  } else if (buckets.length === 0) {
    buckets = [{ label: 'Start', value: runningBal }, { label: 'Latest', value: runningBal }];
  }

  const values = buckets.map(b => b.value);
  const avgBal = values.reduce((a, b) => a + b, 0) / Math.max(1, values.length);
  const maxVal = Math.max(...values, avgBal, 1);
  const scaleMax = maxVal * 1.14;
  const xStart = 42;
  const xEnd = 338;
  const yBottom = 88;
  const yTop = 26;
  const valToY = (v: number) => Math.round(yBottom - (Math.max(0, v) / scaleMax) * (yBottom - yTop));

  const points: TrendChartPoint[] = buckets.map((b, idx) => ({
    x: Math.round(xStart + (idx / Math.max(1, buckets.length - 1)) * (xEnd - xStart)),
    y: valToY(b.value),
    label: b.label,
    value: b.value,
    valueText: formatMoneyCompact(b.value, sym),
    isPeak: false,
    isLast: idx === buckets.length - 1
  }));
  const avgY = Math.max(22, Math.min(84, valToY(avgBal)));
  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  const areaPath = `${linePath} L ${points[points.length - 1].x} 92 L ${points[0].x} 92 Z`;

  const hasTierCliff = Boolean(excessRatePct !== null && tierCap && closingBalance !== null && Number.isFinite(closingBalance) && closingBalance > tierCap + 100);
  let spikeBadgeText = 'Savings Pot';
  let spikeBadgeTone = 'is-good';
  if (hasTierCliff && excessRatePct !== null && tierCap) {
    spikeBadgeText = `${excessRatePct.toFixed(2).replace(/\.00$/, '')}% Above ${formatMoneyCompact(tierCap, sym)}`;
    spikeBadgeTone = 'is-warn';
  } else if (detectedRatePct !== null) {
    spikeBadgeText = `${detectedRatePct.toFixed(2).replace(/\.00$/, '')}% Gross AER`;
    spikeBadgeTone = detectedRatePct < 3.0 ? 'is-warn' : 'is-good';
  }

  const chart: TrendChartModel = {
    title: 'Savings Balance & Yield Snapshot',
    spikeBadgeText,
    spikeBadgeTone,
    avgLabel: `Avg Bal: ${formatMoneyCompact(avgBal, sym)}`,
    avgY,
    points,
    linePath,
    areaPath,
    ariaLabel: `Savings balance snapshot showing ${points.map(p => `${p.label} ${p.valueText}`).join(', ')}`
  };

  const displayCategories: CategoryBreakdown[] = [];
  const estAnnualAtCurrentTier = closingBalance !== null && Number.isFinite(closingBalance) && closingBalance > 0
    ? (hasTierCliff && tierCap && excessRatePct !== null
      ? (Math.min(closingBalance, tierCap) * ((detectedRatePct || 3.0) / 100) + Math.max(0, closingBalance - tierCap) * (excessRatePct / 100))
      : (closingBalance * ((detectedRatePct || 2.25) / 100)))
    : 0;
  const yieldMonthly = summary.interestEarnedTotal > 0
    ? (summary.interestEarnedTotal / monthsCovered)
    : (estAnnualAtCurrentTier / 12);

  if (summary.interestEarnedTotal > 0 || detectedRatePct !== null || (closingBalance !== null && Number.isFinite(closingBalance))) {
    const yieldBadge = hasTierCliff && excessRatePct !== null
      ? `${(detectedRatePct || 3).toFixed(2).replace(/\.00$/, '')}% / ${excessRatePct.toFixed(2)}% Tiered`
      : (detectedRatePct !== null ? `${detectedRatePct.toFixed(2).replace(/\.00$/, '')}% Gross` : 'Savings Yield');
    const yieldSub = hasTierCliff && closingBalance !== null && tierCap && excessRatePct !== null
      ? `${formatMoney(closingBalance - tierCap, sym)} above ${formatMoneyInt(tierCap, sym)} cap earns just ${excessRatePct.toFixed(2)}%`
      : dirtTaxWithheld > 0
        ? `Net of ${formatMoney(dirtTaxWithheld, sym)} DIRT withheld · ${periodLabel}`
        : detectedRatePct !== null && closingBalance !== null
          ? `${detectedRatePct.toFixed(2)}% gross rate on ${formatMoney(closingBalance, sym)} balance`
          : `Interest & yield pace across ${periodLabel}`;
    displayCategories.push({
      key: 'savings_yield',
      name: summary.interestEarnedTotal > 0 ? 'Interest & Yield Credited' : 'Projected Interest (Current Tier)',
      iconClass: 'cat-savings',
      bucket: 'save',
      tag: 'SAVINGS ›',
      total: summary.interestEarnedTotal > 0 ? summary.interestEarnedTotal : yieldMonthly,
      monthlyAmount: yieldMonthly,
      normMonths: monthsCovered,
      txCount: Math.max(1, summary.rowCount || 1),
      pct: 100,
      badgeText: yieldBadge,
      badgeTone: hasTierCliff || (detectedRatePct !== null && detectedRatePct < 3.0) ? 'status-warn' : 'status-good',
      subtitle: yieldSub,
      merchants: [
        {
          name: `${parsed.bankLabel || 'Savings'} Interest`,
          total: summary.interestEarnedTotal > 0 ? summary.interestEarnedTotal : yieldMonthly,
          monthlyAmount: yieldMonthly,
          count: Math.max(1, summary.rowCount || 1)
        }
      ]
    });
  }

  if (summary.depositsTotal > 0) {
    const depMo = summary.depositsTotal / monthsCovered;
    displayCategories.push({
      key: 'savings_in',
      name: 'Savings Deposits & Top-Ups',
      iconClass: 'cat-savings',
      bucket: 'save',
      tag: 'SAVINGS ›',
      total: summary.depositsTotal,
      monthlyAmount: depMo,
      normMonths: monthsCovered,
      txCount: Math.max(1, datedRows.filter(r => r.signedAmount > 0.005).length),
      pct: 100,
      badgeText: 'Inflows',
      badgeTone: 'status-good',
      subtitle: `${formatMoney(summary.depositsTotal, sym)} deposited across ${periodLabel}`,
      merchants: [{ name: 'Savings Top-Ups', total: summary.depositsTotal, monthlyAmount: depMo, count: 1 }]
    });
  }

  if (summary.withdrawalsTotal > 0) {
    const wdMo = summary.withdrawalsTotal / monthsCovered;
    displayCategories.push({
      key: 'savings_out',
      name: 'Transfers to Current Account',
      iconClass: 'cat-savings',
      bucket: 'save',
      tag: 'SAVINGS ›',
      total: summary.withdrawalsTotal,
      monthlyAmount: wdMo,
      normMonths: monthsCovered,
      txCount: Math.max(1, datedRows.filter(r => r.signedAmount < -0.005).length),
      pct: 100,
      badgeText: 'Outflows',
      badgeTone: 'status-good',
      subtitle: `${formatMoney(summary.withdrawalsTotal, sym)} withdrawn across ${periodLabel}`,
      merchants: [{ name: 'Current Account Transfers', total: summary.withdrawalsTotal, monthlyAmount: wdMo, count: 1 }]
    });
  }

  const categoriesByKey: Record<string, CategoryBreakdown> = {};
  const allMerchants: MerchantSummary[] = [];
  displayCategories.forEach(c => {
    categoriesByKey[c.key] = c;
    c.merchants.forEach(m => allMerchants.push({ ...m, catKey: c.key }));
  });

  const opportunities: SavingsOpportunity[] = [];
  if (hasTierCliff && closingBalance !== null && tierCap && excessRatePct !== null) {
    const excessBal = closingBalance - tierCap;
    const monthlyGain = Math.max(8, Math.round((excessBal * Math.max(0.01, 0.0325 - (excessRatePct / 100))) / 12));
    opportunities.push({
      title: 'Optimise Tiered Savings Cliff',
      tag: 'FINANCE ›',
      iconClass: 'cat-savings',
      monthlySavings: monthlyGain,
      annualSavings: monthlyGain * 12,
      description: `${formatMoney(excessBal, sym)} above the ${formatMoneyInt(tierCap, sym)} tier cap earns just ${excessRatePct.toFixed(2)}% AER. Moving excess into a 3.0%–3.25% AER uncapped pot adds ~${formatMoneyInt(monthlyGain * 12, sym)}/yr.`,
      suggestedAction: 'Compare high-yield deposit accounts via compare_prices(category="savings")'
    });
  } else if (closingBalance !== null && closingBalance > 500 && (detectedRatePct === null || detectedRatePct < 3.0)) {
    const currentRate = (detectedRatePct !== null ? detectedRatePct : 2.0) / 100;
    const spread = Math.max(0.006, 0.0325 - currentRate);
    const monthlyGain = Math.max(8, Math.round((closingBalance * spread) / 12));
    opportunities.push({
      title: 'Boost Instant-Access Yield',
      tag: 'FINANCE ›',
      iconClass: 'cat-savings',
      monthlySavings: monthlyGain,
      annualSavings: monthlyGain * 12,
      description: `Balance of ${formatMoney(closingBalance, sym)} earns ${detectedRatePct !== null ? `${detectedRatePct.toFixed(2)}%` : 'standard'} gross interest. Shifting to a 3.0%–3.25% AER pot adds ~${formatMoneyInt(monthlyGain, sym)}/mo (~${formatMoneyInt(monthlyGain * 12, sym)}/yr).`,
      suggestedAction: 'Compare high-yield deposit accounts via compare_prices(category="savings")'
    });
  }

  if (opportunities.length === 0) {
    opportunities.push({
      title: 'Automate Payday Savings Sweep',
      tag: 'FINANCE ›',
      iconClass: 'cat-savings',
      monthlySavings: 18,
      annualSavings: 216,
      description: 'Sweep unspent payday surplus from your current account into your highest-yield pot automatically (+~€216/yr).',
      suggestedAction: null
    });
  }

  const totalMonthlySavings = opportunities.reduce((s, o) => s + o.monthlySavings, 0);

  return {
    ok: true,
    isSample: false,
    isSavingsStatement: true,
    fileName: parsed.fileName,
    bankLabel: parsed.bankLabel,
    currencyCode: parsed.currencyCode,
    currencySymbol: sym,
    txCount: Math.max(1, summary.rowCount || 1),
    periodLabel,
    fullHistoryLabel: periodLabel,
    isLongHistoryTrimmed: false,
    extraordinaryItems: [],
    extraordinaryTotal: 0,
    spanDays,
    durationLabel,
    monthsLabel,
    isShortPeriod,
    isMultiMonth,
    monthsCovered,
    totalSpend: summary.withdrawalsTotal || 0,
    monthlySpend: Math.max(1, yieldMonthly),
    totalIncome: (summary.depositsTotal || 0) + (summary.interestEarnedTotal || 0),
    monthlyIncome: ((summary.depositsTotal || 0) + (summary.interestEarnedTotal || 0)) / monthsCovered,
    closingBalance,
    totalMonthlySavings,
    totalAnnualSavings: totalMonthlySavings * 12,
    chart,
    displayCategories,
    allCategories: displayCategories,
    categoriesByKey,
    allMerchants,
    opportunities,
    overlapCount: 0,
    activeSubCount: 0,
    activeSubRunRate: 0,
    endedSubMonthLabel: null,
    needsPct: 0,
    wantsPct: 0,
    savingsPct: 100
  };
}

export function buildRealAnalysisReport(parsed: ParsedCSVResult): AnalysisReport {
  if (parsed.isSavingsAccountOnly) {
    return buildSavingsStatementReport(parsed);
  }

  const AVG_DAYS_PER_MONTH = 30.4375;
  const MIN_FULL_MONTH_DAYS = 28;
  const FIXED_MONTHLY_CATS = new Set(['housing', 'utilities', 'insurance', 'subscriptions', 'card_bill']);

  const sym = parsed.currencySymbol;
  const rawExp = parsed.expenseTxs || [];
  const rawInc = parsed.incomeTxs || [];
  const allSorted = [...rawExp].sort((a, b) => a.calDate.epochDay - b.calDate.epochDay);
  const fullMinDate = parsed.statementMinDate || allSorted[0].calDate;
  const fullMaxDate = parsed.statementMaxDate || allSorted[allSorted.length - 1].calDate;
  const fullSpanDays = Math.max(1, fullMaxDate.epochDay - fullMinDate.epochDay + 1);
  const fullHistoryLabel = formatDatePeriodLabel(fullMinDate, fullMaxDate);

  let windowExpenses = rawExp;
  let windowIncome = rawInc;
  let windowTransfersTotal = parsed.savingsTransfersTotal || 0;
  let windowSavingsFlowNet = (parsed.savingsFlowTxs || []).reduce((s, t) => s + t.signedAmount, 0);
  let minDate = fullMinDate;
  let maxDate = fullMaxDate;
  let isLongHistoryTrimmed = false;

  if (fullSpanDays > 450) {
    const cutoffCalDate = shiftCalDateByMonths(fullMaxDate, -12, 1);
    const recentExpenses = rawExp.filter(tx => tx.calDate.epochDay >= cutoffCalDate.epochDay);
    if (recentExpenses.length >= 12) {
      windowExpenses = recentExpenses;
      windowIncome = rawInc.filter(tx => tx.calDate.epochDay >= cutoffCalDate.epochDay);
      windowTransfersTotal = (parsed.transferTxs || [])
        .filter(tx => tx.calDate.epochDay >= cutoffCalDate.epochDay)
        .reduce((s, t) => s + t.amount, 0);
      windowSavingsFlowNet = (parsed.savingsFlowTxs || [])
        .filter(tx => tx.calDate.epochDay >= cutoffCalDate.epochDay)
        .reduce((s, t) => s + t.signedAmount, 0);
      minDate = cutoffCalDate;
      maxDate = fullMaxDate;
      isLongHistoryTrimmed = true;
    }
  }

  const spanDays = Math.max(1, maxDate.epochDay - minDate.epochDay + 1);
  const isShortPeriod = spanDays < MIN_FULL_MONTH_DAYS;

  let monthsCovered = 1;
  if (isShortPeriod) {
    monthsCovered = Math.max(spanDays, 7) / AVG_DAYS_PER_MONTH;
  } else if (isLongHistoryTrimmed) {
    monthsCovered = 12;
  } else {
    const maxMonthDays = daysInCalendarMonth(maxDate.year, maxDate.month);
    const coversCleanCalendarMonths = minDate.day <= 3 && maxDate.day >= (maxMonthDays - 2);
    const calMonthsSpan = (maxDate.year - minDate.year) * 12 + (maxDate.month - minDate.month) + 1;
    if (coversCleanCalendarMonths && calMonthsSpan >= 1) {
      monthsCovered = calMonthsSpan;
    } else if (spanDays <= 33) {
      monthsCovered = 1;
    } else {
      monthsCovered = spanDays / AVG_DAYS_PER_MONTH;
    }
  }

  let expenseTxs = windowExpenses;
  let extraordinaryItems: Array<{ name: string; total: number; count: number; isTax: boolean }> = [];
  let extraordinaryTotal = 0;

  if (!isShortPeriod && spanDays >= 55) {
    const preMerchants = new Map<string, { name: string; total: number; count: number; maxSingle: number; catKey: string; sampleRaw: string }>();
    for (const tx of windowExpenses) {
      const pm = preMerchants.get(tx.merchant) || {
        name: tx.merchant, total: 0, count: 0, maxSingle: 0, catKey: tx.catKey, sampleRaw: tx.rawText || ''
      };
      pm.total += tx.amount;
      pm.count += 1;
      if (tx.amount > pm.maxSingle) pm.maxSingle = tx.amount;
      preMerchants.set(tx.merchant, pm);
    }

    const extraordinaryNamesSet = new Set<string>();
    for (const pm of preMerchants.values()) {
      const isTaxPayment = TAX_AUTHORITY_REGEX.test(`${pm.name} ${pm.sampleRaw}`) && pm.total >= 500;
      const isMajorCapital = pm.catKey !== 'housing' && pm.catKey !== 'card_bill' && pm.count <= 4 && pm.maxSingle >= 5000;
      const isCorporateOneOff =
        (pm.catKey === 'other' || pm.catKey === 'household_transfer') &&
        pm.count <= 2 &&
        pm.maxSingle >= 1000 &&
        /\b(limited|ltd|dac|plc|inc|gmbh|solicitors?|notary|capital|investments?|holdings?|ventures?)\b/i.test(`${pm.name} ${pm.sampleRaw}`);
      if (isTaxPayment || isMajorCapital || isCorporateOneOff) {
        extraordinaryNamesSet.add(pm.name);
      }
    }

    if (extraordinaryNamesSet.size > 0) {
      const remaining = windowExpenses.filter(tx => !extraordinaryNamesSet.has(tx.merchant));
      if (remaining.length >= 5) {
        expenseTxs = remaining;
        extraordinaryItems = Array.from(extraordinaryNamesSet)
          .map(name => {
            const pm = preMerchants.get(name)!;
            return {
              name: pm.name,
              total: pm.total,
              count: pm.count,
              isTax: TAX_AUTHORITY_REGEX.test(`${pm.name} ${pm.sampleRaw}`)
            };
          })
          .sort((a, b) => b.total - a.total);
        extraordinaryTotal = extraordinaryItems.reduce((s, x) => s + x.total, 0);
      }
    }
  }

  const isMultiMonth = !isShortPeriod && monthsCovered > 1.15;
  const periodLabel = formatDatePeriodLabel(minDate, maxDate);
  const durationLabel = formatDaySpanLabel(spanDays);
  const monthsLabel = isShortPeriod ? `${spanDays}d` : formatMonthsCoveredLabel(monthsCovered);

  const totalSpend = expenseTxs.reduce((s, t) => s + t.amount, 0);
  const totalIncome = windowIncome.reduce((s, t) => s + t.amount, 0);

  const incomeSourceMap = new Map<string, { name: string; total: number; count: number }>();
  for (const inc of windowIncome) {
    const key = inc.merchant || 'Income';
    const existingInc = incomeSourceMap.get(key) || { name: key, total: 0, count: 0 };
    existingInc.total += inc.amount;
    existingInc.count += 1;
    incomeSourceMap.set(key, existingInc);
  }
  let paydayNormalized = false;
  const allIncomeSources = Array.from(incomeSourceMap.values())
    .sort((a, b) => b.total - a.total)
    .map(src => {
      const isPaydayCycle =
        !isShortPeriod &&
        monthsCovered >= 1.4 &&
        src.count >= 2 &&
        src.total / src.count >= 1200 &&
        Math.abs(monthsCovered - src.count) >= 0.18 &&
        Math.abs(monthsCovered - src.count) <= 0.95;
      if (isPaydayCycle) paydayNormalized = true;
      const denom = isPaydayCycle ? src.count : Math.max(monthsCovered, 0.25);
      return {
        name: src.name,
        total: Math.round(src.total * 100) / 100,
        monthlyAmount: Math.round((src.total / denom) * 100) / 100,
        count: src.count,
        isPaydayNormalized: isPaydayCycle
      };
    });
  const incomeSources = allIncomeSources.slice(0, 6);

  const catGroups = new Map<string, { key: string; total: number; txCount: number; merchantMap: Map<string, MerchantSummary> }>();
  const globalMerchants = new Map<string, MerchantSummary>();

  for (const tx of expenseTxs) {
    if (!catGroups.has(tx.catKey)) {
      catGroups.set(tx.catKey, { key: tx.catKey, total: 0, txCount: 0, merchantMap: new Map() });
    }
    const g = catGroups.get(tx.catKey)!;
    g.total += tx.amount;
    g.txCount += 1;

    const mEntry = g.merchantMap.get(tx.merchant) || {
      name: tx.merchant,
      total: 0,
      monthlyAmount: 0,
      count: 0,
      lastEpochDay: tx.calDate.epochDay,
      lastCalDate: tx.calDate,
      latestAmount: tx.amount
    };
    mEntry.total += tx.amount;
    mEntry.count += 1;
    if (tx.calDate.epochDay >= (mEntry.lastEpochDay || 0)) {
      mEntry.lastEpochDay = tx.calDate.epochDay;
      mEntry.lastCalDate = tx.calDate;
      mEntry.latestAmount = tx.amount;
    }
    g.merchantMap.set(tx.merchant, mEntry);

    const gm = globalMerchants.get(tx.merchant) || {
      name: tx.merchant,
      total: 0,
      monthlyAmount: 0,
      count: 0,
      catKey: tx.catKey,
      lastEpochDay: tx.calDate.epochDay,
      lastCalDate: tx.calDate,
      latestAmount: tx.amount
    };
    gm.total += tx.amount;
    gm.count += 1;
    if (tx.calDate.epochDay >= (gm.lastEpochDay || 0)) {
      gm.lastEpochDay = tx.calDate.epochDay;
      gm.lastCalDate = tx.calDate;
      gm.latestAmount = tx.amount;
    }
    globalMerchants.set(tx.merchant, gm);
  }

  const computeMerchantMonthly = (total: number, count: number, catKey: string) => {
    if (isShortPeriod && FIXED_MONTHLY_CATS.has(catKey) && count === 1) {
      return total;
    }
    return total / monthsCovered;
  };

  for (const gm of globalMerchants.values()) {
    gm.monthlyAmount = computeMerchantMonthly(gm.total, gm.count, gm.catKey || 'other');
  }

  const rawCategories: CategoryBreakdown[] = Array.from(catGroups.values())
    .map(g => {
      const meta = CATEGORY_META[g.key] || CATEGORY_META.other;
      const merchants = Array.from(g.merchantMap.values())
        .map(m => {
          const monthlyAmount = computeMerchantMonthly(m.total, m.count, g.key);
          const isOneOffStorePurchase = g.key === 'subscriptions'
            && spanDays >= 65
            && /^(Apple Services|YouTube Premium)$/.test(m.name)
            && m.count === 1
            && (maxDate.epochDay - (m.lastEpochDay || 0)) > 20;
          const isActive = g.key !== 'subscriptions'
            || (!isOneOffStorePurchase && (spanDays < 45 || (maxDate.epochDay - (m.lastEpochDay || 0)) <= 45));
          const activePlanRate = (g.key === 'subscriptions' && isActive && m.count >= 2 && (m.latestAmount || 0) >= 4 && (m.latestAmount || 0) <= 65 && (m.latestAmount || 0) > monthlyAmount * 1.35)
            ? m.latestAmount!
            : null;
          return { ...m, monthlyAmount, isActive, activePlanRate };
        })
        .sort((a, b) => b.monthlyAmount - a.monthlyAmount);
      const monthlyAmount = merchants.reduce((s, m) => s + m.monthlyAmount, 0);
      const normMonths = monthlyAmount > 0 ? (g.total / monthlyAmount) : monthsCovered;
      return {
        key: g.key,
        name: meta.name,
        iconClass: meta.iconClass,
        bucket: meta.bucket,
        tag: meta.tag,
        total: g.total,
        monthlyAmount,
        normMonths,
        txCount: g.txCount,
        pct: 0,
        merchants
      };
    })
    .sort((a, b) => b.monthlyAmount - a.monthlyAmount);

  const monthlySpend = rawCategories.reduce((s, c) => s + c.monthlyAmount, 0);
  const baseAllCategories = rawCategories.map(c => ({
    ...c,
    pct: monthlySpend > 0 && c.monthlyAmount > 0
      ? Math.max(1, Math.round((c.monthlyAmount / monthlySpend) * 100))
      : 0
  }));

  const monthlyIncome = !isShortPeriod
    ? (paydayNormalized
        ? allIncomeSources.reduce((s, src) => s + src.monthlyAmount, 0)
        : totalIncome / monthsCovered)
    : (windowIncome.length === 1 && totalIncome >= 750 ? totalIncome : (totalIncome / monthsCovered));
  const monthlyTransferOutflows = isShortPeriod
    ? windowTransfersTotal
    : (windowTransfersTotal / monthsCovered);
  const monthlyNetSavingsDeposits = Math.max(
    0,
    isShortPeriod ? windowSavingsFlowNet : (windowSavingsFlowNet / monthsCovered)
  );

  const subCat = baseAllCategories.find(c => c.key === 'subscriptions');
  const subMerchants = subCat ? subCat.merchants : [];
  const activeSubs = subMerchants.filter(m => m.isActive);
  const videoSubs = activeSubs.filter(m => VIDEO_STREAM_REGEX.test(m.name));
  const audioSubs = activeSubs.filter(m => AUDIO_CLOUD_REGEX.test(m.name));
  const seenOverlapPool = new Set<string>();
  const overlapPool: MerchantSummary[] = [];
  for (const m of [...(videoSubs.length >= 2 ? videoSubs.slice(1) : []), ...(audioSubs.length >= 2 ? audioSubs.slice(1) : [])]) {
    if (!seenOverlapPool.has(m.name)) {
      seenOverlapPool.add(m.name);
      overlapPool.push(m);
    }
  }
  const overlapCount = overlapPool.length;
  const seenOverlapGroup = new Set<string>();
  const overlapGroupSubs: MerchantSummary[] = [];
  for (const m of [...(videoSubs.length >= 2 ? videoSubs : []), ...(audioSubs.length >= 2 ? audioSubs : [])]) {
    if (!seenOverlapGroup.has(m.name)) {
      seenOverlapGroup.add(m.name);
      overlapGroupSubs.push(m);
    }
  }
  const latestSubCal = subMerchants.reduce<CalDate | null>((best, m) => (!best || (m.lastEpochDay || 0) > best.epochDay ? (m.lastCalDate || null) : best), null);
  const endedSubMonthLabel = (subMerchants.length > 0 && activeSubs.length === 0 && latestSubCal)
    ? MONTH_NAMES_SHORT[latestSubCal.month - 1]
    : null;

  const allCategories = baseAllCategories.map(cat => {
    const topNames = cat.merchants.slice(0, 2).map(m => m.name).join(', ');
    const monthlyTxRate = cat.txCount / Math.max(cat.normMonths, 0.2);
    const scaledPeriod = isShortPeriod || isMultiMonth;
    let badgeText = scaledPeriod && cat.txCount >= 2 && Math.abs(cat.normMonths - 1) > 0.15
      ? `~${Math.max(1, Math.round(monthlyTxRate))}/mo txns`
      : `${cat.txCount} ${cat.txCount === 1 ? 'txn' : 'txns'}`;
    let badgeTone = 'status-good';
    let subtitle = `${cat.pct}% of monthly spend${topNames ? ` · ${topNames}` : ''}`;

    if (cat.key === 'housing') {
      badgeText = cat.pct > 36 ? `${cat.pct}% of Monthly` : 'Within Benchmark';
      badgeTone = cat.pct > 36 ? 'status-warn' : 'status-good';
    } else if (cat.key === 'card_bill') {
      badgeText = 'Debt & Repayments';
      badgeTone = cat.pct >= 35 ? 'status-warn' : 'status-good';
    } else if (cat.key === 'insurance') {
      badgeText = 'Renewal Check';
      badgeTone = 'status-good';
    } else if (cat.key === 'household_transfer') {
      badgeText = 'Bank Transfers';
      badgeTone = 'status-good';
      subtitle = `${cat.pct}% of monthly spend · Direct transfers${topNames ? ` (${topNames})` : ''}`;
    } else if (cat.key === 'travel' && cat.pct >= 40) {
      badgeText = 'Trip Spend';
    } else if (cat.key === 'dining') {
      if (cat.pct >= 13 || cat.monthlyAmount >= 180 || monthlyTxRate >= 8) {
        badgeText = scaledPeriod ? `~${Math.max(1, Math.round(monthlyTxRate))}/mo Orders` : `${cat.txCount} Orders`;
        badgeTone = 'status-warn';
      } else {
        badgeText = 'Steady';
      }
      const visitsCopy = scaledPeriod ? `~${Math.max(1, Math.round(monthlyTxRate))} visits/mo` : `${cat.txCount} ${cat.txCount === 1 ? 'visit' : 'visits'}`;
      subtitle = `${cat.pct}% of monthly spend · ${visitsCopy}${topNames ? ` · ${topNames}` : ''}`;
    } else if (cat.key === 'utilities') {
      badgeText = cat.monthlyAmount >= 60 ? 'Tariff Check' : 'Normal';
      badgeTone = cat.monthlyAmount >= 60 ? 'status-warn' : 'status-good';
    } else if (cat.key === 'subscriptions') {
      if (endedSubMonthLabel) {
        badgeText = `Ended ${endedSubMonthLabel}`;
        badgeTone = 'status-good';
        const subNames = subMerchants.slice(0, 2).map(m => m.name).join(', ');
        subtitle = `${cat.pct}% of monthly spend${subNames ? ` · ${subNames} (last ${endedSubMonthLabel})` : ''}`;
      } else {
        const activeList = activeSubs.length > 0 ? activeSubs : subMerchants;
        if (overlapCount > 0) {
          badgeText = `${overlapCount} ${overlapCount === 1 ? 'Overlap' : 'Overlaps'}`;
          badgeTone = 'status-warn';
        } else if (activeList.length >= 3) {
          badgeText = `${activeList.length} Recurring`;
          badgeTone = 'status-warn';
        } else {
          badgeText = `${activeList.length} Active`;
        }
        const subNames = activeList.slice(0, 3).map(m => m.name).join(', ');
        subtitle = `${cat.pct}% of monthly spend${subNames ? ` · ${subNames}` : ''}`;
      }
    } else if (cat.key === 'shopping' && cat.pct >= 18) {
      badgeText = 'Higher Share';
      badgeTone = 'status-warn';
    }

    return { ...cat, badgeText, badgeTone, subtitle };
  });
  const displayCategories = allCategories.slice(0, 6);

  const categoriesByKey: Record<string, CategoryBreakdown> = {};
  allCategories.forEach(c => { categoriesByKey[c.key] = c; });

  const candidateOpps: SavingsOpportunity[] = [];

  const monthlyOutflowBuffer = monthlySpend + Math.min(monthlyTransferOutflows, 2500);
  if (parsed.closingBalance !== null && parsed.closingBalance > Math.max(2000, monthlyOutflowBuffer * 1.4 + 1000)) {
    const spareRaw = parsed.closingBalance - monthlyOutflowBuffer * 1.2;
    const moveable = Math.min(50000, Math.max(1000, Math.floor(spareRaw / 500) * 500));
    const monthlyYield = Math.max(8, Math.round((moveable * 0.0325) / 12));
    candidateOpps.push({
      title: 'Put Idle Balance to Work',
      tag: 'FINANCE ›',
      iconClass: 'cat-savings',
      monthlySavings: monthlyYield,
      annualSavings: monthlyYield * 12,
      description: `Closing balance is ${formatMoney(parsed.closingBalance, sym)}. Moving ${formatMoneyInt(moveable, sym)} above your monthly buffer into a 3.0%–3.25% AER instant-access pot earns ~${formatMoneyInt(monthlyYield * 12, sym)}/yr.`,
      suggestedAction: `compare_prices(category="savings", depositBalanceEur=${moveable})`
    });
  }

  if (parsed.closingBalance !== null && parsed.closingBalance < -50) {
    const overdraftMag = Math.abs(parsed.closingBalance);
    const monthlyOverdraftDrag = Math.max(6, Math.round((overdraftMag * 0.14) / 12));
    candidateOpps.push({
      title: 'Clear Overdraft Interest Drag',
      tag: 'FINANCE ›',
      iconClass: 'cat-savings',
      monthlySavings: monthlyOverdraftDrag,
      annualSavings: monthlyOverdraftDrag * 12,
      description: `Closing balance is -${formatMoney(overdraftMag, sym)} overdrawn. Clearing this balance avoids ~14% APR overdraft interest drag (~${formatMoneyInt(monthlyOverdraftDrag * 12, sym)}/yr).`,
      suggestedAction: null
    });
  }

  const diningCat = categoriesByKey.dining;
  const hasDeliveryApp = Boolean(diningCat && diningCat.merchants.some(m => /\b(deliveroo|just eat|uber eats)\b/i.test(m.name)));
  if (diningCat && (diningCat.monthlyAmount >= 55 || (diningCat.monthlyAmount >= 30 && hasDeliveryApp))) {
    const saveMo = diningCat.monthlyAmount >= 55
      ? Math.max(12, Math.round(diningCat.monthlyAmount * 0.25))
      : Math.max(8, Math.round(diningCat.monthlyAmount * 0.25));
    const targetBudget = diningCat.monthlyAmount >= 55
      ? Math.max(40, Math.round((diningCat.monthlyAmount - saveMo) / 10) * 10)
      : Math.max(15, Math.floor((diningCat.monthlyAmount - saveMo) / 5) * 5);
    const topDining = diningCat.merchants.slice(0, 2).map(m => m.name).join(' & ');
    const diningOrdersMo = Math.max(1, Math.round(diningCat.txCount / Math.max(diningCat.normMonths, 0.2)));
    const diningLead = (isShortPeriod || isMultiMonth)
      ? `Dining & delivery${topDining ? ` (${topDining})` : ''} averages ${formatMoneyInt(diningCat.monthlyAmount, sym)}/mo (~${diningOrdersMo} orders/mo)`
      : `${diningCat.txCount} dining/cafe charges${topDining ? ` (${topDining})` : ''} averaged ${formatMoneyInt(diningCat.monthlyAmount, sym)}/mo`;
    candidateOpps.push({
      title: 'Dining & Delivery Guardrail',
      tag: 'DINING OUT ›',
      iconClass: 'cat-food',
      monthlySavings: saveMo,
      annualSavings: saveMo * 12,
      description: `${diningLead}. A ${formatMoneyInt(targetBudget, sym)}/mo guardrail recovers ${formatMoneyInt(saveMo, sym)}/mo.`,
      suggestedAction: `${formatMoneyInt(targetBudget, sym)}/mo Dining Budget`
    });
  }

  const activeSubRunRate = activeSubs.reduce((s, m) => s + (m.activePlanRate || m.monthlyAmount), 0);
  if (subCat && activeSubs.length > 0 && (subCat.monthlyAmount >= 14 || activeSubRunRate >= 14)) {
    const rateBasis = Math.max(subCat.monthlyAmount, activeSubRunRate);
    let saveMo = Math.max(7, Math.round(rateBasis * 0.32));
    if (overlapCount > 0) {
      const overlapSum = overlapPool.reduce((s, m) => s + (m.activePlanRate || m.monthlyAmount), 0);
      if (overlapSum >= 6) saveMo = Math.round(overlapSum);
    }
    saveMo = Math.min(saveMo, Math.max(6, Math.floor(rateBasis * 0.75)));
    const displaySubs = overlapCount > 0 && overlapGroupSubs.length >= 2 ? overlapGroupSubs : activeSubs;
    const subNames = displaySubs.slice(0, 4).map(m => m.name).join(', ');
    const subRateCopy = activeSubRunRate > subCat.monthlyAmount * 1.25
      ? `${formatMoney(activeSubRunRate, sym)}/mo active rate · ${formatMoney(subCat.monthlyAmount, sym)}/mo avg`
      : `${formatMoney(subCat.monthlyAmount, sym)}/mo`;
    candidateOpps.push({
      title: overlapCount > 0 ? 'Trim Overlapping Subscriptions' : 'Recurring Subscription Audit',
      tag: 'SUBSCRIPTIONS ›',
      iconClass: 'cat-entertainment',
      monthlySavings: saveMo,
      annualSavings: saveMo * 12,
      description: overlapCount > 0
        ? `Detected overlapping plans across ${subNames} (${subRateCopy}). Cancelling unused plans saves ~${formatMoneyInt(saveMo, sym)}/mo.`
        : `${activeSubs.length} active digital plans (${subNames}) run ${subRateCopy}. Auditing unused tiers recovers ~${formatMoneyInt(saveMo, sym)}/mo.`,
      suggestedAction: 'compare_prices(category="streaming")'
    });
  }

  const utilCat = categoriesByKey.utilities;
  if (utilCat && utilCat.monthlyAmount >= 45) {
    const saveMo = Math.min(65, Math.max(12, Math.round(utilCat.monthlyAmount * 0.20)));
    const utilNames = utilCat.merchants.slice(0, 2).map(m => m.name).join(' & ');
    candidateOpps.push({
      title: 'Utility & Broadband Tariff Check',
      tag: 'UTILITIES ›',
      iconClass: 'cat-utilities',
      monthlySavings: saveMo,
      annualSavings: saveMo * 12,
      description: `Bills across ${utilNames || 'utilities'} average ${formatMoneyInt(utilCat.monthlyAmount, sym)}/mo. Benchmarking out-of-contract Irish tariffs typically saves ~${formatMoneyInt(saveMo, sym)}/mo.`,
      suggestedAction: 'compare_prices(category="electricity") or compare_prices(category="broadband")'
    });
  }

  const shopCat = categoriesByKey.shopping;
  if (shopCat && shopCat.monthlyAmount >= 75) {
    const saveMo = Math.max(12, Math.round(shopCat.monthlyAmount * 0.18));
    const shopNames = shopCat.merchants.slice(0, 2).map(m => m.name).join(' & ');
    const targetCap = Math.max(50, Math.round((shopCat.monthlyAmount - saveMo) / 10) * 10);
    candidateOpps.push({
      title: 'Discretionary Shopping Pace Check',
      tag: 'SHOPPING ›',
      iconClass: 'cat-shopping',
      monthlySavings: saveMo,
      annualSavings: saveMo * 12,
      description: `Discretionary retail${shopNames ? ` (${shopNames})` : ''} averages ${formatMoneyInt(shopCat.monthlyAmount, sym)}/mo. Price-matching & a ${formatMoneyInt(targetCap, sym)}/mo cap saves ~${formatMoneyInt(saveMo, sym)}/mo.`,
      suggestedAction: `${formatMoneyInt(targetCap, sym)}/mo Shopping Cap`
    });
  }

  const cardBillCat = categoriesByKey.card_bill;
  if (cardBillCat && cardBillCat.monthlyAmount >= 150) {
    const saveMo = Math.min(60, Math.max(18, Math.round(cardBillCat.monthlyAmount * 0.07)));
    const cardName = cardBillCat.merchants[0]?.name || 'Credit Card D/D';
    candidateOpps.push({
      title: 'Itemise Credit Card Spend',
      tag: 'CARD BILL ›',
      iconClass: 'cat-card',
      monthlySavings: saveMo,
      annualSavings: saveMo * 12,
      description: `${cardName} averages ${formatMoneyInt(cardBillCat.monthlyAmount, sym)}/mo (${cardBillCat.pct}% of account spend). Uploading that credit card CSV itemises retail merchants & hidden recurring charges (~${formatMoneyInt(saveMo, sym)}/mo).`,
      suggestedAction: null
    });
  }

  const travelCat = categoriesByKey.travel;
  if (travelCat && travelCat.monthlyAmount >= 80 && candidateOpps.length < 3) {
    const saveMo = Math.min(45, Math.max(15, Math.round(travelCat.monthlyAmount * 0.13)));
    const travelNames = travelCat.merchants.slice(0, 2).map(m => m.name).join(' & ');
    candidateOpps.push({
      title: 'Holiday & Travel Sinking Pot',
      tag: 'TRAVEL ›',
      iconClass: 'cat-travel',
      monthlySavings: saveMo,
      annualSavings: saveMo * 12,
      description: `Travel & accommodation${travelNames ? ` (${travelNames})` : ''} averages ${formatMoneyInt(travelCat.monthlyAmount, sym)}/mo. Automating a dedicated holiday pot & off-peak rate alerts saves ~${formatMoneyInt(saveMo, sym)}/mo.`,
      suggestedAction: null
    });
  }

  if (candidateOpps.length === 0 && allCategories.length > 0) {
    const largestVar = allCategories.find(c => c.key !== 'housing' && c.key !== 'card_bill') || allCategories[0];
    const saveMo = Math.max(10, Math.round(largestVar.monthlyAmount * 0.10));
    const topM = largestVar.merchants.slice(0, 2).map(m => m.name).join(' & ');
    candidateOpps.push({
      title: `${largestVar.name} Monthly Pace Check`,
      tag: largestVar.tag,
      iconClass: largestVar.iconClass,
      monthlySavings: saveMo,
      annualSavings: saveMo * 12,
      description: `${largestVar.name}${topM ? ` (${topM})` : ''} averages ${formatMoney(largestVar.monthlyAmount, sym)}/mo (${largestVar.pct}% of monthly spend). A 10% pace guardrail recovers ~${formatMoneyInt(saveMo, sym)}/mo.`,
      suggestedAction: null
    });
  }

  candidateOpps.sort((a, b) => b.monthlySavings - a.monthlySavings);
  const opportunities = candidateOpps.slice(0, 4);
  const totalMonthlySavings = opportunities.reduce((s, o) => s + o.monthlySavings, 0);

  const needsMonthly = allCategories.filter(c => c.bucket === 'need').reduce((s, c) => s + c.monthlyAmount, 0);
  const wantsMonthly = allCategories.filter(c => c.bucket === 'want').reduce((s, c) => s + c.monthlyAmount, 0);
  const inferredMonthlySavings = Math.max(
    monthlyNetSavingsDeposits,
    monthlyIncome > monthlySpend ? (monthlyIncome - monthlySpend) : 0
  );
  const splitBase = Math.max(monthlySpend + inferredMonthlySavings, 1);
  const needsPct = Math.round((needsMonthly / splitBase) * 100);
  const wantsPct = Math.round((wantsMonthly / splitBase) * 100);
  const savingsPct = Math.max(0, 100 - needsPct - wantsPct);

  const chart = buildTrendChartModel(expenseTxs, sym, { minDate, maxDate, spanDays, monthlySpend, isShortPeriod });

  return {
    ok: true,
    isSample: false,
    fileName: parsed.fileName,
    bankLabel: parsed.bankLabel,
    currencyCode: parsed.currencyCode,
    currencySymbol: sym,
    txCount: expenseTxs.length,
    periodLabel,
    fullHistoryLabel,
    isLongHistoryTrimmed,
    extraordinaryItems,
    extraordinaryTotal,
    spanDays,
    durationLabel,
    monthsLabel,
    isShortPeriod,
    isMultiMonth,
    monthsCovered,
    totalSpend,
    monthlySpend,
    totalIncome,
    monthlyIncome,
    paydayNormalized,
    excludedTransferCount: (parsed.transferTxs || []).length,
    incomeSources,
    closingBalance: parsed.closingBalance,
    totalMonthlySavings,
    totalAnnualSavings: totalMonthlySavings * 12,
    chart,
    displayCategories,
    allCategories,
    categoriesByKey,
    allMerchants: Array.from(globalMerchants.values()).sort((a, b) => b.monthlyAmount - a.monthlyAmount),
    opportunities,
    overlapCount,
    activeSubCount: activeSubs.length,
    activeSubRunRate,
    endedSubMonthLabel,
    needsPct,
    wantsPct,
    savingsPct
  };
}

export function mergeMultipleParsedCSVs(parsedList: ParsedCSVResult[]): ParsedCSVResult {
  const valid = parsedList.filter(p => p.ok);
  if (valid.length === 0) {
    return parsedList[0] || {
      ok: false, errorCode: 'empty', fileName: 'combined.csv', bankLabel: null,
      currencyCode: 'EUR', currencySymbol: '€', closingBalance: null
    };
  }
  if (valid.length === 1) return valid[0];

  const nonSavings = valid.filter(p => !p.isSavingsAccountOnly);
  if (nonSavings.length === 0) return valid[0];

  // If combining a Current Account + a Credit Card CSV, strip current-account `card_bill` settlements to avoid double-counting!
  const hasCardCsv = nonSavings.some(p => /credit card/i.test(p.bankLabel || ''));
  const mergedExpenses: ExpenseTx[] = [];
  const mergedIncome: IncomeTx[] = [];
  const mergedTransfers: Array<{ calDate: CalDate; amount: number }> = [];
  const mergedSavingsFlows: Array<{ calDate: CalDate; signedAmount: number }> = [];
  let savingsTransfersTotal = 0;
  let totalClosingBal = 0;
  let hasBal = false;
  let minDate: CalDate | undefined;
  let maxDate: CalDate | undefined;

  for (const p of nonSavings) {
    const fx = (FX_TO_EUR[p.currencyCode] || 1.0);
    for (const exp of p.expenseTxs || []) {
      if (hasCardCsv && exp.catKey === 'card_bill' && !/credit card/i.test(p.bankLabel || '')) {
        continue;
      }
      mergedExpenses.push({ ...exp, amount: exp.amount * fx });
    }
    for (const inc of p.incomeTxs || []) {
      mergedIncome.push({ ...inc, amount: inc.amount * fx });
    }
    for (const tr of p.transferTxs || []) {
      mergedTransfers.push({ calDate: tr.calDate, amount: tr.amount * fx });
    }
    for (const sf of p.savingsFlowTxs || []) {
      mergedSavingsFlows.push({ calDate: sf.calDate, signedAmount: sf.signedAmount * fx });
    }
    savingsTransfersTotal += (p.savingsTransfersTotal || 0) * fx;
    if (p.closingBalance !== null && Number.isFinite(p.closingBalance) && !/credit card/i.test(p.bankLabel || '')) {
      totalClosingBal += p.closingBalance * fx;
      hasBal = true;
    }
    if (p.statementMinDate && (!minDate || p.statementMinDate.epochDay < minDate.epochDay)) {
      minDate = p.statementMinDate;
    }
    if (p.statementMaxDate && (!maxDate || p.statementMaxDate.epochDay > maxDate.epochDay)) {
      maxDate = p.statementMaxDate;
    }
  }

  const bankLabels = Array.from(new Set(valid.map(v => v.bankLabel || v.fileName)));
  return {
    ok: true,
    fileName: valid.map(v => v.fileName).join(' + '),
    bankLabel: bankLabels.join(' + '),
    currencyCode: 'EUR',
    currencySymbol: '€',
    closingBalance: hasBal ? totalClosingBal : null,
    statementMinDate: minDate,
    statementMaxDate: maxDate,
    expenseTxs: mergedExpenses,
    incomeTxs: mergedIncome,
    transferTxs: mergedTransfers,
    savingsFlowTxs: mergedSavingsFlows,
    savingsTransfersTotal
  };
}

export function buildSampleAnalysisReport(): AnalysisReport {
  const sym = '€';
  const sampleCategories: CategoryBreakdown[] = [
    {
      key: 'housing',
      name: 'Housing & Rent',
      iconClass: 'cat-housing',
      bucket: 'need',
      tag: 'HOUSING ›',
      total: 940.00,
      monthlyAmount: 940.00,
      normMonths: 1,
      txCount: 2,
      pct: 30,
      badgeText: 'Normal',
      badgeTone: 'status-good',
      subtitle: '30% of month · Within 30% benchmark',
      merchants: [
        { name: 'Dublin Letting Rent', total: 900.00, monthlyAmount: 900.00, count: 1 },
        { name: 'IKEA Dublin', total: 40.00, monthlyAmount: 40.00, count: 1 }
      ]
    },
    {
      key: 'groceries',
      name: 'Groceries',
      iconClass: 'cat-food',
      bucket: 'need',
      tag: 'GROCERIES ›',
      total: 485.00,
      monthlyAmount: 485.00,
      normMonths: 1,
      txCount: 16,
      pct: 15,
      badgeText: '16 visits',
      badgeTone: 'status-good',
      subtitle: '15% of month · Dunnes Stores, Tesco',
      merchants: [
        { name: 'Dunnes Stores', total: 264.20, monthlyAmount: 264.20, count: 7 },
        { name: 'Tesco', total: 220.80, monthlyAmount: 220.80, count: 9 }
      ]
    },
    {
      key: 'dining',
      name: 'Dining & Delivery',
      iconClass: 'cat-food',
      bucket: 'want',
      tag: 'DINING OUT ›',
      total: 340.00,
      monthlyAmount: 340.00,
      normMonths: 1,
      txCount: 18,
      pct: 11,
      badgeText: '18 Orders',
      badgeTone: 'status-warn',
      subtitle: '11% of month · +22% dining & delivery spike',
      merchants: [
        { name: 'Deliveroo', total: 196.50, monthlyAmount: 196.50, count: 9 },
        { name: '3fe & Local Cafés', total: 143.50, monthlyAmount: 143.50, count: 9 }
      ]
    },
    {
      key: 'shopping',
      name: 'Shopping & Lifestyle',
      iconClass: 'cat-shopping',
      bucket: 'want',
      tag: 'SHOPPING ›',
      total: 615.50,
      monthlyAmount: 615.50,
      normMonths: 1,
      txCount: 14,
      pct: 19,
      badgeText: 'Higher Share',
      badgeTone: 'status-warn',
      subtitle: '19% of month · Amazon, Zara',
      merchants: [
        { name: 'Amazon', total: 312.50, monthlyAmount: 312.50, count: 8 },
        { name: 'Zara', total: 185.00, monthlyAmount: 185.00, count: 3 },
        { name: 'Boots', total: 118.00, monthlyAmount: 118.00, count: 3 }
      ]
    },
    {
      key: 'transport',
      name: 'Transport & Commute',
      iconClass: 'cat-transport',
      bucket: 'need',
      tag: 'TRANSPORT ›',
      total: 438.00,
      monthlyAmount: 438.00,
      normMonths: 1,
      txCount: 19,
      pct: 14,
      badgeText: '19 txns',
      badgeTone: 'status-good',
      subtitle: '14% of month · Circle K, TFI Leap Card',
      merchants: [
        { name: 'Circle K', total: 268.00, monthlyAmount: 268.00, count: 5 },
        { name: 'TFI Leap Card', total: 96.00, monthlyAmount: 96.00, count: 8 },
        { name: 'FREENOW', total: 74.00, monthlyAmount: 74.00, count: 6 }
      ]
    },
    {
      key: 'utilities',
      name: 'Utilities & Broadband',
      iconClass: 'cat-utilities',
      bucket: 'need',
      tag: 'UTILITIES ›',
      total: 248.40,
      monthlyAmount: 248.40,
      normMonths: 1,
      txCount: 3,
      pct: 8,
      badgeText: 'Out of Contract',
      badgeTone: 'status-warn',
      subtitle: '8% of month · Standard electricity & broadband tariff detected',
      merchants: [
        { name: 'Electric Ireland', total: 168.41, monthlyAmount: 168.41, count: 1 },
        { name: 'Virgin Media', total: 59.99, monthlyAmount: 59.99, count: 1 },
        { name: 'Three', total: 20.00, monthlyAmount: 20.00, count: 1 }
      ]
    },
    {
      key: 'subscriptions',
      name: 'Subscriptions & Streaming',
      iconClass: 'cat-entertainment',
      bucket: 'want',
      tag: 'SUBSCRIPTIONS ›',
      total: 118.50,
      monthlyAmount: 118.50,
      normMonths: 1,
      txCount: 9,
      pct: 4,
      badgeText: '2 Overlaps',
      badgeTone: 'status-warn',
      subtitle: '4% of month · Netflix + Disney+, Spotify + Apple',
      merchants: [
        { name: 'FLYEfit', total: 39.00, monthlyAmount: 39.00, count: 1 },
        { name: 'OpenAI / ChatGPT', total: 22.55, monthlyAmount: 22.55, count: 1 },
        { name: 'Netflix', total: 16.99, monthlyAmount: 16.99, count: 1 },
        { name: 'Disney+', total: 11.99, monthlyAmount: 11.99, count: 1 },
        { name: 'Spotify', total: 11.99, monthlyAmount: 11.99, count: 1 },
        { name: 'Apple Services', total: 10.99, monthlyAmount: 10.99, count: 1 }
      ]
    }
  ];

  const categoriesByKey: Record<string, CategoryBreakdown> = {};
  const allMerchants: MerchantSummary[] = [];
  sampleCategories.forEach(c => {
    categoriesByKey[c.key] = c;
    c.merchants.forEach(m => allMerchants.push({ ...m, catKey: c.key }));
  });
  allMerchants.sort((a, b) => b.monthlyAmount - a.monthlyAmount);

  return {
    ok: true,
    isSample: true,
    fileName: 'revolut_spending_oct2026.csv',
    bankLabel: 'Revolut (Sample Statement)',
    currencyCode: 'EUR',
    currencySymbol: sym,
    txCount: 142,
    periodLabel: '1–31 Oct 2026',
    spanDays: 31,
    durationLabel: '31 days',
    monthsLabel: '1 mo',
    isShortPeriod: false,
    isMultiMonth: false,
    monthsCovered: 1,
    totalSpend: 3185.40,
    monthlySpend: 3185.40,
    totalIncome: 3500.00,
    monthlyIncome: 3500.00,
    closingBalance: 5680.00,
    totalMonthlySavings: 240,
    totalAnnualSavings: 2880,
    chart: {
      title: 'Monthly Spending Trend (6-Month)',
      spikeBadgeText: '+14% vs Avg',
      spikeBadgeTone: 'is-warn',
      avgLabel: '6m Avg: €1.38k/mo',
      avgY: 50,
      points: [
        { x: 42, y: 72, label: 'May', value: 1200, valueText: '€1.2k', isPeak: false, isLast: false },
        { x: 101, y: 44, label: 'Jun', value: 1450, valueText: '€1.45k', isPeak: false, isLast: false },
        { x: 160, y: 82, label: 'Jul', value: 1100, valueText: '€1.1k', isPeak: false, isLast: false },
        { x: 220, y: 24, label: 'Aug', value: 1600, valueText: '€1.6k', isPeak: false, isLast: false },
        { x: 279, y: 54, label: 'Sep', value: 1350, valueText: '€1.35k', isPeak: false, isLast: false },
        { x: 338, y: 26, label: 'Oct', value: 1580, valueText: '€1.58k', isPeak: true, isLast: true }
      ],
      linePath: 'M 42 72 L 101 44 L 160 82 L 220 24 L 279 54 L 338 26',
      areaPath: 'M 42 72 L 101 44 L 160 82 L 220 24 L 279 54 L 338 26 L 338 92 L 42 92 Z',
      ariaLabel: '6-month spending trend chart showing May €1.2k, Jun €1.45k, Jul €1.1k, Aug €1.6k, Sep €1.35k, Oct €1.58k'
    },
    displayCategories: sampleCategories.slice(0, 5),
    allCategories: sampleCategories,
    categoriesByKey,
    allMerchants,
    opportunities: [
      {
        title: 'Optimise Idle Cash',
        tag: 'FINANCE ›',
        iconClass: 'cat-savings',
        monthlySavings: 115,
        annualSavings: 1380,
        description: 'Move €3,000 idle balance into a high-yield savings pot so your spare cash earns interest.',
        suggestedAction: 'compare_prices(category="savings", depositBalanceEur=3000)'
      },
      {
        title: 'Dining & Delivery Guardrail',
        tag: 'DINING OUT ›',
        iconClass: 'cat-food',
        monthlySavings: 85,
        annualSavings: 1020,
        description: 'Dining & takeaway spiked +22% (18 orders). Setting a €255/mo guardrail recovers €85/mo.',
        suggestedAction: '€255/mo Dining Budget'
      },
      {
        title: 'Duplicate Subscriptions & Tariff Switch',
        tag: 'SUBSCRIPTIONS ›',
        iconClass: 'cat-entertainment',
        monthlySavings: 40,
        annualSavings: 480,
        description: '2 overlapping streaming plans (Netflix + Disney+, Spotify + Apple) & out-of-contract utility bills.',
        suggestedAction: 'compare_prices(category="broadband")'
      }
    ],
    overlapCount: 2,
    activeSubCount: 6,
    activeSubRunRate: 118.50,
    needsPct: 53,
    wantsPct: 38,
    savingsPct: 9
  };
}

