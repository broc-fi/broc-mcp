#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';

const mcpUrl = (process.argv[2] || process.env.BROC_MCP_URL || 'https://mcp.broc.fi/mcp').trim();
const rootDir = process.cwd();
const outZip = path.join(rootDir, 'dist', 'broc-m365-copilot.zip');
fs.mkdirSync(path.dirname(outZip), { recursive: true });
fs.rmSync(outZip, { force: true });

const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'));

// ─── CRC32 Helper (shared by PNG & POSIX ZIP writers) ────────────────────────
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

function pngChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function encodeRgbaPng(width, height, getPixel) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = 1 + width * 4;
  const raw = Buffer.alloc(height * stride);
  for (let y = 0; y < height; y++) {
    const rowOffset = y * stride;
    raw[rowOffset] = 0; // filter None
    for (let x = 0; x < width; x++) {
      const [r, g, b, a] = getPixel(x, y);
      const px = rowOffset + 1 + x * 4;
      raw[px] = r;
      raw[px + 1] = g;
      raw[px + 2] = b;
      raw[px + 3] = a;
    }
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0))
  ]);
}

// 192x192 color icon (resize assets/icon.png via macOS sips when available, fallback to emerald brand icon)
function buildColorIcon192() {
  const srcIcon = path.join(rootDir, 'assets', 'icon.png');
  if (fs.existsSync(srcIcon) && process.platform === 'darwin') {
    const tmpOut = path.join(os.tmpdir(), `broc-m365-color-${process.pid}.png`);
    try {
      execFileSync('sips', ['-z', '192', '192', srcIcon, '--out', tmpOut], { stdio: 'ignore' });
      const bytes = fs.readFileSync(tmpOut);
      fs.rmSync(tmpOut, { force: true });
      return bytes;
    } catch {
      fs.rmSync(tmpOut, { force: true });
    }
  }
  return encodeRgbaPng(192, 192, (x, y) => {
    const pad = 16;
    if (x < pad || x >= 192 - pad || y < pad || y >= 192 - pad) return [5, 150, 105, 255];
    return [16, 185, 129, 255];
  });
}

// 32x32 monochrome white-on-transparent outline icon (required by Microsoft Partner Center validator)
function buildOutlineIcon32() {
  return encodeRgbaPng(32, 32, (x, y) => {
    // Crisp 3-bar ascending financial chart + baseline inside a transparent 32x32 canvas (strict RGB 255,255,255)
    const isBaseline = y >= 25 && y <= 27 && x >= 4 && x <= 27;
    const isBar1 = x >= 6 && x <= 10 && y >= 16 && y <= 23;
    const isBar2 = x >= 14 && x <= 18 && y >= 11 && y <= 23;
    const isBar3 = x >= 22 && x <= 26 && y >= 6 && y <= 23;
    if (isBaseline || isBar1 || isBar2 || isBar3) {
      return [255, 255, 255, 255];
    }
    return [255, 255, 255, 0];
  });
}

// Deterministic UUIDv5-style ID for Broc M365 Copilot App
const APP_ID = 'b70cf100-c1a4-4c11-9e26-b40cf1a9e201';

const m365Manifest = {
  $schema: 'https://developer.microsoft.com/en-us/json-schemas/teams/v1.19/MicrosoftTeams.schema.json',
  manifestVersion: '1.19',
  version: pkg.version,
  id: APP_ID,
  developer: {
    name: 'Broc-AI Limited',
    websiteUrl: 'https://broc.fi',
    privacyUrl: 'https://broc.fi/privacy',
    termsOfUseUrl: 'https://broc.fi/terms'
  },
  name: {
    short: 'Broc',
    full: 'Broc — Clara & Clive Financial Assistant'
  },
  description: {
    short: 'Audit bank CSVs, map Sankey cash flows & compare Irish household bills.',
    full: 'Analyze multi-bank CSV statements with Clara, visualize monthly Sankey cash flows, run 8 official-data 2026 Irish Data Lab calculators across Dublin, Cork & Galway, and benchmark broadband, energy, mobile & deposit savings rates after 33% DIRT with Clive. Ephemeral 30-minute isolated RAM sessions with zero disk persistence and no payment execution.'
  },
  icons: {
    outline: 'outline.png',
    color: 'color.png'
  },
  accentColor: '#059669',
  copilotAgents: {
    declarativeAgents: [
      {
        id: 'brocDeclarativeAgent',
        file: 'declarativeAgent.json'
      }
    ]
  },
  permissions: ['identity', 'messageTeamMembers'],
  validDomains: ['broc.fi', 'mcp.broc.fi']
};

