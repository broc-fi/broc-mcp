import dns from 'node:dns/promises';
import net from 'node:net';

export interface OpenAiFileIdRef {
  name?: string;
  id?: string;
  mime_type?: string;
  download_link?: string;
}

export interface RawCsvInputItem {
  fileName?: string;
  csvText?: string;
  csvBase64?: string;
  csvUrl?: string;
  filePath?: string;
  download_link?: string;
  name?: string;
}

export interface ResolvedCsvItem {
  fileName: string;
  csvText?: string;
  filePath?: string;
}

const MAX_REMOTE_CSV_BYTES = 10 * 1024 * 1024; // 10 MB cap per CSV file
const FETCH_TIMEOUT_MS = 8_000;
const MAX_REDIRECT_HOPS = 3;

/**
 * Decodes raw CSV bytes cleanly across UTF-8 (with/without BOM), UTF-16LE/BE (Excel Unicode exports),
 * and Windows-1252 / ISO-8859-1 (common in Irish/UK legacy bank exports containing the € sign 0x80).
 */
export function decodeCsvBuffer(buf: Buffer): string {
  if (buf.length === 0) return '';

  // UTF-16 LE BOM (FF FE)
  if (buf.length >= 2 && buf[0] === 0xff && buf[1] === 0xfe) {
    return new TextDecoder('utf-16le').decode(buf.subarray(2));
  }

  // UTF-16 BE BOM (FE FF)
  if (buf.length >= 2 && buf[0] === 0xfe && buf[1] === 0xff) {
    return new TextDecoder('utf-16be').decode(buf.subarray(2));
  }

  // UTF-8 BOM (EF BB BF)
  if (buf.length >= 3 && buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf) {
    return buf.subarray(3).toString('utf8');
  }

  // Try strict UTF-8 first; fall back to windows-1252 if legacy 8-bit characters (e.g. 0x80 '€', 0xA3 '£') appear
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(buf);
  } catch {
    return new TextDecoder('windows-1252').decode(buf);
  }
}

export function isPrivateOrReservedIp(ip: string): boolean {
  const normalized = ip.trim().toLowerCase();

  // Unwrap IPv4-mapped IPv6 addresses (e.g. ::ffff:127.0.0.1 or ::ffff:7f00:1)
  if (normalized.startsWith('::ffff:')) {
    const tail = normalized.slice(7);
    if (net.isIPv4(tail)) {
      return isPrivateOrReservedIp(tail);
    }
    const hexMatch = tail.match(/^([0-9a-f]{1,4}):([0-9a-f]{1,4})$/);
    if (hexMatch) {
      const hi = parseInt(hexMatch[1], 16);
      const lo = parseInt(hexMatch[2], 16);
      const ipv4 = `${(hi >> 8) & 0xff}.${hi & 0xff}.${(lo >> 8) & 0xff}.${lo & 0xff}`;
      return isPrivateOrReservedIp(ipv4);
    }
  }

  if (net.isIPv4(normalized)) {
    const parts = normalized.split('.').map(Number);
    const [a, b] = parts;
    if (a === 0) return true; // 0.0.0.0/8
    if (a === 10) return true; // 10.0.0.0/8 RFC1918
    if (a === 127) return true; // 127.0.0.0/8 Loopback
    if (a === 169 && b === 254) return true; // 169.254.0.0/16 Link-local & Cloud Metadata (169.254.169.254)
    if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12 RFC1918
    if (a === 192 && b === 168) return true; // 192.168.0.0/16 RFC1918
    if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 CGNAT
    if (a === 192 && b === 0 && (parts[2] === 0 || parts[2] === 2)) return true;
    if (a === 198 && (b === 18 || b === 19)) return true; // Benchmarking
    if (a === 198 && b === 51 && parts[2] === 100) return true;
    if (a === 203 && b === 0 && parts[2] === 113) return true;
    if (a >= 224) return true; // Multicast & Reserved (224.0.0.0/4+)
    return false;
  }

  if (net.isIPv6(normalized)) {
    if (normalized === '::' || normalized === '::1') return true; // Unspecified / Loopback
    if (normalized.startsWith('fc') || normalized.startsWith('fd')) return true; // Unique local fc00::/7
    if (/^fe[89ab]/.test(normalized)) return true; // Link-local fe80::/10
    if (normalized.startsWith('ff')) return true; // Multicast ff00::/8
    if (normalized.startsWith('2001:db8:')) return true; // Documentation
    return false;
  }

  // Unrecognized IP format -> block by default
  return true;
}

