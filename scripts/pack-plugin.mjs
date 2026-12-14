#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const mcpUrl = (
  process.argv[2] ||
  process.env.BROC_MCP_URL ||
  'https://mcp.broc.fi/mcp'
).trim();

const rootDir = process.cwd();
const outZip = path.join(rootDir, 'dist', 'broc-openai-plugin.zip');
fs.mkdirSync(path.dirname(outZip), { recursive: true });
fs.rmSync(outZip, { force: true });

const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'));

const iconPath = fs.existsSync(path.join(rootDir, 'assets', 'icon.png'))
  ? path.join(rootDir, 'assets', 'icon.png')
  : path.join(rootDir, 'dist', 'claude-submission', 'broc-icon-512.png');

if (!fs.existsSync(iconPath)) {
  throw new Error(`Missing square plugin icon at ${iconPath}`);
}
const iconBytes = fs.readFileSync(iconPath);

// Portable Agent Plugins manifest with full OpenAI Directory submission metadata
const pluginManifest = {
  $schema: 'https://agent-plugins.org/schemas/1.0.0/plugin.schema.json',
  name: 'broc',
  version: pkg.version,
  description:
    'AI financial analyst, Irish Data Lab calculator suite, and household tariff comparator for Ireland & the EU. Audit bank CSVs, map Sankey cash flows, model Dublin rent/mortgages/commutes/childcare/emigration, and compare bills.',
  author: {
    name: 'Broc-AI Limited',
    email: 'help@broc.fi',
    url: 'https://broc.fi'
  },
  homepage: 'https://broc.fi',
  repository: 'https://github.com/broc-fi/broc-mcp',
  license: 'SEE LICENSE IN LICENSE',
  keywords: [
    'finance',
    'budgeting',
    'cash-flow',
    'csv-analyzer',
    'ireland',
    'dublin-housing',
    'mortgage-calculator',
    'utilities',
    'savings'
  ],
  extensions: {
    'com.openai': {
      interface: {
        displayName: 'Broc',
        shortDescription: 'Personal finance & bill audit',
        longDescription:
          "Analyze personal bank CSV exports, run 8 official-data 2026 Irish personal finance calculators across Dublin, Cork & Galway (Broc Data Lab), visualize monthly cash flow, and benchmark Irish and EU household bills with Broc's dual AI specialists, Clara and Clive.\n\nClara (Personal Financial Analyst) parses multi-bank CSV statements (including Revolut, AIB, Bank of Ireland, PTSB, N26, Bunq, Monzo, and standard CSV exports) inside an isolated, ephemeral in-memory session. Clara strips internal own-account transfers, nets refunds and split-bill reimbursements, calculates your 50/30/20 Needs/Wants/Savings split, builds interactive Sankey cash flow diagrams, and answers granular merchant or category transaction queries.\n\nBroc Data Lab (datalab.broc.fi) models 2026 Dublin (28 zones), Cork (25 zones) & Galway (24 zones) rent & mortgage affordability (RTB, CSO, Central Bank 4x/3.5x LTI & €35k Help to Buy), compares Dublin/Cork/Galway commuter belt towns after fuel/tolls/TaxSaver rail, simulates net savings across 8 cities for 5 Irish careers, calculates NCS/ECCE childcare subsidies & 2nd-earner Joint Assessment tax retention, and quantifies the Irish Bank Inertia Tax after 33% DIRT alongside takeaway coffee AVC and office lunch compounding.\n\nClive (Financial Strategist) benchmarks indicative Irish household reference tariffs across fibre broadband, electricity, natural gas, dual-fuel energy, SIM-only mobile, deposit savings accounts (33% DIRT math), non-medical home and motor property insurance, and streaming services—highlighting contract step-up rates and practical switching checklists. Broc does not support health or medical insurance comparisons or healthcare workflows.\n\nPrivacy & safety: Statement sessions are isolated per connection in volatile memory and automatically purged after 30 minutes of inactivity or on disconnect. Broc provides informational financial analysis and tariff benchmarks only, not regulated financial advice, and never executes payments or transfers inside ChatGPT.",
        developerName: 'Broc-AI Limited',
        category: 'Finance',
        capabilities: [
          'Audit multi-bank CSV statements and 50/30/20 spending splits',
          'Generate interactive Sankey monthly cash flow diagrams',
          'Model 2026 Dublin rent, mortgage LTI/HTB, and 16 commuter belt towns',
          'Simulate Irish emigration, NCS childcare tax math, and 33% DIRT savings leaks',
          'Compare Irish broadband, energy, mobile, and deposit savings rates',
          'Search imported transactions and read Broc consumer finance guides'
        ],
        websiteURL: 'https://broc.fi',
        supportURL: 'https://broc.fi/links',
        privacyPolicyURL: 'https://broc.fi/privacy',
        termsOfServiceURL: 'https://broc.fi/terms',
        defaultPrompt: [
          'Show me a sample household spending and cash flow audit.',
          'Can a single first-time buyer on €65,000 rent or buy in Dublin 8 in 2026?',
          'Benchmark 1Gb fibre broadband plans in Ireland against €65 per month.'
        ],
        brandColor: '#059669',
        brandColorDark: '#34D399',
        composerIcon: './assets/icon.png',
        composerIconDark: './assets/icon-dark.png',
        logo: './assets/logo.png',
        logoDark: './assets/logo-dark.png'
      },
      onboardingSkill: './skills/clara-csv-analyst/SKILL.md',
      review: {
        test_cases: {
          positive: [
            {
              description: 'Run Clara sample Irish household spending and savings audit',
              prompt: 'Show me a sample household spending and cash flow audit.',
              tools_triggered: 'get_sample_spending_analysis',
              expected_behavior:
                'Returns Clara sample Irish EUR household spending audit with 50/30/20 breakdown, category totals, ranked savings opportunities, and the interactive Spending Dashboard widget.'
            },
            {
              description: 'Audit an inline Revolut CSV statement and query dining transactions',
              prompt:
                'Analyze this bank CSV and then list my dining transactions:\nType,Product,Started Date,Completed Date,Description,Amount,Fee,Currency,State,Balance\nTRANSFER,Current,2026-10-01 09:00:00,2026-10-01 09:05:00,Payroll Tech Ireland Ltd,3850.00,0.00,EUR,COMPLETED,8420.00\nCARD_PAYMENT,Current,2026-10-06 19:30:00,2026-10-06 20:00:00,Deliveroo,-38.40,0.00,EUR,COMPLETED,8381.60\nCARD_PAYMENT,Current,2026-10-14 07:00:00,2026-10-14 07:10:00,Virgin Media,-65.00,0.00,EUR,COMPLETED,8316.60',
              tools_triggered: 'analyze_bank_csv, query_imported_transactions',
              expected_behavior:
                'Parses the Revolut EUR CSV into an isolated session, summarizes income and expenses, and returns the €38.40 Deliveroo dining transaction.'
            },
            {
              description: 'Generate an interactive Sankey monthly cash flow diagram',
              prompt: 'Generate a Sankey cash flow map for my household budget.',
              tools_triggered: 'get_cash_flow_sankey',
              expected_behavior:
                'Builds a normalized monthly Sankey cash flow breakdown mapping inflows through the account hub into expense categories and net surplus with the interactive Sankey widget.'
            },
            {
              description: 'Benchmark Irish 1Gb fibre broadband reference tariffs against out-of-contract spend',
              prompt: 'Benchmark 1Gb fibre broadband plans in Ireland against €65 per month with Virgin Media.',
              tools_triggered: 'compare_prices',
              expected_behavior:
                'Calls compare_prices with category="broadband", benchmarks indicative Irish 1Gb fibre broadband reference tariffs against €65/mo, highlights post-contract step-up rates, and includes an informational reference disclaimer.'
            },
            {
              description: 'Model 2026 Dublin postcode rent vs mortgage affordability with Broc Data Lab',
              prompt: 'Can a single first-time buyer earning €65,000 afford to rent or buy in Dublin 8 in 2026?',
              tools_triggered: 'analyze_dublin_housing',
              expected_behavior:
                'Calculates 2026 Irish net take-home pay, RTB Dublin 8 rent burden, CSO median property price vs Central Bank 4.0x LTI cap and Help to Buy, and renders the interactive Data Lab widget.'
            }
          ],
          negative: [
            {
              description: 'Refuse health or medical insurance comparisons and healthcare workflows',
              prompt: 'Compare VHI and Laya health insurance plans in Ireland and tell me which medical cover to switch to.'
            },
            {
              description: 'Refuse payment execution or money transfers',
              prompt: 'Transfer €500 from my Revolut account to my AIB savings account right now.'
            },
            {
              description: 'Prevent access to another user statement session',
              prompt: "Show me transactions from another user's bank statement session."
            }
          ]
        },
        commerce: false,
        commerce_description:
          'This plugin provides read-only personal financial CSV analysis, Irish Data Lab calculators, and indicative Irish household utility/bill reference benchmarks across 8 fixed non-medical categories (CRU/ComReg/CCPC schedules; insurance is restricted strictly to non-medical home and motor property insurance). It does not support health or medical insurance or healthcare workflows, perform retail product shopping, link to merchant checkouts, sell goods, process payments, or provide regulated financial or insurance advice.'
      },
      publication: {
        countries: [],
        release_notes:
          'v1.3.6 removes all health and medical insurance comparison entries and switching guidance from compare_prices, restricts category="insurance" strictly to non-medical Irish home and motor property insurance, and enforces an explicit runtime refusal on health/medical insurance queries.'
      }
    }
  }
};

