import { AnalysisReport, ParsedCSVResult, formatMoney } from './csv-analyzer.js';

export interface SankeyNode {
  id: string;
  label: string;
  column: 0 | 1 | 2;
  amount: number;
  formattedAmount: string;
  color: string;
  pctOfFlow: number;
}

export interface SankeyLink {
  source: string;
  target: string;
  amount: number;
  formattedAmount: string;
  color: string;
}

export interface SankeyModel {
  title: string;
  periodLabel: string;
  currencySymbol: string;
  monthlyInflow: number;
  monthlyOutflow: number;
  monthlyNetSurplus: number;
  savingsRatePct: number;
  nodes: SankeyNode[];
  links: SankeyLink[];
  markdownSummary: string;
}

const CAT_COLORS: Record<string, string> = {
  housing: '#0ea5e9',
  groceries: '#10b981',
  groceries_dining: '#10b981',
  utilities: '#f59e0b',
  insurance: '#06b6d4',
  transport: '#6366f1',
  health: '#ec4899',
  dining: '#f97316',
  shopping: '#8b5cf6',
  subscriptions: '#ef4444',
  travel: '#14b8a6',
  card_bill: '#64748b',
  household_transfer: '#3b82f6',
  savings: '#059669',
  other: '#94a3b8'
};

