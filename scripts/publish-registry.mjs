#!/usr/bin/env node
import { generateKeyPairSync, createPrivateKey, createPublicKey } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const KEY_FILE = path.resolve(process.cwd(), '.mcp-registry-private.key');
const DOMAIN = process.env.BROC_REGISTRY_DOMAIN || 'broc.fi';

function generateOrLoadKeypair() {
  if (fs.existsSync(KEY_FILE)) {
    const seedHex = fs.readFileSync(KEY_FILE, 'utf8').trim();
    if (!/^[a-f0-9]{64}$/i.test(seedHex)) {
      throw new Error(`${KEY_FILE} does not contain a valid 64-char hex Ed25519 seed.`);
    }
    // Reconstruct PKCS#8 DER from 32-byte Ed25519 seed prefix (302e020100300506032b657004220420)
    const pkcs8Der = Buffer.concat([
      Buffer.from('302e020100300506032b657004220420', 'hex'),
      Buffer.from(seedHex, 'hex')
    ]);
    const privKey = createPrivateKey({ key: pkcs8Der, format: 'der', type: 'pkcs8' });
    const spkiDer = createPublicKey(privKey).export({ format: 'der', type: 'spki' });
    const rawPub = spkiDer.subarray(spkiDer.length - 32);
    return { seedHex, publicRecord: `v=MCPv1; k=ed25519; p=${rawPub.toString('base64')}` };
  }

  const { publicKey, privateKey } = generateKeyPairSync('ed25519');
  const pkcs8Der = privateKey.export({ format: 'der', type: 'pkcs8' });
  const spkiDer = publicKey.export({ format: 'der', type: 'spki' });
  const rawSeed = pkcs8Der.subarray(pkcs8Der.length - 32);
  const rawPub = spkiDer.subarray(spkiDer.length - 32);
  const seedHex = rawSeed.toString('hex');

  fs.writeFileSync(KEY_FILE, `${seedHex}\n`, { encoding: 'utf8', mode: 0o600 });
  return { seedHex, publicRecord: `v=MCPv1; k=ed25519; p=${rawPub.toString('base64')}` };
}

const { seedHex, publicRecord } = generateOrLoadKeypair();

if (process.argv.includes('--init') || process.argv.includes('--print-public')) {
  console.log('Saved private Ed25519 seed securely to .mcp-registry-private.key (gitignored, mode 0600).');
  console.log('\nPublic verification record (for https://broc.fi/.well-known/mcp-registry-auth or DNS TXT):');
  console.log(publicRecord);
  process.exit(0);
}

const method = process.argv.includes('--dns') ? 'dns' : 'http';
console.log(`Authenticating with Official MCP Registry via ${method.toUpperCase()} (${DOMAIN})...`);
try {
  execFileSync('mcp-publisher', ['login', method, '-domain', DOMAIN, '-private-key', seedHex], {
    stdio: 'inherit'
  });
} catch {
  console.error(`Error: mcp-publisher login (${method}) failed.`);
  process.exit(1);
}

console.log('Validating server.json...');
execFileSync('mcp-publisher', ['validate', 'server.json'], { stdio: 'inherit' });

console.log('Publishing to https://registry.modelcontextprotocol.io...');
execFileSync('mcp-publisher', ['publish'], { stdio: 'inherit' });