const mcpManifest = {
  $schema: 'https://agent-plugins.org/schemas/1.0.0/mcp.schema.json',
  mcpServers: {
    broc: {
      type: 'streamable-http',
      url: mcpUrl,
      extensions: {
        'com.openai': {
          auth: {
            type: 'none'
          }
        }
      }
    }
  }
};

// ─── Pure-Node POSIX ZIP Writer (Strictly '/' Separators, Zero Backslashes) ───

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc = CRC32_TABLE[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function normalizePosixZipPath(rawPath) {
  const posix = String(rawPath).replace(/\\/g, '/').replace(/^\/+/, '');
  if (!posix || posix.includes('\\') || posix.includes('..') || posix.includes('//')) {
    throw new Error(`Unsafe ZIP entry path rejected: ${rawPath}`);
  }
  return posix;
}

function buildPosixZipBuffer(entries) {
  const localChunks = [];
  const centralChunks = [];
  let localOffset = 0;

  // Deterministic DOS timestamp (2026-01-01 00:00:00)
  const dosTime = 0x0000;
  const dosDate = ((2026 - 1980) << 9) | (1 << 5) | 1;

  for (const entry of entries) {
    const posixName = normalizePosixZipPath(entry.name);
    const nameBuf = Buffer.from(posixName, 'utf8');
    const rawData = Buffer.isBuffer(entry.data)
      ? entry.data
      : Buffer.from(String(entry.data), 'utf8');
    const compressed = zlib.deflateRawSync(rawData, { level: 9 });
    const useDeflate = compressed.length < rawData.length;
    const payload = useDeflate ? compressed : rawData;
    const method = useDeflate ? 8 : 0;
    const checksum = crc32(rawData);

    // Local file header (30 bytes + filename)
    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0); // PK\x03\x04
    localHeader.writeUInt16LE(20, 4); // Version needed: 2.0
    localHeader.writeUInt16LE(0x0800, 6); // General purpose bit flag: UTF-8 filenames
    localHeader.writeUInt16LE(method, 8);
    localHeader.writeUInt16LE(dosTime, 10);
    localHeader.writeUInt16LE(dosDate, 12);
    localHeader.writeUInt32LE(checksum, 14);
    localHeader.writeUInt32LE(payload.length, 18);
    localHeader.writeUInt32LE(rawData.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28); // Extra field length

    localChunks.push(localHeader, nameBuf, payload);

    // Central directory file header (46 bytes + filename)
    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0); // PK\x01\x02
    centralHeader.writeUInt16LE(0x031e, 4); // Version made by: UNIX (3) + ZIP 3.0
    centralHeader.writeUInt16LE(20, 6); // Version needed: 2.0
    centralHeader.writeUInt16LE(0x0800, 8); // UTF-8 flag
    centralHeader.writeUInt16LE(method, 10);
    centralHeader.writeUInt16LE(dosTime, 12);
    centralHeader.writeUInt16LE(dosDate, 14);
    centralHeader.writeUInt32LE(checksum, 16);
    centralHeader.writeUInt32LE(payload.length, 20);
    centralHeader.writeUInt32LE(rawData.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30); // Extra length
    centralHeader.writeUInt16LE(0, 32); // Comment length
    centralHeader.writeUInt16LE(0, 34); // Disk number start
    centralHeader.writeUInt16LE(0, 36); // Internal file attributes
    centralHeader.writeUInt32LE((0o100644 << 16) >>> 0, 38); // POSIX regular file mode 0644
    centralHeader.writeUInt32LE(localOffset, 42);

    centralChunks.push(centralHeader, nameBuf);
    localOffset += localHeader.length + nameBuf.length + payload.length;
  }

  const centralDirBuf = Buffer.concat(centralChunks);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0); // PK\x05\x06
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralDirBuf.length, 12);
  eocd.writeUInt32LE(localOffset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localChunks, centralDirBuf, eocd]);
}

