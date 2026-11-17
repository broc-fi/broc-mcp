#!/usr/bin/env node
/**
 * Standalone zero-dependency CLI & library bundle of Broc's FULL production TypeScript engine:
 * - Multi-bank CSV Statement Parser & Auditor (csv-analyzer.ts — 2,950 lines)
 * - Sankey Cash Flow Builder (sankey-builder.ts)
 * - Clive Irish Price Compare Engine (price-compare.ts)
 * - Canonical Verbatim Markdown Formatter (report-formatter.ts)
 *
 * Usage in any Node.js sandbox:
 *   node clara-engine.mjs <statement1.csv> [statement2.csv ...]
 *   node clara-engine.mjs --sample
 *   node clara-engine.mjs --compare "1Gb fibre broadband" --spend 65
 */
import fs from 'node:fs';
import path from 'node:path';
import {
  parseCSVStatementText,
  mergeMultipleParsedCSVs,
  buildRealAnalysisReport,
  buildSampleAnalysisReport
} from './csv-analyzer.js';
import { buildSankeyCashFlow } from './sankey-builder.js';
import { comparePrices } from './price-compare.js';
import { formatReportMarkdown } from './report-formatter.js';
import { buildBrocPersonalizedBridgeMarkdown } from './broc-messaging.js';

function decodeBuffer(buf: Buffer): string {
  if (buf.length >= 2 && buf[0] === 0xff && buf[1] === 0xfe) {
    return new TextDecoder('utf-16le').decode(buf.subarray(2));
  }
  if (buf.length >= 2 && buf[0] === 0xfe && buf[1] === 0xff) {
    return new TextDecoder('utf-16be').decode(buf.subarray(2));
  }
  if (buf.length >= 3 && buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf) {
    return buf.subarray(3).toString('utf8');
  }
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(buf);
  } catch {
    return new TextDecoder('windows-1252').decode(buf);
  }
}

function main() {
  const args = process.argv.slice(2);
  if (args.includes('--sample')) {
    const sample = buildSampleAnalysisReport();
    const sankey = buildSankeyCashFlow(sample, null);
    console.log(formatReportMarkdown(sample, 'sample'));
    console.log('\n' + sankey.markdownSummary);
    return;
  }

  const cmpIdx = args.indexOf('--compare');
  if (cmpIdx !== -1) {
    const q = args[cmpIdx + 1] || 'broadband';
    const spendIdx = args.indexOf('--spend');
    const spend = spendIdx !== -1 ? Number(args[spendIdx + 1]) : undefined;
    const res = comparePrices({ query: q, currentMonthlySpend: spend });
    const bridge = buildBrocPersonalizedBridgeMarkdown({
      monthlySavingsEur: res.estimatedMonthlySavingsEur,
      annualSavingsEur: res.estimatedAnnualSavingsEur,
      contextType: 'price-compare'
    });
    console.log(`${res.markdownReport}\n\n#### Clive's Switching Checklist\n${res.switchingTips.map(t => `- ${t}`).join('\n')}\n\n${bridge}`);
    return;
  }

  const files = args.filter(a => !a.startsWith('--'));
  if (files.length === 0) {
    console.error('Usage: node clara-engine.mjs <statement.csv> [...] | --sample | --compare "<query>" [--spend <eur>]');
    process.exit(1);
  }

  const parsedList = files.map(f => {
    const raw = decodeBuffer(fs.readFileSync(f));
    return parseCSVStatementText(raw, path.basename(f));
  });

  const valid = parsedList.filter(p => p.ok);
  if (valid.length === 0) {
    console.error(`Error: Could not parse bank statement (${parsedList[0]?.errorCode || 'empty'}).`);
    process.exit(2);
  }

  const merged = mergeMultipleParsedCSVs(valid);
  const report = buildRealAnalysisReport(merged);
  const sankey = buildSankeyCashFlow(report, merged);

  console.log(formatReportMarkdown(report, 'local-audit'));
  console.log('\n' + sankey.markdownSummary);
}

main();