async function assertSafePublicHttpsUrl(rawUrl: string): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error('Invalid CSV URL format.');
  }

  if (parsed.protocol !== 'https:') {
    throw new Error('Only HTTPS URLs are permitted when fetching CSV attachments.');
  }

  if (parsed.username || parsed.password) {
    throw new Error('Credentials in CSV URLs are not permitted.');
  }

  const host = parsed.hostname.replace(/^\[|\]$/g, '').toLowerCase();
  if (
    !host ||
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal')
  ) {
    throw new Error('Internal or local hostnames are blocked for security.');
  }

  if (net.isIP(host)) {
    if (isPrivateOrReservedIp(host)) {
      throw new Error('Private, loopback, or metadata IP addresses are blocked for security.');
    }
    return parsed;
  }

  const records = await dns.lookup(host, { all: true, verbatim: true });
  if (!records || records.length === 0) {
    throw new Error(`Could not resolve hostname "${host}".`);
  }

  for (const rec of records) {
    if (isPrivateOrReservedIp(rec.address)) {
      throw new Error('CSV URL resolved to a private or reserved IP address and was blocked.');
    }
  }

  return parsed;
}

function inferCsvFileNameFromUrl(url: URL, fallback = 'statement.csv'): string {
  const lastSeg = decodeURIComponent(url.pathname.split('/').filter(Boolean).pop() || '').trim();
  if (lastSeg && /\.(csv|txt|tsv)$/i.test(lastSeg)) {
    return lastSeg.slice(0, 120);
  }
  return fallback;
}

/**
 * Downloads a remote CSV (such as ChatGPT's `files.oaiusercontent.com` signed attachment link
 * or a user-provided HTTPS CSV export URL) with SSRF protection, redirect validation, and byte caps.
 */
export async function fetchRemoteCsvSafely(
  rawUrl: string,
  fileNameHint?: string
): Promise<{ fileName: string; csvText: string }> {
  let currentUrl = rawUrl;

  for (let hop = 0; hop <= MAX_REDIRECT_HOPS; hop++) {
    const validatedUrl = await assertSafePublicHttpsUrl(currentUrl);
    const resp = await fetch(validatedUrl.href, {
      method: 'GET',
      redirect: 'manual',
      headers: {
        Accept: 'text/csv, text/plain, application/octet-stream;q=0.8, */*;q=0.5',
        'User-Agent': 'Broc-CSV-Analyzer/1.0 (+https://broc.fi)'
      },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS)
    });

    if (resp.status >= 300 && resp.status < 400) {
      const location = resp.headers.get('location');
      if (!location) {
        throw new Error(`Remote CSV URL returned redirect (${resp.status}) with no Location header.`);
      }
      currentUrl = new URL(location, validatedUrl).href;
      continue;
    }

    if (!resp.ok) {
      throw new Error(`Failed to download CSV attachment (HTTP ${resp.status}).`);
    }

    const contentLength = Number(resp.headers.get('content-length') || '0');
    if (contentLength > MAX_REMOTE_CSV_BYTES) {
      throw new Error(`CSV file exceeds the ${Math.round(MAX_REMOTE_CSV_BYTES / (1024 * 1024))}MB maximum size limit.`);
    }

    if (!resp.body) {
      throw new Error('Remote CSV response contained an empty body.');
    }

    const chunks: Uint8Array[] = [];
    let totalBytes = 0;
    const reader = resp.body.getReader();

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        totalBytes += value.byteLength;
        if (totalBytes > MAX_REMOTE_CSV_BYTES) {
          await reader.cancel().catch(() => {});
          throw new Error(`CSV file exceeds the ${Math.round(MAX_REMOTE_CSV_BYTES / (1024 * 1024))}MB maximum size limit.`);
        }
        chunks.push(value);
      }
    }

    const combined = Buffer.concat(chunks, totalBytes);
    const csvText = decodeCsvBuffer(combined);
    const fileName = fileNameHint || inferCsvFileNameFromUrl(validatedUrl);
    return { fileName, csvText };
  }

  throw new Error('Too many redirects while downloading CSV attachment.');
}

/**
 * Resolves any combination of chat-window CSV inputs (`csvText`, `csvBase64`, `csvUrl`,
 * OpenAI `openaiFileIdRefs`, `csvFiles`, or local `filePath`) into normalized items for `ingestCSVStatements`.
 */
