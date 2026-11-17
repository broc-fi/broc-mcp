import assert from 'node:assert/strict';
import http from 'node:http';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { createBrocMcpServer } from '../src/mcp-server.js';
import { createBrocHttpApp } from '../src/http.js';
import { parseCSVStatementText, buildRealAnalysisReport } from '../src/engines/csv-analyzer.js';

const REVOLUT_SAMPLE_CSV = `Type,Product,Started Date,Completed Date,Description,Amount,Fee,Currency,State,Balance
TRANSFER,Current,2026-10-01 09:00:00,2026-10-01 09:05:00,Payroll Tech Ireland Ltd,3850.00,0.00,EUR,COMPLETED,8420.00
TRANSFER,Current,2026-10-02 08:00:00,2026-10-02 08:01:00,Dublin Letting Rent,-1150.00,0.00,EUR,COMPLETED,7270.00
CARD_PAYMENT,Current,2026-10-04 13:15:00,2026-10-04 14:00:00,Dunnes Stores,-94.50,0.00,EUR,COMPLETED,7175.50
CARD_PAYMENT,Current,2026-10-06 19:30:00,2026-10-06 20:00:00,Deliveroo,-38.40,0.00,EUR,COMPLETED,7137.10
CARD_PAYMENT,Current,2026-10-09 20:15:00,2026-10-09 20:45:00,Just Eat,-32.60,0.00,EUR,COMPLETED,7104.50
CARD_PAYMENT,Current,2026-10-12 07:00:00,2026-10-12 07:10:00,Electric Ireland,-148.00,0.00,EUR,COMPLETED,6956.50
CARD_PAYMENT,Current,2026-10-14 07:00:00,2026-10-14 07:10:00,Virgin Media,-65.00,0.00,EUR,COMPLETED,6891.50
CARD_PAYMENT,Current,2026-10-15 06:00:00,2026-10-15 06:05:00,Netflix,-20.99,0.00,EUR,COMPLETED,6870.51
CARD_PAYMENT,Current,2026-10-16 06:00:00,2026-10-16 06:05:00,Disney+,-11.99,0.00,EUR,COMPLETED,6858.52
CARD_PAYMENT,Current,2026-10-17 06:00:00,2026-10-17 06:05:00,Spotify,-11.99,0.00,EUR,COMPLETED,6846.53
CARD_PAYMENT,Current,2026-10-18 06:00:00,2026-10-18 06:05:00,Apple.com/bill,-10.99,0.00,EUR,COMPLETED,6835.54
TRANSFER,Current,2026-10-20 10:00:00,2026-10-20 10:01:00,To Instant Access Savings,-500.00,0.00,EUR,COMPLETED,6335.54
CARD_PAYMENT,Current,2026-10-25 16:00:00,2026-10-25 16:10:00,Tesco,-112.00,0.00,EUR,COMPLETED,6223.54
CARD_PAYMENT,Current,2026-10-28 11:00:00,2026-10-28 11:05:00,TFI Leap Card,-40.00,0.00,EUR,COMPLETED,6183.54
`;

const AIB_SAVINGS_TIER_CSV = `Posted Account,Posted Transactions Date,Description1,Debit Amount,Credit Amount,Balance,Transaction Type
93****81,01/10/2026,"CREDIT @ 3.00% UP TO E12,000, 0.25% ABOVE",,28.40,22500.00,Interest Paid
93****81,15/09/2026,"SAVINGS TOP UP",,1000.00,22471.60,Credit
`;

