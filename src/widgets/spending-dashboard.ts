import { DUAL_BRIDGE_SCRIPT, SHARED_WIDGET_CSS, BROC_PLATFORM_WIDGET_FOOTER_HTML } from './bridge.js';
import { CLARA_AVATAR_DATA_URI } from '../assets/avatars.js';

export const SPENDING_DASHBOARD_URI = 'ui://broc/spending-dashboard.html';

export function buildSpendingDashboardHtml(initialData?: unknown): string {
  const seedScript = initialData
    ? `<script>window.__BROC_INITIAL_DATA__ = ${JSON.stringify(initialData).replace(/</g, '\\u003c')};</script>`
    : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Clara — Spending & Savings Audit</title>
<style>
  ${SHARED_WIDGET_CSS}
  .chart-box {
    border: 1px solid var(--border);
    border-radius: 12px;
    padding: 12px 14px;
    background: #ffffff;
  }
  .chart-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 6px;
    font-size: 13px;
    font-weight: 700;
  }
  .split-bar {
    display: flex;
    height: 10px;
    border-radius: 999px;
    overflow: hidden;
    background: #e2e8f0;
    margin: 6px 0 8px;
  }
  .split-legend {
    display: flex;
    gap: 14px;
    flex-wrap: wrap;
    font-size: 12px;
    color: var(--muted);
  }
  .dot { width: 8px; height: 8px; border-radius: 50%; display: inline-block; margin-right: 5px; }
  .cat-list { display: flex; flex-direction: column; gap: 8px; }
  .cat-item {
    border: 1px solid var(--border);
    border-radius: 12px;
    overflow: hidden;
    background: #fff;
  }
  .cat-btn {
    width: 100%;
    background: none;
    border: none;
    padding: 11px 13px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    cursor: pointer;
    text-align: left;
    font: inherit;
  }
  .cat-btn:hover { background: #f8fafc; }
  .cat-name { font-weight: 700; font-size: 13.5px; color: var(--text); }
  .cat-sub { font-size: 11.5px; color: var(--muted); margin-top: 2px; }
  .cat-right { text-align: right; display: flex; align-items: center; gap: 10px; }
  .cat-amt { font-weight: 800; font-size: 14px; color: var(--text); }
  .merchants-drawer {
    display: none;
    border-top: 1px dashed var(--border);
    background: #f8fafc;
    padding: 9px 13px;
    font-size: 12px;
  }
  .cat-item.open .merchants-drawer { display: block; }
  .m-row { display: flex; justify-content: space-between; padding: 4px 0; color: #334155; }
  .opp-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 10px; }
  .opp-card {
    border: 1px solid #a7f3d0;
    background: linear-gradient(180deg, #ecfdf5 0%, #ffffff 100%);
    border-radius: 12px;
    padding: 12px 13px;
  }
  .opp-top { display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; margin-bottom: 5px; }
  .opp-title { font-weight: 700; font-size: 13px; color: #064e3b; }
  .opp-save { font-weight: 800; font-size: 12px; color: #059669; white-space: nowrap; }
  .opp-desc { font-size: 12px; color: #334155; }
</style>
</head>
<body>
<div class="broc-shell" id="app">
  <div class="empty-state">Clara is preparing your Spending &amp; Savings Audit…</div>
</div>
${seedScript}
<script>
  function esc(s) {
    return String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }
  function fmtMoney(v, sym) {
    const n = Number(v) || 0;
    return (sym || '€') + Math.abs(n).toLocaleString('en-IE', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
  }

  window.__BROC_RENDER__ = function(data) {
    const r = data.report || data;
    if (!r || !r.allCategories) return;
    const sym = r.currencySymbol || '€';
    const chart = r.chart;

    let chartHtml = '';
    if (chart && Array.isArray(chart.points) && chart.points.length > 0) {
      const circles = chart.points.map(p =>
        p.isPeak
          ? '<circle cx="'+p.x+'" cy="'+p.y+'" r="4.6" fill="#dc2626" stroke="#fff" stroke-width="2"/>'
          : '<circle cx="'+p.x+'" cy="'+p.y+'" r="3.6" fill="#fff" stroke="#10b981" stroke-width="2.2"/>'
      ).join('');
      const vals = chart.points.map(p =>
        '<text x="'+p.x+'" y="'+Math.max(13, p.y - 8)+'" text-anchor="middle" font-size="9" font-weight="'+(p.isPeak?'800':'600')+'" fill="'+(p.isPeak?'#dc2626':'#475569')+'">'+esc(p.valueText)+'</text>'
      ).join('');
      const xlabs = chart.points.map(p =>
        '<text x="'+p.x+'" y="106" text-anchor="middle" font-size="9.5" font-weight="'+(p.isLast?'700':'600')+'" fill="#64748b">'+esc(p.label)+'</text>'
      ).join('');
      const toneCls = chart.spikeBadgeTone === 'is-good' ? 'badge-good' : chart.spikeBadgeTone === 'is-warn' ? 'badge-warn' : 'badge-blue';
      chartHtml = '<div class="chart-box">' +
        '<div class="chart-head"><span>'+esc(chart.title)+' <span style="color:#64748b;font-weight:500;font-size:11.5px;">('+esc(chart.avgLabel)+')</span></span>' +
        '<span class="badge '+toneCls+'">'+esc(chart.spikeBadgeText)+'</span></div>' +
        '<svg viewBox="0 0 380 112" width="100%" style="display:block;max-height:140px;">' +
          '<defs><linearGradient id="cg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#10b981" stop-opacity="0.25"/><stop offset="100%" stop-color="#10b981" stop-opacity="0"/></linearGradient></defs>' +
          '<line x1="24" y1="'+chart.avgY+'" x2="356" y2="'+chart.avgY+'" stroke="#cbd5e1" stroke-width="1.2" stroke-dasharray="4 4"/>' +
          '<path d="'+esc(chart.areaPath)+'" fill="url(#cg)"/>' +
          '<path d="'+esc(chart.linePath)+'" fill="none" stroke="#10b981" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>' +
          circles + vals + xlabs +
        '</svg></div>';
    }

    const catsHtml = (r.allCategories || []).slice(0, 8).map((c, idx) => {
      const mRows = (c.merchants || []).slice(0, 6).map(m =>
        '<div class="m-row"><span>'+esc(m.name)+' <span style="color:#94a3b8;">('+m.count+'×)</span></span><strong>'+fmtMoney(m.monthlyAmount, sym)+'/mo</strong></div>'
      ).join('');
      const bCls = c.badgeTone === 'status-warn' ? 'badge-warn' : 'badge-good';
      return '<div class="cat-item'+(idx === 0 ? ' open' : '')+'" onclick="this.classList.toggle(\\'open\\')">' +
        '<button type="button" class="cat-btn">' +
          '<div><div class="cat-name">'+esc(c.name)+'</div><div class="cat-sub">'+esc(c.subtitle || (c.pct + '% of spend'))+'</div></div>' +
          '<div class="cat-right">' +
            (c.badgeText ? '<span class="badge '+bCls+'">'+esc(c.badgeText)+'</span>' : '') +
            '<span class="cat-amt">'+fmtMoney(c.monthlyAmount, sym)+'/mo</span>' +
          '</div>' +
        '</button>' +
        '<div class="merchants-drawer">'+mRows+'</div>' +
      '</div>';
    }).join('');

    const oppsHtml = (r.opportunities || []).map(o =>
      '<div class="opp-card">' +
        '<div class="opp-top"><span class="opp-title">'+esc(o.title)+'</span><span class="opp-save">+'+fmtMoney(o.monthlySavings, sym)+'/mo</span></div>' +
        '<div class="opp-desc">'+esc(o.description)+'</div>' +
      '</div>'
    ).join('');

    const balKpi = r.closingBalance !== null && r.closingBalance !== undefined
      ? '<div class="kpi-card"><div class="kpi-label">Closing Balance</div><div class="kpi-val">'+fmtMoney(r.closingBalance, sym)+'</div></div>'
      : '<div class="kpi-card"><div class="kpi-label">Transactions</div><div class="kpi-val">'+esc(r.txCount)+'</div></div>';

    let scopeNotesHtml = '';
    if (!r.isSample && r.isShortPeriod) {
      scopeNotesHtml += '<div class="scope-banner"><strong>Short Statement Window ('+esc(r.durationLabel)+'):</strong> Normalized to monthly (/mo) pace. Uploading 1+ full months improves recurring bill accuracy.</div>';
    }
    if (!r.isSample && (r.isLongHistoryTrimmed || (r.extraordinaryItems && r.extraordinaryItems.length > 0))) {
      const trimNote = r.isLongHistoryTrimmed && r.fullHistoryLabel ? 'Using latest 12-month baseline from full ' + esc(r.fullHistoryLabel) + ' export. ' : '';
      const extraNote = r.extraordinaryItems && r.extraordinaryItems.length > 0
        ? 'Separated ' + r.extraordinaryItems.length + ' extraordinary one-off/tax item(s) from everyday /mo figures.'
        : '';
      scopeNotesHtml += '<div class="scope-banner">' + trimNote + extraNote + '</div>';
    }

    document.getElementById('app').innerHTML =
      '<div class="broc-header">' +
        '<div class="broc-brand"><img class="broc-avatar" src="${CLARA_AVATAR_DATA_URI}" alt="Clara" /><div>' +
          '<div class="broc-title">Clara · ' + esc(r.bankLabel || r.fileName) + (r.isSample ? ' (Sample)' : '') + '</div>' +
          '<div class="broc-sub">' + esc(r.periodLabel) + ' · ' + esc(r.txCount) + ' net expenses analysed</div>' +
        '</div></div>' +
        '<span class="broc-pill">Unlock ~' + fmtMoney(r.totalAnnualSavings, sym) + '/yr</span>' +
      '</div>' +
      '<div class="broc-body">' +
        scopeNotesHtml +
        '<div class="kpi-grid">' +
          '<div class="kpi-card"><div class="kpi-label">Monthly Spend</div><div class="kpi-val">'+fmtMoney(r.monthlySpend, sym)+'/mo</div></div>' +
          '<div class="kpi-card"><div class="kpi-label">Monthly Inflow</div><div class="kpi-val">'+fmtMoney(r.monthlyIncome, sym)+'/mo</div></div>' +
          balKpi +
          '<div class="kpi-card"><div class="kpi-label">Savings Potential</div><div class="kpi-val emerald">+'+fmtMoney(r.totalMonthlySavings, sym)+'/mo</div></div>' +
        '</div>' +
        chartHtml +
        '<div>' +
          '<div class="section-title"><span>50 / 30 / 20 Cash Flow Split</span><span>Needs '+r.needsPct+'% · Wants '+r.wantsPct+'% · Savings '+r.savingsPct+'%</span></div>' +
          '<div class="split-bar">' +
            '<div style="width:'+r.needsPct+'%;background:#0ea5e9"></div>' +
            '<div style="width:'+r.wantsPct+'%;background:#f59e0b"></div>' +
            '<div style="width:'+r.savingsPct+'%;background:#10b981"></div>' +
          '</div>' +
          '<div class="split-legend">' +
            '<span><i class="dot" style="background:#0ea5e9"></i>Needs ('+r.needsPct+'%)</span>' +
            '<span><i class="dot" style="background:#f59e0b"></i>Wants ('+r.wantsPct+'%)</span>' +
            '<span><i class="dot" style="background:#10b981"></i>Savings ('+r.savingsPct+'%)</span>' +
          '</div>' +
        '</div>' +
        '<div><div class="section-title"><span>Categories (click to inspect merchants)</span></div><div class="cat-list">' + catsHtml + '</div></div>' +
        (oppsHtml ? '<div><div class="section-title"><span>Clive &amp; Clara Savings Levers</span></div><div class="opp-grid">' + oppsHtml + '</div></div>' : '') +
      '</div>' +
      '${BROC_PLATFORM_WIDGET_FOOTER_HTML.replace(/'/g, "\\'")}';
  };
</script>
<script>${DUAL_BRIDGE_SCRIPT}</script>
</body>
</html>`;
}