export function buildSankeyCashFlow(
  report: AnalysisReport,
  parsed?: ParsedCSVResult | null
): SankeyModel {
  const sym = report.currencySymbol || '€';
  const monthsCovered = Math.max(report.monthsCovered || 1, 0.25);

  // Column 0: Income Sources (normalised to monthly, aligned with 12-month window if trimmed)
  const incomeGroups = new Map<string, number>();
  if (parsed && parsed.incomeTxs && parsed.incomeTxs.length > 0) {
    const windowIncTxs =
      report.isLongHistoryTrimmed && parsed.statementMaxDate
        ? parsed.incomeTxs.filter(inc => inc.calDate.epochDay >= parsed.statementMaxDate!.epochDay - 365)
        : parsed.incomeTxs;
    for (const inc of windowIncTxs) {
      const desc = `${inc.merchant} ${inc.rawText}`.toLowerCase();
      let sourceLabel = 'Salary & Primary Income';
      if (/\b(child\s*benefit|social\s*protection|revenue|hap\b|grant|pension)\b/.test(desc)) {
        sourceLabel = 'State & Tax Credits';
      } else if (/\b(dividend|interest|yield|investment)\b/.test(desc)) {
        sourceLabel = 'Interest & Dividends';
      } else if (!/\b(salary|payroll|wages|stipend)\b/.test(desc) && inc.amount < 650) {
        sourceLabel = 'Other Inflows';
      }
      incomeGroups.set(sourceLabel, (incomeGroups.get(sourceLabel) || 0) + inc.amount / monthsCovered);
    }
    const rawGroupSum = Array.from(incomeGroups.values()).reduce((s, v) => s + v, 0);
    if (rawGroupSum > 0 && report.monthlyIncome > 0 && Math.abs(rawGroupSum - report.monthlyIncome) > 0.5) {
      const scale = report.monthlyIncome / rawGroupSum;
      for (const [k, v] of incomeGroups.entries()) {
        incomeGroups.set(k, v * scale);
      }
    }
  }

  if (incomeGroups.size === 0) {
    if (report.monthlyIncome > 0) {
      incomeGroups.set('Monthly Income', report.monthlyIncome);
    } else {
      incomeGroups.set('Statement Funding', report.monthlySpend);
    }
  }

  const totalMonthlyIncome = Array.from(incomeGroups.values()).reduce((s, v) => s + v, 0);
  const totalMonthlySpend = report.monthlySpend;
  const hubFlow = Math.max(totalMonthlyIncome, totalMonthlySpend, 1);
  const netSurplus = Math.max(0, totalMonthlyIncome - totalMonthlySpend);
  const deficitDrawdown = Math.max(0, totalMonthlySpend - totalMonthlyIncome);

  if (deficitDrawdown > 1) {
    incomeGroups.set('Balance Drawdown', deficitDrawdown);
  }

  const nodes: SankeyNode[] = [];
  const links: SankeyLink[] = [];

  const hubId = 'hub_account';
  const hubLabel = report.bankLabel ? `${report.bankLabel} Cash Flow` : 'Household Cash Flow';

  // Add Column 0 nodes (Income Sources)
  let srcIdx = 0;
  for (const [label, amt] of Array.from(incomeGroups.entries()).sort((a, b) => b[1] - a[1])) {
    if (amt < 0.5) continue;
    const id = `src_${srcIdx++}`;
    const isDrawdown = label === 'Balance Drawdown';
    const color = isDrawdown ? '#f59e0b' : '#10b981';
    nodes.push({
      id,
      label,
      column: 0,
      amount: Math.round(amt * 100) / 100,
      formattedAmount: `${formatMoney(amt, sym)}/mo`,
      color,
      pctOfFlow: Math.max(1, Math.round((amt / hubFlow) * 100))
    });
    links.push({
      source: id,
      target: hubId,
      amount: Math.round(amt * 100) / 100,
      formattedAmount: `${formatMoney(amt, sym)}/mo`,
      color
    });
  }

  // Add Column 1 node (Account Hub)
  nodes.push({
    id: hubId,
    label: hubLabel,
    column: 1,
    amount: Math.round(hubFlow * 100) / 100,
    formattedAmount: `${formatMoney(hubFlow, sym)}/mo`,
    color: '#0f172a',
    pctOfFlow: 100
  });

  // Add Column 2 nodes (Expense Categories + Net Savings Surplus)
  const topCats = report.allCategories.slice(0, 7);
  const remainingCats = report.allCategories.slice(7);
  const remainingAmt = remainingCats.reduce((s, c) => s + c.monthlyAmount, 0);

  for (const cat of topCats) {
    if (cat.monthlyAmount < 0.5) continue;
    const id = `cat_${cat.key}`;
    const color = CAT_COLORS[cat.key] || '#64748b';
    nodes.push({
      id,
      label: cat.name,
      column: 2,
      amount: Math.round(cat.monthlyAmount * 100) / 100,
      formattedAmount: `${formatMoney(cat.monthlyAmount, sym)}/mo`,
      color,
      pctOfFlow: Math.max(1, Math.round((cat.monthlyAmount / hubFlow) * 100))
    });
    links.push({
      source: hubId,
      target: id,
      amount: Math.round(cat.monthlyAmount * 100) / 100,
      formattedAmount: `${formatMoney(cat.monthlyAmount, sym)}/mo`,
      color
    });
  }

  if (remainingAmt >= 1) {
    const id = 'cat_other_tail';
    nodes.push({
      id,
      label: 'Other Categories',
      column: 2,
      amount: Math.round(remainingAmt * 100) / 100,
      formattedAmount: `${formatMoney(remainingAmt, sym)}/mo`,
      color: '#94a3b8',
      pctOfFlow: Math.max(1, Math.round((remainingAmt / hubFlow) * 100))
    });
    links.push({
      source: hubId,
      target: id,
      amount: Math.round(remainingAmt * 100) / 100,
      formattedAmount: `${formatMoney(remainingAmt, sym)}/mo`,
      color: '#94a3b8'
    });
  }

  if (netSurplus >= 1) {
    const id = 'cat_net_savings';
    nodes.push({
      id,
      label: 'Net Monthly Surplus / Saved',
      column: 2,
      amount: Math.round(netSurplus * 100) / 100,
      formattedAmount: `${formatMoney(netSurplus, sym)}/mo`,
      color: '#059669',
      pctOfFlow: Math.max(1, Math.round((netSurplus / hubFlow) * 100))
    });
    links.push({
      source: hubId,
      target: id,
      amount: Math.round(netSurplus * 100) / 100,
      formattedAmount: `${formatMoney(netSurplus, sym)}/mo`,
      color: '#059669'
    });
  }

  const savingsRatePct = totalMonthlyIncome > 0
    ? Math.max(0, Math.round(((totalMonthlyIncome - totalMonthlySpend) / totalMonthlyIncome) * 100))
    : report.savingsPct;

  const mdLines = [
    `### Clara's Sankey Cash Flow Map (${report.periodLabel})`,
    `- **Monthly Inflows**: ${formatMoney(totalMonthlyIncome, sym)}/mo`,
    `- **Monthly Outflows**: ${formatMoney(totalMonthlySpend, sym)}/mo`,
    `- **Net Monthly Surplus**: ${formatMoney(netSurplus, sym)}/mo (${savingsRatePct}% savings rate)`,
    `- **50/30/20 Split**: ${report.needsPct}% Needs · ${report.wantsPct}% Wants · ${report.savingsPct}% Savings`,
    '',
    '| Flow Stage | From | To | Monthly Flow | Share |',
    '| :--- | :--- | :--- | :--- | :--- |',
    ...links.map(l => {
      const sNode = nodes.find(n => n.id === l.source)!;
      const tNode = nodes.find(n => n.id === l.target)!;
      const pct = Math.max(1, Math.round((l.amount / hubFlow) * 100));
      return `| ${sNode.column === 0 ? 'Inflow' : 'Allocation'} | ${sNode.label} | ${tNode.label} | **${l.formattedAmount}** | ${pct}% |`;
    })
  ];

  return {
    title: `Cash Flow Map — ${report.bankLabel || report.fileName}`,
    periodLabel: report.periodLabel,
    currencySymbol: sym,
    monthlyInflow: Math.round(totalMonthlyIncome * 100) / 100,
    monthlyOutflow: Math.round(totalMonthlySpend * 100) / 100,
    monthlyNetSurplus: Math.round(netSurplus * 100) / 100,
    savingsRatePct,
    nodes,
    links,
    markdownSummary: mdLines.join('\n')
  };
}

