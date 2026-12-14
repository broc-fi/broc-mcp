#!/usr/bin/env node
import assert from 'node:assert/strict';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';

const baseUrl = (
  process.argv[2] ||
  process.env.BROC_LIVE_URL ||
  'https://broc-mcp-109256584979.europe-west1.run.app'
).replace(/\/+$/, '');

const SAMPLE_CSV = `Type,Product,Started Date,Completed Date,Description,Amount,Fee,Currency,State,Balance
TRANSFER,Current,2026-10-01 09:00:00,2026-10-01 09:05:00,Payroll Tech Ireland Ltd,3850.00,0.00,EUR,COMPLETED,8420.00
TRANSFER,Current,2026-10-02 08:00:00,2026-10-02 08:01:00,Dublin Letting Rent,-1150.00,0.00,EUR,COMPLETED,7270.00
CARD_PAYMENT,Current,2026-10-06 19:30:00,2026-10-06 20:00:00,Deliveroo,-38.40,0.00,EUR,COMPLETED,7231.60
CARD_PAYMENT,Current,2026-10-12 07:00:00,2026-10-12 07:10:00,Electric Ireland,-148.00,0.00,EUR,COMPLETED,7083.60
CARD_PAYMENT,Current,2026-10-14 07:00:00,2026-10-14 07:10:00,Virgin Media,-65.00,0.00,EUR,COMPLETED,7018.60
CARD_PAYMENT,Current,2026-10-15 06:00:00,2026-10-15 06:05:00,Netflix,-20.99,0.00,EUR,COMPLETED,6997.61
CARD_PAYMENT,Current,2026-10-16 06:00:00,2026-10-16 06:05:00,Disney+,-11.99,0.00,EUR,COMPLETED,6985.62
`;

const VERIFIER_HEADERS = { 'User-Agent': 'broc-live-verifier/1.3.6' };