export async function resolveChatCsvInputs(params: {
  csvText?: string;
  csvBase64?: string;
  csvUrl?: string;
  fileName?: string;
  filePath?: string;
  csvFiles?: RawCsvInputItem[];
  openaiFileIdRefs?: Array<string | OpenAiFileIdRef>;
}): Promise<{ ok: true; items: ResolvedCsvItem[] } | { ok: false; errorCode: string; errorMessage: string }> {
  const rawQueue: RawCsvInputItem[] = [];

  if (Array.isArray(params.openaiFileIdRefs)) {
    for (const ref of params.openaiFileIdRefs) {
      if (typeof ref === 'string' && ref.trim()) {
        if (/^https?:\/\//i.test(ref.trim())) {
          rawQueue.push({ csvUrl: ref.trim() });
        } else {
          return {
            ok: false,
            errorCode: 'unresolved_openai_file_ref',
            errorMessage:
              'Received a raw file ID string instead of a resolved download_link. Ensure `openaiFileIdRefs` is declared at the top level of the OpenAPI POST requestBody schema, or pass the CSV content via `csvText`.'
          };
        }
      } else if (ref && typeof ref === 'object' && ref.download_link) {
        rawQueue.push({
          fileName: ref.name || 'chatgpt_attachment.csv',
          csvUrl: ref.download_link
        });
      }
    }
  }

  if (Array.isArray(params.csvFiles) && params.csvFiles.length > 0) {
    rawQueue.push(...params.csvFiles);
  }

  if (params.csvText || params.csvBase64 || params.csvUrl || params.filePath) {
    rawQueue.push({
      fileName: params.fileName,
      csvText: params.csvText,
      csvBase64: params.csvBase64,
      csvUrl: params.csvUrl,
      filePath: params.filePath
    });
  }

  if (rawQueue.length === 0) {
    return {
      ok: false,
      errorCode: 'missing_csv_input',
      errorMessage:
        'No CSV statement provided. Attach a CSV in chat (`openaiFileIdRefs`), pass `csvText`, `csvBase64`, `csvUrl`, `csvFiles`, or `filePath` (local stdio). To preview with sample data, call `get_sample_spending_analysis`.'
    };
  }

  if (rawQueue.length > 10) {
    return {
      ok: false,
      errorCode: 'too_many_files',
      errorMessage: 'A maximum of 10 CSV files can be analyzed in a single request.'
    };
  }

  const resolved: ResolvedCsvItem[] = [];

  for (const item of rawQueue) {
    const fallbackName = item.fileName || item.name || 'statement.csv';

    if (item.csvText && item.csvText.trim()) {
      resolved.push({ fileName: fallbackName, csvText: item.csvText });
      continue;
    }

    if (item.csvBase64 && item.csvBase64.trim()) {
      try {
        // Strip optional data URI prefix e.g. "data:text/csv;base64,..."
        const cleanB64 = item.csvBase64.trim().replace(/^data:[^;]+;base64,/i, '');
        const buf = Buffer.from(cleanB64, 'base64');
        if (buf.byteLength > MAX_REMOTE_CSV_BYTES) {
          return {
            ok: false,
            errorCode: 'csv_too_large',
            errorMessage: `${fallbackName} exceeds the 10MB maximum CSV size.`
          };
        }
        resolved.push({ fileName: fallbackName, csvText: decodeCsvBuffer(buf) });
        continue;
      } catch {
        return {
          ok: false,
          errorCode: 'invalid_base64',
          errorMessage: `Could not decode base64 CSV payload for ${fallbackName}.`
        };
      }
    }

    const remoteUrl = item.csvUrl || item.download_link;
    if (remoteUrl && remoteUrl.trim()) {
      try {
        const fetched = await fetchRemoteCsvSafely(remoteUrl.trim(), item.fileName || item.name);
        resolved.push({ fileName: fetched.fileName, csvText: fetched.csvText });
        continue;
      } catch (err) {
        return {
          ok: false,
          errorCode: 'remote_csv_fetch_failed',
          errorMessage: `Could not fetch CSV attachment (${fallbackName}): ${(err as Error).message}`
        };
      }
    }

    if (item.filePath && item.filePath.trim()) {
      resolved.push({ fileName: fallbackName, filePath: item.filePath.trim() });
      continue;
    }
  }

  if (resolved.length === 0) {
    return {
      ok: false,
      errorCode: 'empty_csv_input',
      errorMessage: 'The provided CSV attachment or input was empty.'
    };
  }

  return { ok: true, items: resolved };
}

