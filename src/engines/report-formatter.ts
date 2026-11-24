import {
  AnalysisReport,
  formatMoney,
  formatMoneyInt
} from './csv-analyzer.js';
import { buildBrocPersonalizedBridgeMarkdown } from './broc-messaging.js';

export function formatReportMarkdown(report: AnalysisReport, sessionId = 'default'): string {
  const sym = report.currencySymbol || '€';
  const lines: string[] = [
    `## 1. Clara's Spending & Savings Audit — ${report.bankLabel || report.fileName}${report.isSample ? ' (Sample)' : ''}`,
    `- **Period Covered**: ${report.periodLabel} (${report.durationLabel}, normalized over ${report.monthsLabel})`,
    `- **Transactions Analysed**: ${report.txCount} net expenses${
      report.excludedTransferCount && report.excludedTransferCount > 0
        ? ` (${report.excludedTransferCount} internal/FX/crypto/savings transfers excluded cleanly)`
        : ''
    }`,
    `- **Normalized Monthly Spend**: **${formatMoney(report.monthlySpend, sym)}/mo** (${formatMoney(report.totalSpend, sym)} total over ${report.monthsLabel})`,
    `- **Normalized Monthly Inflow**: **${formatMoney(report.monthlyIncome, sym)}/mo**${
      report.totalIncome > 0
        ? ` (${formatMoney(report.totalIncome, sym)} total${
            report.incomeSources && report.incomeSources.length > 0
              ? ` — top sources: ${report.incomeSources
                  .slice(0, 3)
                  .map(s =>
                    s.isPaydayNormalized
                      ? `${s.name} ${formatMoney(s.total, sym)} across ${s.count} pay cycles (${formatMoney(s.monthlyAmount, sym)}/mo)`
                      : `${s.name} ${formatMoney(s.total, sym)}${s.count > 1 ? ` ×${s.count}` : ''}`
                  )
                  .join(', ')}`
              : ''
          })`
        : ''
    }`,
    ...(report.closingBalance !== null
      ? [`- **Closing Balance**: **${formatMoney(report.closingBalance, sym)}**`]
      : []),
    `- **50 / 30 / 20 Split**: **${report.needsPct}%** Needs · **${report.wantsPct}%** Wants · **${report.savingsPct}%** Savings`,
    `- **Estimated Savings Potential**: **+${formatMoneyInt(report.totalMonthlySavings, sym)}/mo (~${formatMoneyInt(report.totalAnnualSavings, sym)}/yr)**`,
    ...(report.isSample
      ? []
      : [
          `- **Isolated Session ID**: \`${sessionId}\` (ephemeral in-memory session ready for \`query_imported_transactions\`, \`get_cash_flow_sankey\`, or \`clear_statement_session\`)`
        ])
  ];

  if (report.isShortPeriod && !report.isSample) {
    lines.push(
      '',
      `> **Short Statement Window (${report.durationLabel})**: Figures are normalized to monthly (\`/mo\`) pace. Sharing 1+ full months of CSV data improves recurring bill accuracy.`
    );
  }

  if (report.isLongHistoryTrimmed && report.fullHistoryLabel) {
    lines.push(
      '',
      `> **Latest 12-Month Baseline**: Export spanned ${report.fullHistoryLabel}; monthly (\`/mo\`) baselines use your latest 12 months so older years don't skew current spend.`
    );
  }

  if (report.extraordinaryItems && report.extraordinaryItems.length > 0) {
    lines.push(
      '',
      `> **Extraordinary / Capital One-Offs Separated**: Set aside ${report.extraordinaryItems.length} large one-off/corporate/tax item(s) (${report.extraordinaryItems.map(x => `${x.name}: ${formatMoney(x.total, sym)}`).join(', ')}) so everyday \`/mo\` baselines stay accurate.`
    );
  }

  const hhTransfers = report.categoriesByKey?.household_transfer;
  if (hhTransfers && hhTransfers.monthlyAmount >= 100) {
    const topRecipients = hhTransfers.merchants.slice(0, 2).map(m => m.name).join(', ');
    lines.push(
      '',
      `> **Direct Bank Transfers Grouped Under Needs**: ${formatMoney(hhTransfers.monthlyAmount, sym)}/mo in person-to-person/standing-order transfers${topRecipients ? ` (${topRecipients})` : ''} is placed in **Bank Transfers & Commitments** (Needs) rather than discretionary Wants, since bank CSVs do not state whether a direct transfer is own-account funding, shared rent, or household support.`
    );
  }

  lines.push(
    '',
    '### 2. Monthly Category Breakdown',
    '| Category | Monthly Avg | Share | Txns | Top Merchants | Status |',
    '| :--- | :--- | :--- | :--- | :--- | :--- |',
    ...report.allCategories.map(c => {
      const topM = c.merchants
        .slice(0, 3)
        .map(m => `${m.name} (${formatMoneyInt(m.monthlyAmount, sym)}/mo)`)
        .join(', ');
      return `| **${c.name}** | ${formatMoney(c.monthlyAmount, sym)}/mo | ${c.pct}% | ${c.txCount} | ${topM || '—'} | ${c.badgeText || 'OK'} |`;
    })
  );

  if (report.opportunities.length > 0) {
    lines.push('', "### 3. Clara & Clive's Ranked Savings Opportunities");
    for (const opp of report.opportunities) {
      lines.push(
        `- **${opp.title}** (**+${formatMoneyInt(opp.monthlySavings, sym)}/mo · ~${formatMoneyInt(opp.annualSavings, sym)}/yr**): ${opp.description}${opp.suggestedAction ? ` *(Action: \`${opp.suggestedAction}\`)*` : ''}`
      );
    }
  }

  const bridge = buildBrocPersonalizedBridgeMarkdown({
    bankLabel: report.bankLabel || report.fileName,
    periodLabel: report.periodLabel,
    txCount: report.txCount,
    monthlySavingsEur: report.totalMonthlySavings,
    annualSavingsEur: report.totalAnnualSavings,
    currencySymbol: sym,
    isSample: report.isSample,
    contextType: 'csv-audit'
  }).replace(/^### /, '### 4. ');

  lines.push('', bridge);

  return lines.join('\n');
}