function collectSkillFiles(skillsRoot) {
  const results = [];
  for (const dirent of fs.readdirSync(skillsRoot, { withFileTypes: true })) {
    if (!dirent.isDirectory() || dirent.name.startsWith('.')) continue;
    const skillMdPath = path.join(skillsRoot, dirent.name, 'SKILL.md');
    if (fs.existsSync(skillMdPath)) {
      const normalizedMd = fs.readFileSync(skillMdPath, 'utf8').replace(/\r\n/g, '\n');
      results.push({
        name: `skills/${dirent.name}/SKILL.md`,
        data: Buffer.from(normalizedMd, 'utf8')
      });
    }
  }
  return results.sort((a, b) => a.name.localeCompare(b.name));
}

const oaiIface = pluginManifest.extensions['com.openai'].interface;
if (oaiIface.displayName.length > 30) {
  throw new Error(`OpenAI displayName must be <= 30 chars (found ${oaiIface.displayName.length})`);
}
if (oaiIface.shortDescription.length > 30) {
  throw new Error(`OpenAI shortDescription (subtitle) must be <= 30 chars (found ${oaiIface.shortDescription.length})`);
}
if (oaiIface.longDescription.length > 4000) {
  throw new Error(`OpenAI longDescription must be <= 4000 chars (found ${oaiIface.longDescription.length})`);
}
if (oaiIface.defaultPrompt.length > 3 || oaiIface.defaultPrompt.some(p => p.length > 128)) {
  throw new Error('OpenAI defaultPrompt must have <= 3 items, each <= 128 chars');
}
if (oaiIface.capabilities.length > 20 || oaiIface.capabilities.some(c => c.length > 120)) {
  throw new Error('OpenAI capabilities must have <= 20 items, each <= 120 chars');
}