async function runVerification() {
  process.env.BROC_OFFLINE_ONLY = '1';
  console.log('1. Verifying Multi-Bank CSV Parser (Revolut + AIB Savings Tier Cliff)...');
  const parsedRev = parseCSVStatementText(REVOLUT_SAMPLE_CSV, 'account-statement_oct.csv');
  assert.equal(parsedRev.ok, true);
  assert.equal(parsedRev.bankLabel, 'Revolut');
  const revReport = buildRealAnalysisReport(parsedRev);
  assert.equal(revReport.overlapCount, 2, 'Expected 2 overlapping streaming/audio subs');
  assert.ok(revReport.monthlyIncome >= 3800, 'Salary detected cleanly');
  assert.ok(revReport.closingBalance === 6183.54, 'Latest chronological closing balance extracted');
  // Internal €500 transfer to Instant Access Savings must NOT pollute expenses
  assert.ok(revReport.totalSpend < 1800, 'Internal savings transfer excluded from expenses');

  const parsedSav = parseCSVStatementText(AIB_SAVINGS_TIER_CSV, 'aib_saver.csv');
  assert.equal(parsedSav.ok, true);
  assert.equal(parsedSav.isSavingsAccountOnly, true);
  const savReport = buildRealAnalysisReport(parsedSav);
  assert.equal(savReport.isSavingsStatement, true);
  assert.equal(savReport.opportunities[0].title, 'Optimise Tiered Savings Cliff');
  console.log('   ✓ Revolut & AIB Savings CSV engines passed');

  console.log('2. Verifying MCP Server Tools, Resources & Prompts via InMemoryTransport...');
  const mcpServer = createBrocMcpServer();
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  const client = new Client({ name: 'broc-verifier', version: '1.0.0' });
  await Promise.all([mcpServer.connect(serverTransport), client.connect(clientTransport)]);

  const toolsList = await client.listTools();
  const toolNames = toolsList.tools.map(t => t.name).sort();
  console.log('   Registered MCP Tools:', toolNames.join(', '));
  assert.deepEqual(toolNames, [
    'analyze_bank_csv',
    'clear_statement_session',
    'compare_prices',
    'get_blog_post',
    'get_broc_docs',
    'get_cash_flow_sankey',
    'get_sample_spending_analysis',
    'list_blog_posts',
    'list_price_compare_categories',
    'query_imported_transactions'
  ]);

  const resourcesList = await client.listResources();
  const uris = resourcesList.resources.map(r => r.uri);
  assert.ok(uris.includes('ui://broc/spending-dashboard.html'), 'MCP Apps UI resource registered');
  assert.ok(uris.includes('ui://broc-skybridge/spending-dashboard.html'), 'OpenAI Skybridge UI resource registered');
  assert.ok(uris.includes('broc://docs/pricing'), 'Pricing doc resource registered');

  const uiRes = await client.readResource({ uri: 'ui://broc/spending-dashboard.html' });
  assert.equal(uiRes.contents[0].mimeType, 'text/html;profile=mcp-app');
  assert.ok((uiRes.contents[0] as { text: string }).text.includes('__BROC_RENDER__'));

  const analyzeRes = await client.callTool({
    name: 'analyze_bank_csv',
    arguments: { csvText: REVOLUT_SAMPLE_CSV, fileName: 'revolut_oct.csv', sessionId: 'test-sess' }
  });
  assert.ok(!analyzeRes.isError);
  assert.ok((analyzeRes.structuredContent as { report: { totalAnnualSavings: number } }).report.totalAnnualSavings > 0);

  const sankeyRes = await client.callTool({
    name: 'get_cash_flow_sankey',
    arguments: { sessionId: 'test-sess' }
  });
  assert.ok(!sankeyRes.isError);
  assert.ok((sankeyRes.structuredContent as { sankey: { links: unknown[] } }).sankey.links.length >= 4);

  const txQueryRes = await client.callTool({
    name: 'query_imported_transactions',
    arguments: { sessionId: 'test-sess', category: 'dining' }
  });
  assert.equal((txQueryRes.structuredContent as { totalMatched: number }).totalMatched, 2);

  const compareRes = await client.callTool({
    name: 'compare_prices',
    arguments: { query: '1Gb fibre broadband', currentProvider: 'Virgin Media', currentMonthlySpend: 65 }
  });
  assert.ok(!compareRes.isError);
  assert.ok((compareRes.structuredContent as { comparison: { estimatedAnnualSavingsEur: number } }).comparison.estimatedAnnualSavingsEur >= 300);

  const blogRes = await client.callTool({ name: 'list_blog_posts', arguments: {} });
  assert.ok((blogRes.structuredContent as { posts: unknown[] }).posts.length >= 4);

  const docsRes = await client.callTool({ name: 'get_broc_docs', arguments: { topic: 'pricing' } });
  assert.ok(((docsRes.content as Array<{ text: string }>)[0].text).includes('1.15'));

  await client.close();
  console.log('   ✓ MCP Tools, Dual UI Widget Resources, Docs & Blog passed');

  console.log('3. Verifying HTTP Server (/mcp Streamable HTTP + /openapi.json + /api/v1/*)...');
  const app = createBrocHttpApp();
  const httpServer = http.createServer(app);
  await new Promise<void>(resolve => httpServer.listen(0, '127.0.0.1', () => resolve()));
  const addr = httpServer.address() as { port: number };
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  try {
    // Health & OpenAPI check
    const healthResp = await fetch(`${baseUrl}/health`).then(r => r.json());
    assert.equal(healthResp.status, 'ok');

    const openApiResp = await fetch(`${baseUrl}/openapi.json`).then(r => r.json());
    assert.equal(openApiResp.openapi, '3.1.0');
    assert.ok(openApiResp.paths['/api/v1/price-compare']);

    // REST Price Compare check
    const restCompare = await fetch(`${baseUrl}/api/v1/price-compare`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ category: 'savings', query: 'high yield savings', depositBalanceEur: 20000, currentAerPct: 0.1 })
    }).then(r => r.json());
    assert.ok(restCompare.estimatedAnnualSavingsEur > 500);

    // Remote Streamable HTTP MCP client check
    const httpMcpClient = new Client({ name: 'chatgpt-claude-remote-client', version: '1.0.0' });
    const streamTransport = new StreamableHTTPClientTransport(new URL(`${baseUrl}/mcp`));
    await httpMcpClient.connect(streamTransport);
    const remoteTools = await httpMcpClient.listTools();
    assert.equal(remoteTools.tools.length, 10);
    const sampleToolOut = await httpMcpClient.callTool({ name: 'get_sample_spending_analysis', arguments: {} });
    assert.ok(!sampleToolOut.isError);
    await httpMcpClient.close();
    console.log('   ✓ Streamable HTTP /mcp & OpenAPI 3.1 REST endpoints passed');
  } finally {
    await new Promise<void>(resolve => httpServer.close(() => resolve()));
  }

  console.log('4. Verifying compiled dist/stdio.js binary (Claude & Codex Plugin entrypoint)...');
  const stdioClient = new Client({ name: 'plugin-stdio-verifier', version: '1.0.0' });
  const stdioTransport = new StdioClientTransport({
    command: 'node',
    args: ['./dist/stdio.js'],
    stderr: 'pipe'
  });
  await stdioClient.connect(stdioTransport);
  const stdioTools = await stdioClient.listTools();
  assert.equal(stdioTools.tools.length, 10);
  await stdioClient.close();
  console.log('   ✓ Compiled dist/stdio.js binary passed');

  console.log('\nALL BROC MCP & PLUGIN VERIFICATION CHECKS PASSED!');
}

runVerification().catch(err => {
  console.error('Verification failed:', err);
  process.exit(1);
});
