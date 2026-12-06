#!/usr/bin/env node
import { generateKeyPairSync, createPrivateKey, createPublicKey } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const KEY_FILE = path.resolve(process.cwd(), '.mcp-registry-private.key');
const LEGACY_DNS_KEY_FILE = path.resolve(process.cwd(), 'dist', 'mcp-registry-ed25519.key');
const DOMAIN = process.env.BROC_REGISTRY_DOMAIN || 'broc.fi';

function resolvePublisherBin() {
  const winLocal = path.resolve(process.cwd(), 'dist', 'mcp-publisher', 'mcp-publisher.exe');
  if (process.platform === 'win32' && fs.existsSync(winLocal)) {
    return winLocal;
  }
  return 'mcp-publisher';
}

function derivePublicRecord(seedHex) {
  const pkcs8Der = Buffer.concat([
    Buffer.from('302e020100300506032b657004220420', 'hex'),
    Buffer.from(seedHex, 'hex')
  ]);
  const privKey = createPrivateKey({ key: pkcs8Der, format: 'der', type: 'pkcs8' });
  const spkiDer = createPublicKey(privKey).export({ format: 'der', type: 'spki' });
  const rawPub = spkiDer.subarray(spkiDer.length - 32);
  return `v=MCPv1; k=ed25519; p=${rawPub.toString('base64')}`;
}

function generateOrLoadKeypair() {
  if (fs.existsSync(KEY_FILE)) {
    const seedHex = fs.readFileSync(KEY_FILE, 'utf8').trim();
    if (!/^[a-f0-9]{64}$/i.test(seedHex)) {
      throw new Error(`${KEY_FILE} does not contain a valid 64-char hex Ed25519 seed.`);
    }
    return { seedHex, publicRecord: derivePublicRecord(seedHex), defaultMethod: 'http' };
  }

  if (fs.existsSync(LEGACY_DNS_KEY_FILE)) {
    const seedHex = fs.readFileSync(LEGACY_DNS_KEY_FILE, 'utf8').trim();
    if (/^[a-f0-9]{64}$/i.test(seedHex)) {
      return { seedHex, publicRecord: derivePublicRecord(seedHex), defaultMethod: 'dns' };
    }
  }

  const { publicKey, privateKey } = generateKeyPairSync('ed25519');
  const pkcs8Der = privateKey.export({ format: 'der', type: 'pkcs8' });
  const spkiDer = publicKey.export({ format: 'der', type: 'spki' });
  const rawSeed = pkcs8Der.subarray(pkcs8Der.length - 32);
  const rawPub = spkiDer.subarray(spkiDer.length - 32);
  const seedHex = rawSeed.toString('hex');

  fs.writeFileSync(KEY_FILE, `${seedHex}\n`, { encoding: 'utf8', mode: 0o600 });
  return {
    seedHex,
    publicRecord: `v=MCPv1; k=ed25519; p=${rawPub.toString('base64')}`,
    defaultMethod: 'http'
  };
}

const { seedHex, publicRecord, defaultMethod } = generateOrLoadKeypair();

if (process.argv.includes('--init') || process.argv.includes('--print-public')) {
  console.log('Public verification record (for https://broc.fi/.well-known/mcp-registry-auth or DNS TXT):');
  console.log(publicRecord);
  process.exit(0);
}

const publisherBin = resolvePublisherBin();
const method = process.argv.includes('--dns')
  ? 'dns'
  : process.argv.includes('--http')
    ? 'http'
    : defaultMethod;

console.log(`Authenticating with Official MCP Registry via ${method.toUpperCase()} (${DOMAIN})...`);
try {
  execFileSync(publisherBin, ['login', method, '--domain', DOMAIN, '--private-key', seedHex], {
    stdio: 'inherit'
  });
} catch {
  console.error(`Error: mcp-publisher login (${method}) failed.`);
  process.exit(1);
}

const primaryPath = path.resolve(process.cwd(), 'server.json');
const discoveryPath = path.resolve(process.cwd(), 'server.discovery.json');
const primaryJson = fs.readFileSync(primaryPath, 'utf8');

console.log('Validating & publishing canonical server.json (fi.broc/broc-mcp)...');
execFileSync(publisherBin, ['validate'], { stdio: 'inherit' });
execFileSync(publisherBin, ['publish'], { stdio: 'inherit' });

if (fs.existsSync(discoveryPath) && !process.argv.includes('--primary-only')) {
  const discoveryJson = fs.readFileSync(discoveryPath, 'utf8');
  try {
    fs.writeFileSync(primaryPath, discoveryJson, 'utf8');
    console.log('Validating & publishing keyword-discoverable server.discovery.json (fi.broc/personal-finance-bank-csv-budget-ireland)...');
    execFileSync(publisherBin, ['validate'], { stdio: 'inherit' });
    execFileSync(publisherBin, ['publish'], { stdio: 'inherit' });
  } finally {
    fs.writeFileSync(primaryPath, primaryJson, 'utf8');
  }
}