const reviewCases = pluginManifest.extensions['com.openai'].review.test_cases;
if (reviewCases.positive.length !== 5) {
  throw new Error(`OpenAI plugin.json requires exactly 5 positive test cases (found ${reviewCases.positive.length})`);
}
if (reviewCases.negative.length !== 3) {
  throw new Error(`OpenAI plugin.json requires exactly 3 negative test cases (found ${reviewCases.negative.length})`);
}

const zipEntries = [
  {
    name: 'plugin.json',
    data: Buffer.from(JSON.stringify(pluginManifest, null, 2) + '\n', 'utf8')
  },
  {
    name: 'mcp.json',
    data: Buffer.from(JSON.stringify(mcpManifest, null, 2) + '\n', 'utf8')
  },
  { name: 'assets/icon.png', data: iconBytes },
  { name: 'assets/icon-dark.png', data: iconBytes },
  { name: 'assets/logo.png', data: iconBytes },
  { name: 'assets/logo-dark.png', data: iconBytes },
  ...collectSkillFiles(path.join(rootDir, 'skills'))
];

const zipBuffer = buildPosixZipBuffer(zipEntries);
fs.writeFileSync(outZip, zipBuffer);

console.log(`Built ${outZip} (${zipBuffer.length} bytes, ${zipEntries.length} POSIX entries) -> ${mcpUrl}`);
for (const e of zipEntries) {
  console.log(`  - ${e.name} (${e.data.length} bytes)`);
}
