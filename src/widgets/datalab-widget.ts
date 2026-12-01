import { DUAL_BRIDGE_SCRIPT, SHARED_WIDGET_CSS, BROC_PLATFORM_WIDGET_FOOTER_HTML } from './bridge.js';
import { CLARA_AVATAR_DATA_URI, CLIVE_AVATAR_DATA_URI } from '../assets/avatars.js';

export const DATALAB_WIDGET_URI = 'ui://broc/datalab-explorer.html';
export const SKYBRIDGE_DATALAB_URI = 'ui://broc-skybridge/datalab-explorer.html';

export function buildDataLabWidgetHtml(initialData?: unknown): string {
  const seedScript = initialData
    ? `<script>window.__BROC_INITIAL_DATA__ = ${JSON.stringify(initialData).replace(/</g, '\\u003c')};</script>`
    : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Broc Data Lab — Official Irish Financial Benchmarks</title>
<style>
  ${SHARED_WIDGET_CSS}
  .dl-bars { display: flex; flex-direction: column; gap: 10px; background: #fff; border: 1px solid var(--border); border-radius: 12px; padding: 12px 14px; }
  .dl-bar-head { display: flex; justify-content: space-between; font-size: 12.5px; font-weight: 700; margin-bottom: 4px; gap: 8px; }
  .dl-bar-track { height: 10px; background: #e2e8f0; border-radius: 999px; overflow: hidden; }
  .dl-bar-fill { height: 100%; border-radius: 999px; }
  .dl-bar-sub { font-size: 11px; color: var(--muted); margin-top: 3px; }
  .dl-table-wrap { overflow-x: auto; border: 1px solid var(--border); border-radius: 12px; background: #fff; }
  .dl-table { width: 100%; border-collapse: collapse; font-size: 12px; }
  .dl-table th { text-align: left; padding: 9px 10px; background: #f8fafc; color: var(--muted); font-size: 11px; text-transform: uppercase; letter-spacing: 0.03em; border-bottom: 1px solid var(--border); white-space: nowrap; }
  .dl-table td { padding: 8px 10px; border-bottom: 1px solid #f1f5f9; color: var(--text); }
  .dl-table tr:last-child td { border-bottom: none; }
  .dl-table tr.hl td { background: #ecfdf5; font-weight: 700; }
  .dl-tip { background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 12px; padding: 10px 13px; font-size: 12px; color: #064e3b; display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; }
  .dl-open-btn { display: inline-flex; align-items: center; gap: 5px; padding: 6px 12px; border-radius: 999px; background: #059669; color: #fff; text-decoration: none; font-size: 11.5px; font-weight: 700; white-space: nowrap; cursor: pointer; }
  .dl-open-btn:hover { background: #047857; }
  .dl-sources { font-size: 11px; color: var(--muted); }
  .kpi-val.amber { color: var(--amber); }
  .kpi-val.danger { color: var(--danger); }
</style>
</head>
<body>
<div class="broc-shell" id="app">
  <div class="empty-state">Loading Broc Data Lab Irish benchmarks…</div>
</div>
${seedScript}
<script>
  function esc(s) {
    return String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }

  window.__BROC_RENDER__ = function(data) {
    const w = data.widget || data;
    if (!w || !w.title) return;
    const isClive = w.agent === 'clive';
    const avatarSrc = isClive ? '${CLIVE_AVATAR_DATA_URI}' : '${CLARA_AVATAR_DATA_URI}';

    const kpisHtml = (w.kpis || []).map(k =>
      '<div class="kpi-card">' +
        '<div class="kpi-label">' + esc(k.label) + '</div>' +
        '<div class="kpi-val ' + esc(k.tone || '') + '">' + esc(k.value) + '</div>' +
        (k.sub ? '<div style="font-size:11px;color:var(--muted);margin-top:2px;">' + esc(k.sub) + '</div>' : '') +
      '</div>'
    ).join('');

    const barsHtml = Array.isArray(w.bars) && w.bars.length > 0
      ? '<div class="dl-bars">' + w.bars.map(b =>
          '<div>' +
            '<div class="dl-bar-head"><span>' + esc(b.label) + '</span><span>' + esc(b.valueText) + '</span></div>' +
            '<div class="dl-bar-track"><div class="dl-bar-fill" style="width:' + Math.max(3, Math.min(100, Number(b.pct) || 5)) + '%;background:' + esc(b.color || '#10b981') + '"></div></div>' +
            (b.sub ? '<div class="dl-bar-sub">' + esc(b.sub) + '</div>' : '') +
          '</div>'
        ).join('') + '</div>'
      : '';

    const thHtml = (w.tableHeaders || []).map(h => '<th>' + esc(h) + '</th>').join('');
    const trHtml = (w.tableRows || []).map(r =>
      '<tr class="' + (r.highlight ? 'hl' : '') + '">' +
        (r.cells || []).map((c, idx) => '<td' + (idx === 0 ? ' style="font-weight:700;"' : '') + '>' + esc(c) + '</td>').join('') +
      '</tr>'
    ).join('');

    const sourcesTxt = Array.isArray(w.dataSources) ? w.dataSources.join(' · ') : '';

    document.getElementById('app').innerHTML =
      '<div class="broc-header">' +
        '<div class="broc-brand"><img class="broc-avatar' + (isClive ? ' clive' : '') + '" src="' + avatarSrc + '" alt="Agent" /><div>' +
          '<div class="broc-title">' + esc(w.title) + '</div>' +
          '<div class="broc-sub">' + esc(w.subtitle) + '</div>' +
        '</div></div>' +
        '<span class="broc-pill">' + esc(w.pillText) + '</span>' +
      '</div>' +
      '<div class="broc-body">' +
        '<div class="kpi-grid">' + kpisHtml + '</div>' +
        barsHtml +
        (trHtml ? '<div class="dl-table-wrap"><table class="dl-table"><thead><tr>' + thHtml + '</tr></thead><tbody>' + trHtml + '</tbody></table></div>' : '') +
        '<div class="dl-tip">' +
          '<div style="flex:1;min-width:200px;"><strong>' + (isClive ? 'Clive' : 'Clara') + ' Tip:</strong> ' + esc(w.agentTip) + '</div>' +
          (w.interactiveUrl ? '<a class="dl-open-btn" href="' + esc(w.interactiveUrl) + '" target="_blank" rel="noopener noreferrer">' + esc(w.interactiveCtaLabel || 'Open in Data Lab ↗') + '</a>' : '') +
        '</div>' +
        (sourcesTxt ? '<div class="dl-sources">Official Benchmarks: ' + esc(sourcesTxt) + '</div>' : '') +
      '</div>' +
      '${BROC_PLATFORM_WIDGET_FOOTER_HTML.replace(/'/g, "\\'")}';
  };
</script>
<script>${DUAL_BRIDGE_SCRIPT}</script>
</body>
</html>`;
}

