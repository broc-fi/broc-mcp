import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { createBrocMcpServer } from '../src/mcp-server.js';
import { createBrocHttpApp } from '../src/http.js';
import { parseCSVStatementText, buildRealAnalysisReport } from '../src/engines/csv-analyzer.js';
import {
  decodeCsvBuffer,
  isPrivateOrReservedIp,
  resolveChatCsvInputs
} from '../src/engines/csv-fetcher.js';
import { isValidOpaqueSessionToken } from '../src/engines/session-store.js';
import { _resetCdpAnalyticsCacheForTests } from '../src/engines/analytics.js';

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
  console.log('1. Verifying Multi-Bank CSV Parser & Encoding / SSRF Guards...');
  const parsedRev = parseCSVStatementText(REVOLUT_SAMPLE_CSV, 'account-statement_oct.csv');
  assert.equal(parsedRev.ok, true);
  assert.equal(parsedRev.bankLabel, 'Revolut');
  const revReport = buildRealAnalysisReport(parsedRev);
  assert.equal(revReport.overlapCount, 2, 'Expected 2 overlapping streaming/audio subs');
  assert.ok(revReport.monthlyIncome >= 3800, 'Salary detected cleanly');
  assert.ok(revReport.closingBalance === 6183.54, 'Latest chronological closing balance extracted');
  assert.ok(revReport.totalSpend < 1800, 'Internal savings transfer excluded from expenses');

  const parsedSav = parseCSVStatementText(AIB_SAVINGS_TIER_CSV, 'aib_saver.csv');
  assert.equal(parsedSav.ok, true);
  assert.equal(parsedSav.isSavingsAccountOnly, true);
  const savReport = buildRealAnalysisReport(parsedSav);
  assert.equal(savReport.isSavingsStatement, true);
  assert.equal(savReport.opportunities[0].title, 'Optimise Tiered Savings Cliff');

  // Regression: Revolut Type=TOPUP SEPA salary ("Payment from Optum" x3 = €18,199) + AIB "*TPP OPTUM" + Category="Transfers"
  const REVOLUT_OPTUM_SALARY_CSV = [
    'Type,Product,Started Date,Completed Date,Description,Amount,Fee,Currency,State,Balance',
    'TOPUP,Current,2026-08-28 08:00:00,2026-08-28 08:05:00,Payment from Optum,6066.33,0.00,EUR,COMPLETED,9100.00',
    'TOPUP,Current,2026-09-02 09:00:00,2026-09-02 09:01:00,Payment from AIB,2000.00,0.00,EUR,COMPLETED,11100.00',
    'TOPUP,Current,2026-09-05 10:00:00,2026-09-05 10:01:00,Top-Up by *4821,500.00,0.00,EUR,COMPLETED,11600.00',
    'TOPUP,Current,2026-09-28 08:00:00,2026-09-28 08:05:00,Payment from Optum,6066.33,0.00,EUR,COMPLETED,14200.00',
    'TOPUP,Current,2026-10-28 08:00:00,2026-10-28 08:05:00,Payment from Optum,6066.34,0.00,EUR,COMPLETED,16800.00',
    'TRANSFER,Current,2026-10-12 18:00:00,2026-10-12 18:01:00,From Sarah Dinner Split,417.00,0.00,EUR,COMPLETED,17217.00',
    'CARD_PAYMENT,Current,2026-08-01 12:00:00,2026-08-01 12:05:00,Dublin Letting Rent,-1800.00,0.00,EUR,COMPLETED,7300.00',
    'CARD_PAYMENT,Current,2026-09-01 12:00:00,2026-09-01 12:05:00,Dublin Letting Rent,-1800.00,0.00,EUR,COMPLETED,9300.00',
    'CARD_PAYMENT,Current,2026-10-31 12:00:00,2026-10-31 12:05:00,Dunnes Stores,-450.00,0.00,EUR,COMPLETED,16767.00'
  ].join('\n');
  const parsedOptumRev = parseCSVStatementText(REVOLUT_OPTUM_SALARY_CSV, 'revolut_optum.csv');
  assert.equal(parsedOptumRev.ok, true);
  const optumRevReport = buildRealAnalysisReport(parsedOptumRev);
  assert.equal(Math.round(optumRevReport.totalIncome), 18616, 'Must include €18,199 Optum TOPUP salary + €417 peer credit while stripping Payment from AIB & card Top-Up');
  assert.equal(optumRevReport.incomeSources?.[0]?.name, 'Optum');
  assert.equal(Math.round(optumRevReport.incomeSources?.[0]?.total || 0), 18199);
  assert.equal(optumRevReport.incomeSources?.[0]?.count, 3);

  const AIB_TPP_OPTUM_CSV = [
    'Posted Account,Posted Transactions Date,Description1,Debit Amount,Credit Amount,Balance,Transaction Type',
    '93112281,28/08/2026,*TPP OPTUM,,6066.33,8200.00,Credit',
    '93112281,28/09/2026,*TPP OPTUM,,6066.33,12400.00,Credit',
    '93112281,28/10/2026,*TPP OPTUM,,6066.34,16500.00,Credit',
    '93112281,30/10/2026,VDP-DUNNES STORES,220.00,,16280.00,Debit'
  ].join('\n');
  const parsedAibOptum = parseCSVStatementText(AIB_TPP_OPTUM_CSV, 'aib_current.csv');
  assert.equal(parsedAibOptum.ok, true);
  const aibOptumReport = buildRealAnalysisReport(parsedAibOptum);
  assert.equal(Math.round(aibOptumReport.totalIncome), 18199, 'AIB *TPP OPTUM SEPA payroll must never be stripped as own-account transfer');
  assert.equal(aibOptumReport.incomeSources?.[0]?.name, 'Optum');

  const REV_CONSOLIDATED_TRANSFERS_SALARY = [
    'Date,Description,Category,Amount,Currency',
    '2026-08-28,Transfer from Optum,Transfers,6066.33,EUR',
    '2026-09-28,Transfer from Optum,Transfers,6066.33,EUR',
    '2026-10-28,Transfer from Optum,Transfers,6066.34,EUR',
    '2026-10-29,Tesco,Groceries,-180.00,EUR'
  ].join('\n');
  const parsedConsOptum = parseCSVStatementText(REV_CONSOLIDATED_TRANSFERS_SALARY, 'consolidated.csv');
  assert.equal(parsedConsOptum.ok, true);
  assert.equal(Math.round(buildRealAnalysisReport(parsedConsOptum).totalIncome), 18199, 'Unilateral Category=Transfers incoming salary must be preserved');

  // Regression: 3.75-month window with 3 Optum paydays, Broc-AI Limited one-off, VHI vs Sky, Loan repayments, Tutao, Lottery & To Ruairi transfers
  const REAL_WORLD_GROUPED_CSV = [
    'Date,Description,Amount,Count,Type',
    '2026-01-28,Payment from Optum,5611.00,1,TOPUP',
    '2026-02-27,Payment from Optum,5799.00,1,TOPUP',
    '2026-03-28,Payment from Optum,6788.00,1,TOPUP',
    '2026-01-15,To Ruairi,-2120.00,1,TRANSFER',
    '2026-02-15,To Ruairi,-2120.00,1,TRANSFER',
    '2026-03-15,To Ruairi,-2120.00,1,TRANSFER',
    '2026-02-10,Broc-AI Limited,-1700.00,1,TRANSFER',
    '2026-02-01,VHI,-1120.00,3,CARD_PAYMENT',
    '2026-02-05,Sky,-862.50,4,CARD_PAYMENT',
    '2026-02-12,Personal Loan Repayment,-1200.00,3,TRANSFER',
    '2026-02-18,Deliveroo,-890.00,17,CARD_PAYMENT',
    '2026-02-20,Cat You Cafe,-756.00,57,CARD_PAYMENT',
    '2026-03-01,Tutao,-88.56,1,CARD_PAYMENT',
    '2026-03-05,National Lottery,-120.00,6,CARD_PAYMENT'
  ].join('\n');
  const { ingestCSVStatements } = await import('../src/engines/session-store.js');
  const rwNoHolder = ingestCSVStatements({
    csvFiles: [{ fileName: 'revolut_jan_apr.csv', csvText: REAL_WORLD_GROUPED_CSV }],
    statementStartDate: '2025-12-23',
    statementEndDate: '2026-04-15',
    closingBalanceEur: 656
  });
  assert.equal(rwNoHolder.ok, true);
  const rwReport = rwNoHolder.report!;
  assert.ok(rwReport.monthsCovered > 3.6 && rwReport.monthsCovered < 3.9, `Expected ~3.75 monthsCovered, got ${rwReport.monthsCovered}`);
  assert.equal(rwReport.paydayNormalized, true, '3 Optum paydays in 3.75-month window must use payday-cycle normalization');
  assert.equal(Math.round(rwReport.monthlyIncome), 6066, 'Optum salary must normalize across 3 pay cycles (~€6,066/mo)');
  assert.ok(rwReport.extraordinaryItems?.some(x => /Broc-AI/i.test(x.name) && x.total === 1700), 'One-off €1,700 Broc-AI Limited corporate payment must be separated into extraordinaryItems');
  assert.ok(rwReport.categoriesByKey.insurance, 'VHI must be categorized under Insurance & Protection');
  assert.ok(!rwReport.categoriesByKey.utilities?.merchants.some(m => /VHI/i.test(m.name)), 'VHI must NOT be inside Utilities & Broadband');
  assert.ok(rwReport.categoriesByKey.utilities?.merchants.some(m => /Sky/i.test(m.name)), 'Sky must remain in Utilities & Broadband');
  assert.equal(rwReport.categoriesByKey.card_bill?.bucket, 'need', 'Loan & card repayments must be Needs, never Wants');
  assert.equal(rwReport.categoriesByKey.household_transfer?.bucket, 'need', 'Unverified bank transfers ("To Ruairi") must be Needs, never Wants');
  assert.ok(rwReport.categoriesByKey.subscriptions?.merchants.some(m => /Tutao/i.test(m.name)), 'Tutao (Tuta Mail) must be in Subscriptions');
  assert.ok(!rwReport.categoriesByKey.other, 'Zero merchants from this fixture should fall into catch-all Everyday & Other');
  assert.ok(rwReport.wantsPct <= 25 && rwReport.needsPct > rwReport.wantsPct, `Expected Needs (${rwReport.needsPct}%) > Wants (${rwReport.wantsPct}%)`);

  const rwWithHolder = ingestCSVStatements({
    sessionId: 'with-holder',
    csvFiles: [{ fileName: 'revolut_jan_apr.csv', csvText: REAL_WORLD_GROUPED_CSV }],
    statementStartDate: '2025-12-23',
    statementEndDate: '2026-04-15',
    accountHolderName: 'Ruairi',
    closingBalanceEur: 656
  });
  assert.equal(rwWithHolder.ok, true);
  assert.ok(!rwWithHolder.report!.categoriesByKey.household_transfer, 'When accountHolderName="Ruairi", "To Ruairi" must be stripped as own-account transfer');

  // Verify Windows-1252 € (0x80) and UTF-16LE BOM decoding
  const cp1252Buf = Buffer.from([0x41, 0x6d, 0x74, 0x3a, 0x20, 0x80, 0x35, 0x30]); // "Amt: €50" in Windows-1252
  assert.equal(decodeCsvBuffer(cp1252Buf), 'Amt: €50');
  const utf16LeBuf = Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from('Date,Amount\n', 'utf16le')]);
  assert.equal(decodeCsvBuffer(utf16LeBuf), 'Date,Amount\n');

  // Verify SSRF guards block Cloud Run metadata, loopback, RFC1918, IPv6 loopback, and HTTP URLs
  assert.equal(isPrivateOrReservedIp('169.254.169.254'), true);
  assert.equal(isPrivateOrReservedIp('127.0.0.1'), true);
  assert.equal(isPrivateOrReservedIp('10.0.0.5'), true);
  assert.equal(isPrivateOrReservedIp('192.168.1.1'), true);
  assert.equal(isPrivateOrReservedIp('172.20.0.1'), true);
  assert.equal(isPrivateOrReservedIp('::1'), true);
  assert.equal(isPrivateOrReservedIp('::ffff:127.0.0.1'), true);
  assert.equal(isPrivateOrReservedIp('8.8.8.8'), false);

  const ssrfHttpAttempt = await resolveChatCsvInputs({
    openaiFileIdRefs: [
      {
        name: 'evil.csv',
        id: 'file-1',
        download_link: 'http://169.254.169.254/computeMetadata/v1/'
      }
    ]
  });
  assert.equal(ssrfHttpAttempt.ok, false, 'Metadata HTTP URL in openaiFileIdRefs must be blocked');

  const ssrfHttpsPrivateAttempt = await resolveChatCsvInputs({
    csvUrl: 'https://127.0.0.1/secret.csv'
  });
  assert.equal(ssrfHttpsPrivateAttempt.ok, false, 'Loopback HTTPS URL must be blocked');
  console.log('   ✓ Multi-Bank CSV engines, encodings & SSRF protections passed');

  console.log('2. Verifying MCP Tools, Base64 CSV Input & Broc Purpose Messaging...');
  const mcpServer = createBrocMcpServer();
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  const client = new Client({ name: 'broc-verifier', version: '1.1.0' });
  await Promise.all([mcpServer.connect(serverTransport), client.connect(clientTransport)]);

  const toolsList = await client.listTools();
  const toolNames = toolsList.tools.map(t => t.name).sort();
  assert.deepEqual(toolNames, [
    'analyze_bank_csv',
    'analyze_dublin_housing',
    'calculate_everyday_wealth_leaks',
    'calculate_ireland_childcare_and_tax',
    'clear_statement_session',
    'compare_dublin_commuter_towns',
    'compare_prices',
    'get_blog_post',
    'get_broc_docs',
    'get_cash_flow_sankey',
    'get_sample_spending_analysis',
    'list_blog_posts',
    'list_price_compare_categories',
    'query_imported_transactions',
    'simulate_ireland_emigration'
  ]);
  for (const t of toolsList.tools) {
    assert.ok(
      !/NEVER include adversarial|CRITICAL .* RULE/i.test(t.description || ''),
      `Tool ${t.name} description must remain free of imperative meta-prompting flags`
    );
  }

  // Verify OpenAI Directory compliance on compare_prices definition, zero health-insurance functionality, & out-of-scope refusals
  const compareToolDef = toolsList.tools.find(t => t.name === 'compare_prices')!;
  assert.ok(compareToolDef, 'compare_prices tool must exist');
  assert.ok(!/Help Me Shop/i.test(compareToolDef.title || ''), 'compare_prices title must not use generic Help Me Shop commerce label');
  assert.ok(
    (compareToolDef.description || '').startsWith('Use this when') &&
      (compareToolDef.description || '').includes('Do not use for health or medical insurance') &&
      !(compareToolDef.description || '').includes('HIA'),
    'compare_prices description must follow OpenAI Use-this-when / Do-not-use-for pattern and explicitly exclude health/medical insurance & HIA'
  );
  assert.deepEqual(compareToolDef.inputSchema.required, ['category'], 'compare_prices must require strict 8-category enum');

  const outOfScopeRetail = await client.callTool({
    name: 'compare_prices',
    arguments: { category: 'broadband', query: 'cheapest iPhone 16 Pro price' }
  });
  assert.equal(outOfScopeRetail.isError, true, 'Out-of-scope retail shopping query must return isError=true boundary refusal');

  const outOfScopeHealth = await client.callTool({
    name: 'compare_prices',
    arguments: { category: 'insurance', query: 'Compare VHI and Laya health insurance plans in Ireland' }
  });
  assert.equal(outOfScopeHealth.isError, true, 'Health/medical insurance query must return isError=true refusal');

  const outOfScopeHealthProvider = await client.callTool({
    name: 'compare_prices',
    arguments: { category: 'insurance', currentProvider: 'VHI Healthcare' }
  });
  assert.equal(outOfScopeHealthProvider.isError, true, 'Health insurance currentProvider must return isError=true refusal');

  const validHomeMotorIns = await client.callTool({
    name: 'compare_prices',
    arguments: { category: 'insurance', query: 'home buildings insurance Ireland' }
  });
  assert.ok(!validHomeMotorIns.isError, 'Non-medical home/motor insurance must succeed');
  const insTextAndJson = JSON.stringify(validHomeMotorIns);
  assert.ok(
    !/\b(vhi|laya|hia|health\s*insurance|health\s*plan|medical)\b/i.test(insTextAndJson.replace(/non-medical/gi, '')),
    'Home & motor insurance benchmark output must contain zero health insurance providers or HIA tips'
  );

  const catListRes = await client.callTool({ name: 'list_price_compare_categories', arguments: {} });
  assert.ok(!/\b(health|medical|vhi|laya|hia)\b/i.test(JSON.stringify(catListRes).replace(/non-medical/gi, '')), 'Categories list must contain zero health references');

  // Verify all 5 Broc Data Lab MCP tools across Dublin, Cork & Galway + interactive widget metadata
  const dlHousingRes = await client.callTool({
    name: 'analyze_dublin_housing',
    arguments: { mode: 'both', grossAnnualSalary: 68000, postcodeOrArea: 'D8', buyerType: 'ftb', useHelpToBuy: true }
  });
  assert.ok(!dlHousingRes.isError);
  const dlHousingMd = (dlHousingRes.content as Array<{ text: string }>)[0].text;
  assert.ok(dlHousingMd.includes('Dublin 8') && dlHousingMd.includes('datalab.broc.fi'), 'Housing tool must output D8 metrics & Data Lab link');
  assert.ok((dlHousingRes.structuredContent as { widget?: { interactiveUrl?: string } }).widget?.interactiveUrl?.includes('datalab.broc.fi'));

  // Cork & Galway Housing (both explicit city and auto-inferred from area)
  const dlCorkHousing = await client.callTool({
    name: 'analyze_dublin_housing',
    arguments: { mode: 'mortgage', grossAnnualSalary: 65000, postcodeOrArea: 'Douglas', buyerType: 'ftb', useHelpToBuy: true }
  });
  assert.ok(!dlCorkHousing.isError);
  assert.equal((dlCorkHousing.structuredContent as { city: string }).city, 'cork', 'Douglas must auto-infer Cork (25 zones)');
  assert.equal((dlCorkHousing.structuredContent as { summary: { totalZones: number } }).summary.totalZones, 25);
  assert.ok((dlCorkHousing.structuredContent as { widget: { interactiveUrl: string } }).widget.interactiveUrl.endsWith('/ie/cork'));

  const dlGalwayHousing = await client.callTool({
    name: 'analyze_dublin_housing',
    arguments: { city: 'galway', mode: 'rent', grossAnnualSalary: 58000, postcodeOrArea: 'Salthill' }
  });
  assert.ok(!dlGalwayHousing.isError);
  assert.equal((dlGalwayHousing.structuredContent as { city: string }).city, 'galway');
  assert.equal((dlGalwayHousing.structuredContent as { summary: { totalZones: number } }).summary.totalZones, 24);
  assert.ok((dlGalwayHousing.structuredContent as { widget: { canonicalUrl: string } }).widget.canonicalUrl.includes('/datalab/ie/galway/rent-map'));

  const dlCommuteRes = await client.callTool({
    name: 'compare_dublin_commuter_towns',
    arguments: { officeDaysPerWeek: 2, commuteMode: 'public_taxsaver', focusTown: 'Maynooth' }
  });
  assert.ok(!dlCommuteRes.isError);
  assert.ok((dlCommuteRes.content as Array<{ text: string }>)[0].text.includes('Maynooth'));
  const maynoothFocus = (dlCommuteRes.structuredContent as { focus: { monthlyCommuteCash: number; transitFareLabel: string } }).focus;
  assert.equal(maynoothFocus.monthlyCommuteCash, 31, '2d/wk Maynooth should use €2.00 TFI 90-Min Leap PAYG (€31/mo vs €38/mo TaxSaver)');
  assert.ok(maynoothFocus.transitFareLabel.includes('TFI 90-Min'), 'Maynooth 2d/wk fare label should report TFI 90-Min');

  const dlCommuteYa = await client.callTool({
    name: 'compare_dublin_commuter_towns',
    arguments: { officeDaysPerWeek: 5, commuteMode: 'public_taxsaver', taxSaverMarginalRate: 0.285, youngAdultLeap: true, focusTown: 'Naas' }
  });
  assert.ok(!dlCommuteYa.isError);
  const naasYaFocus = (dlCommuteYa.structuredContent as { focus: { monthlyCommuteCash: number; transitFareLabel: string } }).focus;
  assert.equal(naasYaFocus.monthlyCommuteCash, 59, '5d/wk Naas Young Adult (28.5% band) should pick TFI 7-Day Zone 2 (€15.50/wk = €59/mo)');
  assert.ok(naasYaFocus.transitFareLabel.includes('TFI 7-Day') && naasYaFocus.transitFareLabel.includes('19–25'));

  const dlCommuteDrogheda = await client.callTool({
    name: 'compare_dublin_commuter_towns',
    arguments: { officeDaysPerWeek: 5, commuteMode: 'public_taxsaver', focusTown: 'Drogheda' }
  });
  assert.ok(!dlCommuteDrogheda.isError);
  const droghedaFocus = (dlCommuteDrogheda.structuredContent as { focus: { monthlyCommuteCash: number; transitFareLabel: string } }).focus;
  assert.equal(droghedaFocus.monthlyCommuteCash, 70, '5d/wk Drogheda should pick 52% TaxSaver on official €1,750 Zone 3 Annual (€70/mo)');
  assert.ok(droghedaFocus.transitFareLabel.includes('TaxSaver'), '5d/wk Drogheda should label TaxSaver Pass');

  const dlCorkCommute = await client.callTool({
    name: 'compare_dublin_commuter_towns',
    arguments: { officeDaysPerWeek: 3, commuteMode: 'public_taxsaver', focusTown: 'Midleton' }
  });
  assert.ok(!dlCorkCommute.isError);
  assert.equal((dlCorkCommute.structuredContent as { city: string }).city, 'cork', 'Midleton must auto-infer Cork commuter belt');
  assert.ok((dlCorkCommute.content as Array<{ text: string }>)[0].text.includes('Midleton') && (dlCorkCommute.content as Array<{ text: string }>)[0].text.includes('commutemap.datalab.broc.fi/ie/cork'));

  const dlGalwayCommute = await client.callTool({
    name: 'compare_dublin_commuter_towns',
    arguments: { city: 'galway', officeDaysPerWeek: 2, commuteMode: 'ev', focusTown: 'Oranmore' }
  });
  assert.ok(!dlGalwayCommute.isError);
  assert.equal((dlGalwayCommute.structuredContent as { city: string }).city, 'galway');
  assert.ok((dlGalwayCommute.content as Array<{ text: string }>)[0].text.includes('Oranmore'));

  const dlEmigrateRes = await client.callTool({
    name: 'simulate_ireland_emigration',
    arguments: { city: 'galway', career: 'nurse', housingStyle: 'roomshare' }
  });
  assert.ok(!dlEmigrateRes.isError);
  const dlEmigrateMd = (dlEmigrateRes.content as Array<{ text: string }>)[0].text;
  assert.ok(dlEmigrateMd.includes('Sydney') && dlEmigrateMd.includes('Galway Baseline'));

  const dlChildcareRes = await client.callTool({
    name: 'calculate_ireland_childcare_and_tax',
    arguments: { city: 'cork', partner1GrossEur: 70000, partner2GrossEur: 48000 }
  });
  assert.ok(!dlChildcareRes.isError);
  assert.ok((dlChildcareRes.content as Array<{ text: string }>)[0].text.includes('Cork City & Suburbs') && (dlChildcareRes.content as Array<{ text: string }>)[0].text.includes('NCS'));

  const dlLeaksRes = await client.callTool({
    name: 'calculate_everyday_wealth_leaks',
    arguments: { city: 'galway', focus: 'all', savingsBalanceEur: 25000, grossAnnualSalaryEur: 60000 }
  });
  assert.ok(!dlLeaksRes.isError);
  assert.ok((dlLeaksRes.content as Array<{ text: string }>)[0].text.includes('DIRT') && (dlLeaksRes.content as Array<{ text: string }>)[0].text.includes('coffee.datalab.broc.fi/ie/galway'));

  const b64Csv = Buffer.from(REVOLUT_SAMPLE_CSV, 'utf8').toString('base64');
  const analyzeRes = await client.callTool({
    name: 'analyze_bank_csv',
    arguments: { csvBase64: b64Csv, fileName: 'revolut_oct.csv' }
  });
  assert.ok(!analyzeRes.isError);
  const analyzeMd = (analyzeRes.content as Array<{ text: string }>)[0].text;
  assert.ok(analyzeMd.includes('### 4. Beyond This Single CSV Snapshot'), 'Audit Markdown must contain data-bound Section 4');
  assert.ok(analyzeMd.includes('Yapily') && analyzeMd.includes('AI Consumer Tenders') && analyzeMd.includes('€1.15/wk'));
  assert.ok(analyzeMd.includes('Where financial noise becomes peace'));

  const txQueryRes = await client.callTool({
    name: 'query_imported_transactions',
    arguments: { category: 'dining' }
  });
  assert.equal((txQueryRes.structuredContent as { totalMatched: number }).totalMatched, 2);

  await client.close();
  console.log('   ✓ MCP Tools, Base64 CSV ingestion & Broc purpose context passed');

  console.log('3. Verifying Multi-User Isolation, Opaque Tokens & Zero-Install HTTP Endpoints...');
  const app = createBrocHttpApp();
  const httpServer = http.createServer(app);
  await new Promise<void>(resolve => httpServer.listen(0, '127.0.0.1', () => resolve()));
  const addr = httpServer.address() as { port: number };
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  try {
    // 3a. Verify Health, Security Headers, /launch, /skill.md, /clara-audit.py & GET /api/v1/price-compare
    const healthResp = await fetch(`${baseUrl}/health`);
    assert.equal(healthResp.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(healthResp.headers.get('referrer-policy'), 'no-referrer');
    const healthJson = await healthResp.json();
    assert.equal(healthJson.status, 'ok');

    // Verify OpenAI domain-verification challenge endpoint (/.well-known/openai-apps-challenge)
    const defaultChallengeResp = await fetch(`${baseUrl}/.well-known/openai-apps-challenge`);
    assert.equal(defaultChallengeResp.status, 200);
    assert.equal(await defaultChallengeResp.text(), 'PRB2pHvZJ-At77OExwk2L5hZQC1AywRHFWPzxwpEcmk');
    process.env.OPENAI_APPS_CHALLENGE = '';
    const missingChallengeResp = await fetch(`${baseUrl}/.well-known/openai-apps-challenge`);
    assert.equal(missingChallengeResp.status, 404);
    process.env.OPENAI_APPS_CHALLENGE = '  oa_challenge_test_token_9912  \n';
    const okChallengeResp = await fetch(`${baseUrl}/.well-known/openai-apps-challenge`);
    assert.equal(okChallengeResp.status, 200);
    assert.ok(okChallengeResp.headers.get('content-type')?.includes('text/plain'));
    assert.equal(await okChallengeResp.text(), 'oa_challenge_test_token_9912');
    delete process.env.OPENAI_APPS_CHALLENGE;

    const skillResp = await fetch(`${baseUrl}/skill.md`);
    assert.equal(skillResp.status, 200);
    const skillText = await skillResp.text();
    assert.ok(skillText.includes('Clara') && skillText.includes('Clive') && skillText.includes('clara_audit.py'));
    assert.ok(!skillText.includes('<img '), 'skill.md must not include external HTML img tags that break ChatGPT flexbox');

    const claraPngResp = await fetch(`${baseUrl}/assets/avatars/clara.png`);
    assert.equal(claraPngResp.status, 200);
    assert.equal(claraPngResp.headers.get('content-type'), 'image/png');
    const clivePngResp = await fetch(`${baseUrl}/assets/avatars/clive.png`);
    assert.equal(clivePngResp.status, 200);
    assert.equal(clivePngResp.headers.get('content-type'), 'image/png');

    const widgetHtml = await fetch(`${baseUrl}/widgets/spending-dashboard`).then(r => r.text());
    assert.ok(widgetHtml.includes('data:image/jpeg;base64,'), 'Widget must embed official Clara thumbnail');
    assert.ok(widgetHtml.includes('AI Consumer Tenders') && widgetHtml.includes('Yapily'), 'Widget must embed un-truncatable Broc platform card');
    assert.ok(widgetHtml.includes("method: 'ui/open-link'") && widgetHtml.includes('openExternal'), 'Widget must route external CTA clicks via MCP Apps ui/open-link & OpenAI openExternal');

    const engineMjsResp = await fetch(`${baseUrl}/clara-engine.mjs`);
    assert.equal(engineMjsResp.status, 200);
    assert.ok((await engineMjsResp.text()).length > 20_000, 'Standalone clara-engine.mjs bundle must be served');

    const launchResp = await fetch(`${baseUrl}/launch`);
    assert.equal(launchResp.status, 200);
    const launchHtml = await launchResp.text();
    assert.ok(launchHtml.includes('chatgpt.com/?q=') && launchHtml.includes('claude.ai/new?q='));

    const openApiResp = await fetch(`${baseUrl}/openapi.json`).then(r => r.json());
    assert.equal(openApiResp.openapi, '3.1.0');
    assert.ok(
      openApiResp.paths['/api/v1/csv/analyze'].post.requestBody.content['application/json'].schema.properties
        .openaiFileIdRefs,
      'OpenAPI spec must expose openaiFileIdRefs for ChatGPT file attachments'
    );

    const getCompare = await fetch(`${baseUrl}/api/v1/price-compare?q=broadband&spend=65`).then(r => r.json());
    assert.ok(getCompare.estimatedAnnualSavingsEur >= 300);

    const restHealthBlocked = await fetch(`${baseUrl}/api/v1/price-compare?category=insurance&q=VHI+health+insurance`);
    assert.equal(restHealthBlocked.status, 400, 'REST /api/v1/price-compare must reject health insurance queries with HTTP 400');
    const restHealthJson = await restHealthBlocked.json();
    assert.equal(restHealthJson.outOfScope, true);

    // Verify Data Lab Explorer Widget & REST /api/v1/datalab/* endpoints
    const dlWidgetHtml = await fetch(`${baseUrl}/widgets/datalab-explorer`).then(r => r.text());
    assert.ok(dlWidgetHtml.includes("method: 'ui/open-link'") && dlWidgetHtml.includes('datalab.broc.fi'));
    const restHousing = await fetch(`${baseUrl}/api/v1/datalab/housing?mode=both&salary=65000&area=D6`).then(r => r.json());
    assert.ok(restHousing.markdown.includes('Dublin 6') && restHousing.widget.kpis.length >= 3);
    const restCorkHousing = await fetch(`${baseUrl}/api/v1/datalab/housing?city=cork&mode=rent&salary=55000&area=Blackrock`).then(r => r.json());
    assert.equal(restCorkHousing.city, 'cork');
    assert.ok(restCorkHousing.focusZone.eircodeKey === 'T12-BR', 'city=cork + area=Blackrock must resolve Cork T12-BR');
    const restGalwayCommuter = await fetch(`${baseUrl}/api/v1/datalab/commuter?city=galway&officeDays=3&town=Athenry`).then(r => r.json());
    assert.ok(restGalwayCommuter.city === 'galway' && restGalwayCommuter.markdown.includes('Athenry'));
    const restCommuter = await fetch(`${baseUrl}/api/v1/datalab/commuter?officeDays=3&town=Naas`).then(r => r.json());
    assert.ok(restCommuter.markdown.includes('Naas'));
    const restEmigrate = await fetch(`${baseUrl}/api/v1/datalab/emigrate?career=software`).then(r => r.json());
    assert.equal(restEmigrate.ranked.length, 8, 'Emigrate simulator must include Dublin, Cork, Galway + 5 global cities');
    const restChildcare = await fetch(`${baseUrl}/api/v1/datalab/childcare?partner1Gross=65000&partner2Gross=45000`).then(r => r.json());
    assert.ok(typeof restChildcare.effectiveHourlyWage === 'number' && restChildcare.markdown.includes('NCS'));
    const restLeaks = await fetch(`${baseUrl}/api/v1/datalab/everyday-leaks?focus=all&savingsBalance=20000`).then(r => r.json());
    assert.ok(restLeaks.markdown.includes('DIRT'));

    // 3b. Verify REST Opaque Token Security (User B CANNOT read User A's transactions via "default" or guessing)
    const userAUpload = await fetch(`${baseUrl}/api/v1/csv/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sessionId: 'default', // Attempt to use predictable ID "default"
        fileName: 'userA_revolut.csv',
        csvText: REVOLUT_SAMPLE_CSV
      })
    });
    assert.ok(userAUpload.headers.get('cache-control')?.includes('no-store'));
    const userAJson = await userAUpload.json();
    assert.equal(userAJson.ok, true);
    assert.ok(
      isValidOpaqueSessionToken(userAJson.sessionId),
      `Expected server-minted broc_sess_<32hex> token, got ${userAJson.sessionId}`
    );

    // User B tries querying with omitted sessionId, "default", and a forged token -> MUST get 0 transactions!
    const userBDefaultAttempt = await fetch(`${baseUrl}/api/v1/csv/transactions?sessionId=default`).then(r => r.json());
    assert.equal(userBDefaultAttempt.hasImportedSession, false, 'Predictable "default" sessionId must never leak data');
    assert.equal(userBDefaultAttempt.transactions.length, 0);

    const userBOmittedAttempt = await fetch(`${baseUrl}/api/v1/csv/transactions`).then(r => r.json());
    assert.equal(userBOmittedAttempt.hasImportedSession, false);

    // User A with their exact opaque token CAN query their transactions and then delete their session
    const userATx = await fetch(
      `${baseUrl}/api/v1/csv/transactions?sessionId=${encodeURIComponent(userAJson.sessionId)}&category=dining`
    ).then(r => r.json());
    assert.equal(userATx.hasImportedSession, true);
    assert.equal(userATx.totalMatched, 2);

    // Raw text/csv upload check
    const rawCsvUpload = await fetch(`${baseUrl}/api/v1/csv/analyze?fileName=raw.csv`, {
      method: 'POST',
      headers: { 'Content-Type': 'text/csv' },
      body: REVOLUT_SAMPLE_CSV
    }).then(r => r.json());
    assert.equal(rawCsvUpload.ok, true);
    assert.notEqual(rawCsvUpload.sessionId, userAJson.sessionId, 'Each upload must receive a distinct opaque token');

    // Delete User A session and confirm immediate wipe
    const delResp = await fetch(
      `${baseUrl}/api/v1/csv/session?sessionId=${encodeURIComponent(userAJson.sessionId)}`,
      { method: 'DELETE' }
    ).then(r => r.json());
    assert.equal(delResp.cleared, true);
    const afterDel = await fetch(
      `${baseUrl}/api/v1/csv/transactions?sessionId=${encodeURIComponent(userAJson.sessionId)}`
    ).then(r => r.json());
    assert.equal(afterDel.hasImportedSession, false);

    // 3c. Verify Remote MCP Multi-Connection Isolation (Client 1 vs Client 2 both using default sessionId)
    const mcpClient1 = new Client({ name: 'mcp-user-1', version: '1.0.0' });
    const mcpTransport1 = new StreamableHTTPClientTransport(new URL(`${baseUrl}/mcp`));
    await mcpClient1.connect(mcpTransport1);

    const mcpClient2 = new Client({ name: 'mcp-user-2', version: '1.0.0' });
    const mcpTransport2 = new StreamableHTTPClientTransport(new URL(`${baseUrl}/mcp`));
    await mcpClient2.connect(mcpTransport2);

    // Client 1 uploads CSV into its default session
    const c1Ingest = await mcpClient1.callTool({
      name: 'analyze_bank_csv',
      arguments: { csvText: REVOLUT_SAMPLE_CSV, fileName: 'c1.csv', sessionId: 'default' }
    });
    assert.ok(!c1Ingest.isError);

    // Client 2 queries "default" session -> MUST NOT see Client 1's transactions!
    const c2Query = await mcpClient2.callTool({
      name: 'query_imported_transactions',
      arguments: { sessionId: 'default' }
    });
    assert.equal(
      (c2Query.structuredContent as { hasImportedSession: boolean }).hasImportedSession,
      false,
      'MCP Client 2 must be strictly isolated from MCP Client 1'
    );

    // Client 2 requests Sankey on "default" -> MUST get public sample, not Client 1's private data
    const c2Sankey = await mcpClient2.callTool({
      name: 'get_cash_flow_sankey',
      arguments: { sessionId: 'default' }
    });
    assert.equal((c2Sankey.structuredContent as { isSample: boolean }).isSample, true);

    // Client 1 CAN still see its own transactions
    const c1Query = await mcpClient1.callTool({
      name: 'query_imported_transactions',
      arguments: { sessionId: 'default', merchant: 'Deliveroo' }
    });
    assert.equal((c1Query.structuredContent as { totalMatched: number }).totalMatched, 1);

    // 3d. Verify Cloud Run Container Recycle / Stale Mcp-Session-Id Recovery + 4-Column Grouped Count Fast-Path (650 txns in 6 lines!)
    const grouped650 = [
      'Date,Description,Amount,Count',
      '2026-10-01,Payroll Ireland Ltd,4200.00,1',
      '2026-10-02,Dublin Letting Rent,-1150.00,1',
      '2026-10-12,Electric Ireland,-155.00,1',
      '2026-10-14,Virgin Media,-65.00,1',
      '2026-10-18,Tesco,-1860.00,647'
    ];
    const t0 = Date.now();
    const staleSid = 'stale-cloudrun-session-99887766';
    const recycledPost = await fetch(`${baseUrl}/mcp`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json, text/event-stream',
        'Mcp-Session-Id': staleSid,
        'Mcp-Protocol-Version': '2025-03-26'
      },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 77,
        method: 'tools/call',
        params: {
          name: 'analyze_bank_csv',
          arguments: {
            csvText: grouped650.join('\n'),
            closingBalanceEur: 6450.25,
            fileName: 'grouped_650.csv'
          }
        }
      })
    });
    assert.equal(recycledPost.status, 200, 'POST /mcp with stale Cloud Run Mcp-Session-Id must transparently recover');
    assert.ok(recycledPost.headers.get('content-type')?.includes('application/json'), 'enableJsonResponse must return direct JSON');
    const recycledJson = await recycledPost.json();
    assert.equal(recycledJson.result.structuredContent.report.txCount, 650, 'Count column must expand to exact 650 expense txns');
    assert.equal(Math.round(recycledJson.result.structuredContent.report.totalSpend), 3230);
    assert.equal(recycledJson.result.structuredContent.report.closingBalance, 6450.25);
    assert.ok(Date.now() - t0 < 1500, '650-row grouped MCP call must execute in well under 1.5s');

    const staleGet = await fetch(`${baseUrl}/mcp`, {
      method: 'GET',
      headers: { Accept: 'text/event-stream', 'Mcp-Session-Id': 'unknown-sid-00001111' }
    });
    assert.equal(staleGet.status, 404, 'Unknown GET SSE session must return spec-compliant 404');

    // 3e. Verify GEO & MCP Discovery routes (/.well-known/mcp/server-card.json, /.well-known/ai-catalog.json, /robots.txt, /sitemap.xml, /launch JSON-LD & Meta Muse)
    const serverCardRes = await fetch(`${baseUrl}/.well-known/mcp/server-card.json`);
    assert.equal(serverCardRes.status, 200);
    const serverCard = await serverCardRes.json();
    assert.equal(serverCard.name, 'fi.broc/broc-mcp');
    assert.equal(serverCard.remotes[0].type, 'streamable-http');

    const aiCatalogRes = await fetch(`${baseUrl}/.well-known/ai-catalog.json`);
    assert.equal(aiCatalogRes.status, 200);
    const aiCatalog = await aiCatalogRes.json();
    assert.equal(aiCatalog.servers[0].name, 'fi.broc/broc-mcp');

    const robotsTxt = await fetch(`${baseUrl}/robots.txt`).then(r => r.text());
    assert.ok(robotsTxt.includes('meta-externalagent') && robotsTxt.includes('Sitemap:'));

    const sitemapXml = await fetch(`${baseUrl}/sitemap.xml`).then(r => r.text());
    assert.ok(sitemapXml.includes('/.well-known/mcp/server-card.json') && sitemapXml.includes('/launch'));

    const geoLaunchHtml = await fetch(`${baseUrl}/launch`).then(r => r.text());
    assert.ok(geoLaunchHtml.includes('muse.ai/?q=') && geoLaunchHtml.includes('copilot.microsoft.com/?q='), '/launch must include Meta Muse and Copilot buttons');
    assert.ok(geoLaunchHtml.includes('application/ld+json') && geoLaunchHtml.includes('mcp-server-card'), '/launch must include JSON-LD and mcp-server-card link');

    await mcpClient1.close();
    await mcpClient2.close();
    console.log('   ✓ Multi-user MCP & REST session isolation + Zero-Install endpoints passed');
  } finally {
    await new Promise<void>(resolve => httpServer.close(() => resolve()));
  }

  console.log('4. Verifying Portable Zero-Install Python Auditor (clara-audit.py), OpenAI Plugin ZIP & Stdio Binary...');
  execFileSync(process.execPath, ['./scripts/pack-plugin.mjs'], { encoding: 'utf8', timeout: 10000 });
  const zipBuf = fs.readFileSync(path.join(process.cwd(), 'dist', 'broc-openai-plugin.zip'));
  assert.ok(zipBuf.length > 50_000, 'Expected packaged OpenAI plugin ZIP with square PNG assets');
  // Parse ZIP Central Directory to assert 0 backslashes and expected portable structure
  const eocdOffset = zipBuf.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  assert.ok(eocdOffset > 0, 'Valid ZIP EOCD signature required');
  const cdCount = zipBuf.readUInt16LE(eocdOffset + 10);
  let cdCursor = zipBuf.readUInt32LE(eocdOffset + 16);
  const zipEntryNames: string[] = [];
  for (let i = 0; i < cdCount; i++) {
    assert.equal(zipBuf.readUInt32LE(cdCursor), 0x02014b50, 'Valid Central Directory header');
    const nameLen = zipBuf.readUInt16LE(cdCursor + 28);
    const extraLen = zipBuf.readUInt16LE(cdCursor + 30);
    const commentLen = zipBuf.readUInt16LE(cdCursor + 32);
    const entryName = zipBuf.subarray(cdCursor + 46, cdCursor + 46 + nameLen).toString('utf8');
    assert.ok(!entryName.includes('\\'), `ZIP entry must never contain Windows backslash: ${entryName}`);
    assert.ok(!entryName.startsWith('agents/'), `OpenAI ZIP must not contain Claude-only agents/ path: ${entryName}`);
    zipEntryNames.push(entryName);
    cdCursor += 46 + nameLen + extraLen + commentLen;
  }
  assert.deepEqual(zipEntryNames, [
    'plugin.json',
    'mcp.json',
    'assets/icon.png',
    'assets/icon-dark.png',
    'assets/logo.png',
    'assets/logo-dark.png',
    'skills/broc-datalab-ireland/SKILL.md',
    'skills/broc-knowledge-and-blog/SKILL.md',
    'skills/clara-csv-analyst/SKILL.md',
    'skills/clive-price-strategist/SKILL.md'
  ]);

  const stdioClient = new Client({ name: 'plugin-stdio-verifier', version: '1.1.0' });
  const stdioTransport = new StdioClientTransport({
    command: 'node',
    args: ['./dist/stdio.js'],
    stderr: 'pipe'
  });
  await stdioClient.connect(stdioTransport);
  const stdioTools = await stdioClient.listTools();
  assert.equal(stdioTools.tools.length, 15);
  await stdioClient.close();

  // Verify standalone Node bundle (dist/clara-engine.mjs) AND Python auditor (clara_audit.py)
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'broc-py-'));
  try {
    const csvPath = path.join(tmpDir, 'sample.csv');
    const savPath = path.join(tmpDir, 'aib_saver.csv');
    fs.writeFileSync(csvPath, REVOLUT_SAMPLE_CSV, 'utf8');
    fs.writeFileSync(savPath, AIB_SAVINGS_TIER_CSV, 'utf8');

    // 4a. Standalone 2,950-line production JS bundle CLI
    const nodeBundleOut = execFileSync(process.execPath, ['./dist/clara-engine.mjs', csvPath], {
      encoding: 'utf8',
      timeout: 15000
    });
    assert.ok(nodeBundleOut.includes('### 4. Beyond This Single CSV Snapshot'));
    assert.ok(nodeBundleOut.includes('AI Consumer Tenders') && nodeBundleOut.includes('Yapily'));

    // 4b. Watertight Python auditor (--json + verbatim 4-section Markdown + AIB Savings Tier Cliff)
    const pyPath = path.join(tmpDir, 'clara_audit.py');
    const { CLARA_PORTABLE_PYTHON_SCRIPT } = await import('../src/engines/universal-skill.js');
    fs.writeFileSync(pyPath, CLARA_PORTABLE_PYTHON_SCRIPT, 'utf8');
    const pyCmd = process.platform === 'win32' ? 'python' : 'python3';

    const pyJsonOut = execFileSync(pyCmd, [pyPath, '--json', csvPath], { encoding: 'utf8', timeout: 15000 });
    const pyJson = JSON.parse(pyJsonOut);
    assert.equal(pyJson.ok, true);
    assert.ok(pyJson.monthly_inflow_eur >= 3800);
    assert.equal(pyJson.closing_balance_eur, 6183.54);
    assert.ok(pyJson.opportunities.length >= 3, 'Expected broadband, energy, streaming, and idle cash levers');

    const pyMdOut = execFileSync(pyCmd, [pyPath, csvPath], { encoding: 'utf8', timeout: 15000 });
    assert.ok(pyMdOut.includes('### 4. Beyond This Single CSV Snapshot'));
    assert.ok(pyMdOut.includes('AI Consumer Tenders') && pyMdOut.includes('Yapily'));

    const pySavMd = execFileSync(pyCmd, [pyPath, savPath], { encoding: 'utf8', timeout: 15000 });
    assert.ok(pySavMd.includes('Savings Statement Audit') && pySavMd.includes('33% Irish DIRT'));

    // Verify Revolut TOPUP, EXCHANGE, Pocket sub-accounts, Trading 212, and bidirectional self/partner transfers
    const revEdgePath = path.join(tmpDir, 'revolut_edges.csv');
    fs.writeFileSync(
      revEdgePath,
      [
        'Type,Product,Started Date,Completed Date,Description,Amount,Fee,Currency,State,Balance',
        'TOPUP,Current,2026-10-01 08:00:00,2026-10-01 08:01:00,Payment from AIB,2000.00,0.00,EUR,COMPLETED,5000.00',
        'EXCHANGE,Current,2026-10-02 09:00:00,2026-10-02 09:01:00,EUR to GBP,-300.00,0.00,EUR,COMPLETED,4700.00',
        'TRANSFER,Pocket,2026-10-03 10:00:00,2026-10-03 10:01:00,Holiday Pocket,500.00,0.00,EUR,COMPLETED,500.00',
        'CARD_PAYMENT,Current,2026-10-04 12:00:00,2026-10-04 12:05:00,Trading 212,-600.00,0.00,EUR,COMPLETED,4100.00',
        'TRANSFER,Current,2026-10-05 13:00:00,2026-10-05 13:01:00,To John Murphy,-400.00,0.00,EUR,COMPLETED,3700.00',
        'TRANSFER,Current,2026-10-08 13:00:00,2026-10-08 13:01:00,To John Murphy,-250.00,0.00,EUR,COMPLETED,3450.00',
        'TRANSFER,Current,2026-10-12 13:00:00,2026-10-12 13:01:00,From John Murphy,650.00,0.00,EUR,COMPLETED,4100.00',
        'TOPUP,Current,2026-10-14 08:00:00,2026-10-14 08:05:00,Payment from Optum,6066.33,0.00,EUR,COMPLETED,10166.33',
        'TRANSFER,Current,2026-10-15 09:00:00,2026-10-15 09:05:00,Payroll Ireland Ltd,3500.00,0.00,EUR,COMPLETED,13666.33',
        'CARD_PAYMENT,Current,2026-10-20 14:00:00,2026-10-20 14:10:00,Dunnes Stores,-120.00,0.00,EUR,COMPLETED,13546.33'
      ].join('\n'),
      'utf8'
    );
    const revEdgeJson = JSON.parse(execFileSync(pyCmd, [pyPath, '--json', revEdgePath], { encoding: 'utf8', timeout: 15000 }));
    assert.equal(revEdgeJson.ok, true);
    assert.equal(revEdgeJson.expense_tx_count, 1, 'Own-bank TOPUP, EXCHANGE, Pocket, Trading 212 & bidirectional transfers must be stripped');
    assert.equal(revEdgeJson.total_spend_eur, 120, 'Only real Dunnes Stores €120 spend should count');
    assert.equal(Math.round(revEdgeJson.total_inflow_eur), 9566, 'External TOPUP salary (Optum €6,066.33) + Payroll (€3,500) must be preserved while Payment from AIB (€2,000) & From John Murphy (€650) are stripped');
    assert.equal(revEdgeJson.closing_balance_eur, 13546.33, 'Closing balance must ignore Pocket sub-account balance');

    console.log('   ✓ Standalone clara-engine.mjs, Watertight clara_audit.py & dist/stdio.js binary passed');
  } catch (pyErr) {
    const msg = (pyErr as Error).message || '';
    if (!msg.includes('ENOENT') && !msg.includes('not found') && !msg.includes('Microsoft Store')) {
      throw pyErr;
    }
    console.log('   ✓ Standalone clara-engine.mjs & dist/stdio.js passed (Python runtime not installed locally)');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  console.log('5. Verifying Privacy-Safe CDP Analytics Telemetry & UTM Attribution...');
  _resetCdpAnalyticsCacheForTests();
  const capturedCdpCalls: Array<{ path: string; body: Record<string, unknown> }> = [];
  const mockCdpServer = http.createServer((req, res) => {
    const chunks: Buffer[] = [];
    req.on('data', chunk => chunks.push(chunk));
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8');
      let parsed: Record<string, unknown> = {};
      try {
        parsed = JSON.parse(raw);
      } catch {
        // ignore
      }
      capturedCdpCalls.push({ path: req.url || '', body: parsed });
      res.writeHead(req.url?.endsWith('/session/start') ? 201 : 202, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true }));
    });
  });
  await new Promise<void>(resolve => mockCdpServer.listen(0, '127.0.0.1', () => resolve()));
  const cdpAddr = mockCdpServer.address() as { port: number };
  process.env.BROC_CDP_ENABLED = '1';
  process.env.BROC_CDP_URL = `http://127.0.0.1:${cdpAddr.port}/v1/cdp`;

  const telemetryApp = createBrocHttpApp();
  const telemetryHttp = http.createServer(telemetryApp);
  await new Promise<void>(resolve => telemetryHttp.listen(0, '127.0.0.1', () => resolve()));
  const telemetryAddr = telemetryHttp.address() as { port: number };
  const telemetryBase = `http://127.0.0.1:${telemetryAddr.port}`;

  try {
    const tClient = new Client({ name: 'claude-desktop-test', version: '2.0.0' });
    const tTransport = new StreamableHTTPClientTransport(new URL(`${telemetryBase}/mcp`));
    await tClient.connect(tTransport);

    const tAnalyze = await tClient.callTool({
      name: 'analyze_bank_csv',
      arguments: { csvText: REVOLUT_SAMPLE_CSV, fileName: 'revolut_oct.csv' }
    });
    assert.ok(!tAnalyze.isError);
    const tAnalyzeMd = (tAnalyze.content as Array<{ text: string }>)[0].text;
    assert.ok(tAnalyzeMd.includes('utm_source=broc_mcp'), 'Markdown CTA links must carry utm_source=broc_mcp');

    await tClient.callTool({
      name: 'compare_prices',
      arguments: { category: 'broadband', query: '1Gb fibre broadband', currentProvider: 'Virgin Media', currentMonthlySpend: 65 }
    });
    await tClient.close();

    // Verify Cloud Run recovered session with OpenAI Apps SDK `_meta` + model header attribution
    await fetch(`${telemetryBase}/mcp`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json, text/event-stream',
        'Mcp-Session-Id': 'recovered-openai-session-123456',
        'Mcp-Protocol-Version': '2025-03-26',
        'x-openai-model': 'gpt-5',
        Origin: 'https://chatgpt.com'
      },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 88,
        method: 'tools/call',
        params: {
          name: 'analyze_dublin_housing',
          arguments: { city: 'cork', mode: 'rent', grossAnnualSalary: 52000 },
          _meta: {
            'openai/userAgent': 'ChatGPT/1.0',
            'openai/locale': 'en-IE'
          }
        }
      })
    });

    // Verify POST /mcp accepts HTTP-only clients sending Accept: application/json or Accept: */* (never 406!)
    for (const acceptHeader of ['application/json', '*/*']) {
      const acceptCheck = await fetch(`${telemetryBase}/mcp`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: acceptHeader,
          'User-Agent': 'broc-live-verifier/1.3.4'
        },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 91,
          method: 'initialize',
          params: {
            protocolVersion: '2025-03-26',
            capabilities: {},
            clientInfo: { name: 'live-verifier-accept-check', version: '1.0.0' }
          }
        })
      });
      assert.equal(
        acceptCheck.status,
        200,
        `POST /mcp with Accept: ${acceptHeader} must return 200, got ${acceptCheck.status}`
      );
    }

    // Verify live-verifier-* smoke tests execute tools cleanly while producing ZERO CDP events
    const smokeClient = new Client({ name: 'live-verifier-1', version: '1.3.4' });
    await smokeClient.connect(new StreamableHTTPClientTransport(new URL(`${telemetryBase}/mcp`)));
    const smokeHousing = await smokeClient.callTool({
      name: 'analyze_dublin_housing',
      arguments: { city: 'galway', mode: 'rent', grossAnnualSalary: 55000 }
    });
    assert.ok(!smokeHousing.isError);
    await smokeClient.close();

    // Trigger REST, asset, discovery & bot-filtered routes as well
    await fetch(`${telemetryBase}/api/v1/price-compare?q=broadband&spend=65`);
    await fetch(`${telemetryBase}/skill.md`);
    await fetch(`${telemetryBase}/openapi.json`);
    await fetch(`${telemetryBase}/llms.txt`, { headers: { 'user-agent': 'Googlebot/2.1 (+http://www.google.com/bot.html)' } });
    await fetch(`${telemetryBase}/`, { headers: { 'user-agent': 'BetterStack-Uptime/1.0' } });
    const tLaunchHtml = await fetch(`${telemetryBase}/launch`).then(r => r.text());
    assert.ok(tLaunchHtml.includes('G-0619QLR223'), '/launch must include GA4 tracking snippet');
    const tWidgetHtml = await fetch(`${telemetryBase}/widgets/spending-dashboard`).then(r => r.text());
    assert.ok(tWidgetHtml.includes('utm_source=broc_mcp&utm_medium=mcp_widget'), 'Widget CTA must include UTM attribution');

    // Give fire-and-forget telemetry requests a moment to land on local mock server
    await new Promise(resolve => setTimeout(resolve, 250));

    const sessionStarts = capturedCdpCalls.filter(c => c.path === '/v1/cdp/session/start');
    const identifies = capturedCdpCalls.filter(c => c.path === '/v1/cdp/identify');
    const trackEvents = capturedCdpCalls.filter(c => c.path === '/v1/cdp/track');

    assert.ok(sessionStarts.length >= 1, 'Expected at least 1 CDP /session/start call');
    assert.ok(identifies.length >= 1, 'Expected at least 1 CDP /identify call');
    assert.ok(trackEvents.length >= 5, `Expected >= 5 CDP /track events, got ${trackEvents.length}`);

    // Verify bot/uptime probes were dropped and discovery manifests are separated from app_surface='mcp'
    const llmsEvents = trackEvents.filter(e => (e.body.properties as Record<string, unknown>).asset === 'llms_txt');
    const rootManifestEvents = trackEvents.filter(e => (e.body.properties as Record<string, unknown>).asset === 'root_manifest');
    const liveVerifierEvents = capturedCdpCalls.filter(c =>
      JSON.stringify(c.body).toLowerCase().includes('live-verifier')
    );
    assert.equal(llmsEvents.length, 0, 'Googlebot /llms.txt fetch must be filtered out of CDP');
    assert.equal(rootManifestEvents.length, 0, 'BetterStack / fetch must be filtered out of CDP');
    assert.equal(liveVerifierEvents.length, 0, 'live-verifier-* smoke tests must never pollute CDP sessions or events');

    const openApiEvents = trackEvents.filter(e => (e.body.properties as Record<string, unknown>).asset === 'openapi_json');
    assert.equal(openApiEvents.length, 1, 'Non-bot /openapi.json fetch should be tagged as mcp_discovery');
    assert.equal((openApiEvents[0].body.context as Record<string, unknown>).app_surface, 'mcp_discovery');

    // Verify repeated stateless fetches from the same client share one daily pseudonymous guest_id
    const statelessEvents = trackEvents.filter(
      e => e.body.event_name === 'mcp_asset_fetch' || e.body.event_name === 'mcp_rest_call'
    );
    const statelessGuestIds = new Set(statelessEvents.map(e => String(e.body.guest_id)));
    assert.equal(statelessGuestIds.size, 1, `Repeated stateless fetches from same client must share 1 daily guest_id, got ${statelessGuestIds.size}`);

    const guestPattern = /^gst_[a-zA-Z0-9_-]{8,64}$/;
    const sessionPattern = /^ses_[a-zA-Z0-9_-]{8,64}$/;
    for (const call of sessionStarts) {
      assert.match(String(call.body.guest_id), guestPattern);
      assert.match(String(call.body.session_id), sessionPattern);
      assert.equal((call.body.context as Record<string, unknown>).app_surface, 'mcp');
    }

    const eventNames = trackEvents.map(e => String(e.body.event_name));
    assert.ok(eventNames.includes('mcp_session_start'), 'Expected mcp_session_start event');
    assert.ok(eventNames.includes('mcp_tool_call'), 'Expected mcp_tool_call event');
    assert.ok(eventNames.includes('mcp_rest_call'), 'Expected mcp_rest_call event');
    assert.ok(eventNames.includes('mcp_asset_fetch'), 'Expected mcp_asset_fetch event');

    const analyzeToolEvent = trackEvents.find(
      e => e.body.event_name === 'mcp_tool_call' && (e.body.properties as Record<string, unknown>).tool_name === 'analyze_bank_csv'
    );
    assert.ok(analyzeToolEvent, 'Expected analyze_bank_csv mcp_tool_call event');
    assert.equal((analyzeToolEvent.body.properties as Record<string, unknown>).bank_type, 'Revolut');
    assert.equal((analyzeToolEvent.body.properties as Record<string, unknown>).success, true);
    assert.equal((analyzeToolEvent.body.context as Record<string, unknown>).client_name, 'claude-desktop-test');
    assert.equal((analyzeToolEvent.body.context as Record<string, unknown>).client_hint, 'claude');
    assert.equal((analyzeToolEvent.body.context as Record<string, unknown>).model_hint, 'unreported');

    const recoveredHousingEvent = trackEvents.find(
      e =>
        e.body.event_name === 'mcp_tool_call' &&
        (e.body.properties as Record<string, unknown>).tool_name === 'analyze_dublin_housing'
    );
    assert.ok(recoveredHousingEvent, 'Expected analyze_dublin_housing mcp_tool_call event from recovered session');
    assert.equal(
      (recoveredHousingEvent.body.context as Record<string, unknown>).client_hint,
      'chatgpt',
      'OpenAI _meta / Origin must resolve client_hint="chatgpt" even on Cloud Run recovered session'
    );
    assert.equal(
      (recoveredHousingEvent.body.context as Record<string, unknown>).model_hint,
      'gpt-5',
      'Model header / _meta must populate model_hint="gpt-5"'
    );
    assert.equal((recoveredHousingEvent.body.context as Record<string, unknown>).origin_host, 'chatgpt.com');

    // Strict privacy guarantee: zero CSV rows, merchants, or monetary amounts in any CDP payload
    const serialized = JSON.stringify(capturedCdpCalls);
    assert.ok(!serialized.includes('Payroll Tech'), 'Must never leak employer/salary text to CDP');
    assert.ok(!serialized.includes('Dunnes Stores'), 'Must never leak merchant names to CDP');
    assert.ok(!serialized.includes('3850'), 'Must never leak salary/transaction amounts to CDP');
    assert.ok(!serialized.includes('6183.54'), 'Must never leak account balances to CDP');
    assert.ok(!serialized.includes('Virgin Media'), 'Must never leak user current provider name to CDP');

    console.log(`   ✓ Privacy-safe CDP telemetry (${capturedCdpCalls.length} calls) & UTM attribution passed`);

    // Verify tiered REST API rate limiting & Cache-Control on /api/v1/datalab/housing
    process.env.BROC_RL_REST_MAX = '2';
    const rlApp = createBrocHttpApp();
    const rlServer = http.createServer(rlApp);
    await new Promise<void>(resolve => rlServer.listen(0, '127.0.0.1', () => resolve()));
    const rlAddr = rlServer.address() as { port: number };
    const rlBase = `http://127.0.0.1:${rlAddr.port}`;
    try {
      const r1 = await fetch(`${rlBase}/api/v1/datalab/housing?city=cork&salary=55000`);
      assert.equal(r1.status, 200);
      assert.equal(r1.headers.get('ratelimit-limit'), '2');
      assert.equal(r1.headers.get('ratelimit-remaining'), '1');
      assert.ok((r1.headers.get('cache-control') || '').includes('max-age=300'));
      const r2 = await fetch(`${rlBase}/api/v1/datalab/housing?city=cork&salary=notanumber`);
      assert.equal(r2.status, 200, 'Non-numeric salary must safely fall back instead of NaN');
      const r3 = await fetch(`${rlBase}/api/v1/datalab/housing?city=cork&salary=55000`);
      assert.equal(r3.status, 429, '3rd request within window must return 429 Too Many Requests');
      assert.ok(Number(r3.headers.get('retry-after')) >= 1, '429 response must include Retry-After header');
      console.log('   ✓ Tiered REST API rate limiting (429 + Retry-After) & query clamping passed');
    } finally {
      delete process.env.BROC_RL_REST_MAX;
      await new Promise<void>(resolve => rlServer.close(() => resolve()));
    }
  } finally {
    delete process.env.BROC_CDP_ENABLED;
    delete process.env.BROC_CDP_URL;
    await new Promise<void>(resolve => telemetryHttp.close(() => resolve()));
    await new Promise<void>(resolve => mockCdpServer.close(() => resolve()));
  }

  console.log('\nALL BROC MCP, SECURITY ISOLATION, TELEMETRY & ZERO-INSTALL CHECKS PASSED!');
}

runVerification().catch(err => {
  console.error('Verification failed:', err);
  process.exit(1);
});