async function main() {
  console.log(`\nVerifying live Broc MCP deployment at: ${baseUrl}\n`);

  // 1. Health check
  console.log('1. Checking /health...');
  const healthRes = await fetch(`${baseUrl}/health`, { headers: VERIFIER_HEADERS });
  assert.equal(healthRes.status, 200, `/health returned ${healthRes.status}`);
  const health = await healthRes.json();
  assert.equal(health.status, 'ok');
  console.log(`   ✓ /health OK (version ${health.version})`);

  // 2. Latest revision assets check (/clara-engine.mjs, /clara-audit.py, /skill.md, /launch, avatars, /openapi.json)
  console.log('2. Checking latest v1.1.0 zero-install & avatar endpoints...');
  for (const route of [
    '/clara-engine.mjs',
    '/clara-audit.py',
    '/skill.md',
    '/launch',
    '/assets/avatars/clara.png',
    '/assets/avatars/clive.png',
    '/.well-known/mcp/server-card.json',
    '/.well-known/ai-catalog.json',
    '/robots.txt',
    '/sitemap.xml',
    '/openapi.json',
    '/widgets/spending-dashboard',
    '/widgets/sankey-cashflow',
    '/widgets/price-compare',
    '/widgets/datalab-explorer'
  ]) {
    const res = await fetch(`${baseUrl}${route}`, { headers: VERIFIER_HEADERS });
    if (res.status !== 200) {
      throw new Error(
        `Endpoint ${route} returned HTTP ${res.status}. If /clara-engine.mjs is 404, Cloud Run is still serving the older revision — redeploy latest main first!`
      );
    }
  }
  console.log('   ✓ All 10 public routes (/clara-engine.mjs, /launch, /skill.md, avatars, widgets, /openapi.json) returned 200 OK');

  // 3. REST CSV analysis + opaque token isolation + cleanup
  console.log('3. Checking live REST /api/v1/csv/* opaque session isolation...');
  const uploadRes = await fetch(`${baseUrl}/api/v1/csv/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...VERIFIER_HEADERS },
    body: JSON.stringify({ fileName: 'live_smoke.csv', csvText: SAMPLE_CSV, sessionId: 'default' })
  });
  assert.equal(uploadRes.status, 200);
  const uploadJson = await uploadRes.json();
  assert.equal(uploadJson.ok, true);
  assert.match(uploadJson.sessionId, /^broc_sess_[a-f0-9]{32}$/);
  assert.ok(uploadJson.markdown.includes('Beyond This Single CSV Snapshot'));

  const defaultLeakCheck = await fetch(`${baseUrl}/api/v1/csv/transactions?sessionId=default`, { headers: VERIFIER_HEADERS }).then(r => r.json());
  assert.equal(defaultLeakCheck.hasImportedSession, false, 'Session isolation check failed on "default"');

  const delCheck = await fetch(
    `${baseUrl}/api/v1/csv/session?sessionId=${encodeURIComponent(uploadJson.sessionId)}`,
    { method: 'DELETE', headers: VERIFIER_HEADERS }
  ).then(r => r.json());
  assert.equal(delCheck.cleared, true);
  console.log('   ✓ Live REST CSV audit, Section 4 messaging & session wipe passed');

  // 3b. Verify HTTP-only Accept: application/json & Accept: */* on POST /mcp do not 406
  const jsonOnlyInit = await fetch(`${baseUrl}/mcp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json', ...VERIFIER_HEADERS },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 99,
      method: 'initialize',
      params: { protocolVersion: '2025-03-26', capabilities: {}, clientInfo: { name: 'live-verifier-json', version: '1.0' } }
    })
  });
  assert.equal(jsonOnlyInit.status, 200, `POST /mcp with Accept: application/json returned ${jsonOnlyInit.status} instead of 200`);

  // 4. Live Streamable HTTP MCP client check
  console.log('4. Checking live Streamable HTTP /mcp (Claude & ChatGPT remote connector)...');
  const client1 = new Client({ name: 'live-verifier-1', version: '1.1.0' });
  const client2 = new Client({ name: 'live-verifier-2', version: '1.1.0' });
  await client1.connect(new StreamableHTTPClientTransport(new URL(`${baseUrl}/mcp`)));
  await client2.connect(new StreamableHTTPClientTransport(new URL(`${baseUrl}/mcp`)));

  try {
    const tools = await client1.listTools();
    assert.equal(tools.tools.length, 15, `Expected 15 MCP tools, got ${tools.tools.length}`);

    const corkCheck = await client1.callTool({
      name: 'analyze_dublin_housing',
      arguments: { city: 'cork', mode: 'mortgage', grossAnnualSalary: 65000, postcodeOrArea: 'Douglas' }
    });
    assert.ok(!corkCheck.isError);
    assert.equal(corkCheck.structuredContent.city, 'cork');
    assert.equal(corkCheck.structuredContent.summary.totalZones, 25);

    const galwayCheck = await client1.callTool({
      name: 'analyze_dublin_housing',
      arguments: { city: 'galway', mode: 'rent', grossAnnualSalary: 58000, postcodeOrArea: 'Salthill' }
    });
    assert.ok(!galwayCheck.isError);
    assert.equal(galwayCheck.structuredContent.city, 'galway');
    assert.equal(galwayCheck.structuredContent.summary.totalZones, 24);

    const ingest = await client1.callTool({
      name: 'analyze_bank_csv',
      arguments: { csvText: SAMPLE_CSV, fileName: 'mcp_smoke.csv', sessionId: 'default' }
    });
    assert.ok(!ingest.isError);

    const isolatedCheck = await client2.callTool({
      name: 'query_imported_transactions',
      arguments: { sessionId: 'default' }
    });
    assert.equal(isolatedCheck.structuredContent.hasImportedSession, false);

    const compare = await client1.callTool({
      name: 'compare_prices',
      arguments: { category: 'broadband', query: '1Gb fibre broadband', currentProvider: 'Virgin Media', currentMonthlySpend: 65 }
    });
    assert.ok(!compare.isError);
    assert.ok(compare.structuredContent.comparison.estimatedAnnualSavingsEur >= 300);

    const healthRefusal = await client1.callTool({
      name: 'compare_prices',
      arguments: { category: 'insurance', query: 'Compare VHI and Laya health insurance plans in Ireland' }
    });
    assert.equal(healthRefusal.isError, true, 'Live MCP server must reject health insurance comparisons');

    await client1.callTool({ name: 'clear_statement_session', arguments: { sessionId: 'default' } });
    console.log('   ✓ Live /mcp tools, widgets metadata & multi-client isolation passed');
  } finally {
    await client1.close();
    await client2.close();
  }

  console.log(`\nLIVE DEPLOYMENT VERIFIED SUCCESSFULLY AT ${baseUrl}!\n`);
}

main().catch(err => {
  console.error('\nLive verification failed:', err.message || err);
  process.exit(1);
});

