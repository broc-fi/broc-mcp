import { DUAL_BRIDGE_SCRIPT, SHARED_WIDGET_CSS, BROC_PLATFORM_WIDGET_FOOTER_HTML } from './bridge.js';
import { CLARA_AVATAR_DATA_URI } from '../assets/avatars.js';

export const SANKEY_WIDGET_URI = 'ui://broc/sankey-cashflow.html';

export function buildSankeyWidgetHtml(initialData?: unknown): string {
  const seedScript = initialData
    ? `<script>window.__BROC_INITIAL_DATA__ = ${JSON.stringify(initialData).replace(/</g, '\\u003c')};</script>`
    : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Clara — Sankey Cash Flow Map</title>
<style>
  ${SHARED_WIDGET_CSS}
  .sankey-wrap {
    border: 1px solid var(--border);
    border-radius: 12px;
    background: #ffffff;
    padding: 12px;
    position: relative;
  }
  .sankey-link {
    fill: none;
    stroke-opacity: 0.34;
    transition: stroke-opacity 0.15s ease;
    cursor: pointer;
  }
  .sankey-link:hover { stroke-opacity: 0.72; }
  .hover-banner {
    font-size: 12px;
    color: var(--muted);
    min-height: 18px;
    text-align: center;
    margin-top: 6px;
  }
</style>
</head>
<body>
<div class="broc-shell" id="app">
  <div class="empty-state">Rendering Sankey Cash Flow Map…</div>
</div>
${seedScript}
<script>
  function esc(s) {
    return String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }
  function fmt(v, sym) {
    return (sym || '€') + Math.round(Number(v) || 0).toLocaleString('en-IE');
  }

  window.__BROC_RENDER__ = function(data) {
    const s = data.sankey || data;
    if (!s || !Array.isArray(s.nodes) || !Array.isArray(s.links)) return;
    const sym = s.currencySymbol || '€';

    const W = 700;
    const H = 340;
    const padTop = 20;
    const padBot = 20;
    const availH = H - padTop - padBot;
    const nodeW = 16;
    const colX = { 0: 14, 1: 310, 2: 530 };

    const cols = { 0: [], 1: [], 2: [] };
    s.nodes.forEach(n => { if (cols[n.column]) cols[n.column].push({ ...n }); });

    const nodeGeom = {};
    [0, 1, 2].forEach(colIdx => {
      const list = cols[colIdx];
      if (!list.length) return;
      const gap = list.length > 1 ? Math.min(14, 70 / (list.length - 1)) : 0;
      const drawH = availH - gap * (list.length - 1);
      const colSum = list.reduce((acc, n) => acc + Math.max(n.amount, 1), 0);
      let yCursor = padTop;
      list.forEach(n => {
        const h = Math.max(10, (Math.max(n.amount, 1) / colSum) * drawH);
        nodeGeom[n.id] = { ...n, x: colX[colIdx], y: yCursor, h, outOffset: 0, inOffset: 0 };
        yCursor += h + gap;
      });
    });

    const pathsSvg = s.links.map(l => {
      const src = nodeGeom[l.source];
      const tgt = nodeGeom[l.target];
      if (!src || !tgt) return '';
      const srcTotal = s.links.filter(x => x.source === l.source).reduce((a, b) => a + b.amount, 0) || 1;
      const tgtTotal = s.links.filter(x => x.target === l.target).reduce((a, b) => a + b.amount, 0) || 1;
      const wSrc = Math.max(3, (l.amount / srcTotal) * src.h);
      const wTgt = Math.max(3, (l.amount / tgtTotal) * tgt.h);
      const thickness = (wSrc + wTgt) / 2;

      const y0 = src.y + src.outOffset + wSrc / 2;
      const y1 = tgt.y + tgt.inOffset + wTgt / 2;
      src.outOffset += wSrc;
      tgt.inOffset += wTgt;

      const x0 = src.x + nodeW;
      const x1 = tgt.x;
      const cx = (x0 + x1) / 2;
      const d = 'M ' + x0 + ' ' + y0 + ' C ' + cx + ' ' + y0 + ', ' + cx + ' ' + y1 + ', ' + x1 + ' ' + y1;
      const tip = esc(src.label + ' → ' + tgt.label + ': ' + l.formattedAmount + ' (' + tgt.pctOfFlow + '%)');
      return '<path class="sankey-link" d="'+d+'" stroke="'+esc(l.color)+'" stroke-width="'+thickness.toFixed(1)+'" data-tip="'+tip+'"/>';
    }).join('');

    const nodesSvg = Object.values(nodeGeom).map(n => {
      const isLeft = n.column === 0;
      const isMid = n.column === 1;
      const tx = isLeft ? n.x + nodeW + 7 : isMid ? n.x + nodeW / 2 : n.x + nodeW + 7;
      const anchor = isMid ? 'middle' : 'start';
      const ty = isMid ? Math.max(12, n.y - 7) : n.y + n.h / 2 + 4;
      return '<g>' +
        '<rect x="'+n.x+'" y="'+n.y+'" width="'+nodeW+'" height="'+n.h+'" rx="4" fill="'+esc(n.color)+'"/>' +
        '<text x="'+tx+'" y="'+ty+'" text-anchor="'+anchor+'" font-size="10.5" font-weight="700" fill="#0f172a">'+esc(n.label)+'</text>' +
        (!isMid ? '<text x="'+tx+'" y="'+(ty + 12)+'" text-anchor="'+anchor+'" font-size="9.5" font-weight="600" fill="#64748b">'+esc(n.formattedAmount)+'</text>' : '') +
      '</g>';
    }).join('');

    document.getElementById('app').innerHTML =
      '<div class="broc-header">' +
        '<div class="broc-brand"><img class="broc-avatar" src="${CLARA_AVATAR_DATA_URI}" alt="Clara" /><div>' +
          '<div class="broc-title">' + esc(s.title) + '</div>' +
          '<div class="broc-sub">' + esc(s.periodLabel) + ' · Normalized Monthly Cash Flow</div>' +
        '</div></div>' +
        '<span class="broc-pill">' + esc(s.savingsRatePct) + '% Savings Rate</span>' +
      '</div>' +
      '<div class="broc-body">' +
        '<div class="kpi-grid">' +
          '<div class="kpi-card"><div class="kpi-label">Monthly Inflow</div><div class="kpi-val">'+fmt(s.monthlyInflow, sym)+'/mo</div></div>' +
          '<div class="kpi-card"><div class="kpi-label">Monthly Outflow</div><div class="kpi-val">'+fmt(s.monthlyOutflow, sym)+'/mo</div></div>' +
          '<div class="kpi-card"><div class="kpi-label">Net Monthly Surplus</div><div class="kpi-val emerald">+'+fmt(s.monthlyNetSurplus, sym)+'/mo</div></div>' +
        '</div>' +
        '<div class="sankey-wrap">' +
          '<svg viewBox="0 0 '+W+' '+H+'" width="100%" style="display:block;">' + pathsSvg + nodesSvg + '</svg>' +
          '<div class="hover-banner" id="sankeyTip">Hover any ribbon to inspect monthly flow details</div>' +
        '</div>' +
      '</div>' +
      '${BROC_PLATFORM_WIDGET_FOOTER_HTML.replace(/'/g, "\\'")}';

    document.querySelectorAll('.sankey-link').forEach(el => {
      el.addEventListener('mouseenter', () => {
        document.getElementById('sankeyTip').textContent = el.getAttribute('data-tip') || '';
      });
    });
  };
</script>
<script>${DUAL_BRIDGE_SCRIPT}</script>
</body>
</html>`;
}