const declarativeAgent = {
  $schema: 'https://developer.microsoft.com/json-schemas/copilot/declarative-agent/v1.8/schema.json',
  version: 'v1.8',
  name: 'Broc — Clara & Clive',
  description:
    'Audit multi-bank CSV statements, generate Sankey cash flow breakdowns, run 2026 Irish Data Lab calculators across Dublin, Cork & Galway, and compare Irish household bills.',
  instructions:
    'Use the Broc Remote MCP Server actions whenever a user asks to analyze a bank CSV export (Revolut, AIB, Bank of Ireland, PTSB, N26, Bunq, Monzo), view a sample spending audit, generate a Sankey monthly cash flow breakdown, model 2026 Irish rent/mortgage affordability, commuter belt costs, emigration net savings, NCS/ECCE childcare subsidies, or 33% DIRT deposit inertia across Dublin, Cork, and Galway, or compare Irish broadband, electricity, gas, mobile, and savings rates. Present euro figures clearly and remind users that Broc provides informational financial analysis rather than regulated financial advice.',
  conversation_starters: [
    {
      title: 'Sample Household Audit',
      text: 'Run a sample Irish household spending and 50/30/20 cash flow audit with Clara.'
    },
    {
      title: '2026 Housing & Mortgage Check',
      text: 'Can a single first-time buyer on €65,000 afford to rent or buy in Dublin 8 in 2026?'
    },
    {
      title: 'Compare Broadband & Bills',
      text: 'Compare 1Gb fibre broadband plans in Ireland against €65 per month with Virgin Media.'
    },
    {
      title: '33% DIRT Savings Check',
      text: 'How much am I losing keeping €20,000 in a 0.10% Irish demand account after 33% DIRT?'
    }
  ],
  actions: [
    {
      id: 'brocMcpPlugin',
      file: 'ai-plugin.json'
    }
  ]
};

const aiPlugin = {
  $schema: 'https://developer.microsoft.com/json-schemas/copilot/plugin/v2.4/schema.json',
  schema_version: 'v2.4',
  name_for_human: 'Broc',
  description_for_human:
    'Audit bank CSV statements, run 2026 Irish Data Lab calculators, and compare household bills.',
  description_for_model:
    'Remote MCP tools for multi-bank CSV spending audits, Sankey cash flow diagrams, 2026 Irish Data Lab housing/commute/emigration/childcare/DIRT calculators (Dublin, Cork, Galway), and Irish utility/broadband/mobile/savings comparisons.',
  contact_email: 'help@broc.fi',
  namespace: 'broc',
  legal_info_url: 'https://broc.fi/terms',
  privacy_policy_url: 'https://broc.fi/privacy',
  runtimes: [
    {
      type: 'RemoteMCPServer',
      spec: {
        url: mcpUrl
      },
      auth: {
        type: 'None'
      }
    }
  ]
};

function buildPosixZipBuffer(entries) {
  const localChunks = [];
  const centralChunks = [];
  let localOffset = 0;
  const dosTime = 0x0000;
  const dosDate = ((2026 - 1980) << 9) | (1 << 5) | 1;

  for (const entry of entries) {
    const nameBuf = Buffer.from(entry.name, 'utf8');
    const rawData = Buffer.isBuffer(entry.data) ? entry.data : Buffer.from(String(entry.data), 'utf8');
    const compressed = zlib.deflateRawSync(rawData, { level: 9 });
    const useDeflate = compressed.length < rawData.length;
    const payload = useDeflate ? compressed : rawData;
    const method = useDeflate ? 8 : 0;
    const checksum = crc32(rawData);

    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4);
    localHeader.writeUInt16LE(0x0800, 6);
    localHeader.writeUInt16LE(method, 8);
    localHeader.writeUInt16LE(dosTime, 10);
    localHeader.writeUInt16LE(dosDate, 12);
    localHeader.writeUInt32LE(checksum, 14);
    localHeader.writeUInt32LE(payload.length, 18);
    localHeader.writeUInt32LE(rawData.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28);
    localChunks.push(localHeader, nameBuf, payload);

    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(0x031e, 4);
    centralHeader.writeUInt16LE(20, 6);
    centralHeader.writeUInt16LE(0x0800, 8);
    centralHeader.writeUInt16LE(method, 10);
    centralHeader.writeUInt16LE(dosTime, 12);
    centralHeader.writeUInt16LE(dosDate, 14);
    centralHeader.writeUInt32LE(checksum, 16);
    centralHeader.writeUInt32LE(payload.length, 20);
    centralHeader.writeUInt32LE(rawData.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30);
    centralHeader.writeUInt16LE(0, 32);
    centralHeader.writeUInt16LE(0, 34);
    centralHeader.writeUInt16LE(0, 36);
    centralHeader.writeUInt32LE((0o100644 << 16) >>> 0, 38);
    centralHeader.writeUInt32LE(localOffset, 42);
    centralChunks.push(centralHeader, nameBuf);
    localOffset += localHeader.length + nameBuf.length + payload.length;
  }

  const centralDirBuf = Buffer.concat(centralChunks);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralDirBuf.length, 12);
  eocd.writeUInt32LE(localOffset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localChunks, centralDirBuf, eocd]);
}

const entries = [
  { name: 'manifest.json', data: JSON.stringify(m365Manifest, null, 2) + '\n' },
  { name: 'declarativeAgent.json', data: JSON.stringify(declarativeAgent, null, 2) + '\n' },
  { name: 'ai-plugin.json', data: JSON.stringify(aiPlugin, null, 2) + '\n' },
  { name: 'color.png', data: buildColorIcon192() },
  { name: 'outline.png', data: buildOutlineIcon32() }
];

const zipBuf = buildPosixZipBuffer(entries);
fs.writeFileSync(outZip, zipBuf);

console.log(`Built ${outZip} (${zipBuf.length} bytes, ${entries.length} entries) -> ${mcpUrl}`);
for (const e of entries) {
  const len = Buffer.isBuffer(e.data) ? e.data.length : Buffer.byteLength(e.data);
  console.log(`  - ${e.name} (${len} bytes)`);
}
