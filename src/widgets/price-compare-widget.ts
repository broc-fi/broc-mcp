import { DUAL_BRIDGE_SCRIPT, SHARED_WIDGET_CSS, BROC_PLATFORM_WIDGET_FOOTER_HTML } from './bridge.js';
import { CLIVE_AVATAR_DATA_URI } from '../assets/avatars.js';

export const PRICE_COMPARE_WIDGET_URI = 'ui://broc/price-compare.html';

export function buildPriceCompareWidgetHtml(initialData?: unknown): string {
  const seedScript = initialData
    ? `<script>window.__BROC_INITIAL_DATA__ = ${JSON.stringify(initialData).replace(/</g, '\\u003c')};</script>`
    : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Broc — Irish Household Tariff Reference Benchmarks</title>
<style>
  ${SHARED_WIDGET_CSS}
  .offers { display: flex; flex-direction: column; gap: 10px; }
  .offer-card {
    border: 1px solid var(--border);
    border-radius: 13px;
    padding: 13px 15px;
    background: #fff;
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
    flex-wrap: wrap;
  }
  .offer-card.best {
    border: 2px solid var(--emerald);
    background: linear-gradient(90deg, #ecfdf5 0%, #ffffff 55%);
  }
  .offer-prov { font-size: 14.5px; font-weight: 800; color: var(--text); display: flex; align-items: center; gap: 8px; }
  .offer-plan { font-size: 12.5px; font-weight: 600; color: #334155; margin-top: 2px; }
  .offer-spec { font-size: 11.5px; color: var(--muted); margin-top: 4px; }
  .offer-right { text-align: right; min-width: 140px; }
  .offer-price { font-size: 16px; font-weight: 800; color: var(--text); }
  .offer-save { font-size: 12px; font-weight: 700; color: var(--emerald-dark); margin-top: 2px; }
  .offer-post { font-size: 11px; color: var(--amber); margin-top: 2px; }
  .offer-term {
    display: inline-block;
    margin-top: 6px;
    padding: 3px 9px;
    border-radius: 999px;
    font-size: 11px;
    font-weight: 600;
    background: #f1f5f9;
    color: #475569;
  }
  .tips-box {
    background: #f8fafc;
    border: 1px solid var(--border);
    border-radius: 12px;
    padding: 12px 14px;
    font-size: 12px;
    color: #334155;
  }
  .tips-box ul { padding-left: 18px; margin-top: 6px; display: flex; flex-direction: column; gap: 4px; }
  .disclaimer-note {
    font-size: 11px;
    line-height: 1.45;
    color: #64748b;
    border-top: 1px dashed var(--border);
    padding-top: 10px;
    margin-top: 4px;
  }
</style>
</head>
<body>
<div class="broc-shell" id="app">
  <div class="empty-state">Loading Irish reference tariff benchmarks…</div>
</div>
${seedScript}
<script>
  function esc(s) {
    return String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }

  window.__BROC_RENDER__ = function(data) {
    const c = data.comparison || data;
    if (!c || !Array.isArray(c.offers)) return;
    const isSavings = c.resolvedCategory === 'savings';
    const badgeLabel = isSavings ? 'HIGHEST NET REFERENCE' : 'LOWEST REFERENCE COST';
    const periodLabel = c.referenceCatalogPeriod || 'Q4 2026 Indicative Irish Reference Schedule';
    const disclaimerText = c.disclaimer || 'Indicative Irish market reference benchmarks (CRU, ComReg, CCPC, HIA). Informational only — not live binding quotes or regulated financial/insurance advice.';

    const offersHtml = c.offers.map(o => {
      const saveTxt = (o.estimatedAnnualSavingsEur || 0) > 0
        ? (isSavings ? '+€' + o.estimatedAnnualSavingsEur + '/yr indicative diff' : 'Est. €' + o.estimatedAnnualSavingsEur + '/yr vs baseline')
        : '';
      const termTxt = isSavings
        ? (o.contractMonths > 0 ? o.contractMonths + '-mo fixed term' : 'Instant access')
        : (o.contractMonths <= 1 ? '30-day rolling' : o.contractMonths + '-mo term');
      return '<div class="offer-card' + (o.isBestDeal ? ' best' : '') + '">' +
        '<div style="flex:1;min-width:220px;">' +
          '<div class="offer-prov">' + esc(o.provider) +
            (o.isBestDeal ? '<span class="badge badge-good">' + badgeLabel + '</span>' : '') +
          '</div>' +
          '<div class="offer-plan">' + esc(o.planName) + ' · ' + esc(o.keyBenefit) + '</div>' +
          '<div class="offer-spec">' + esc(o.specs) + '</div>' +
        '</div>' +
        '<div class="offer-right">' +
          '<div class="offer-price">' + esc(o.priceDisplay) + '</div>' +
          (saveTxt ? '<div class="offer-save">' + esc(saveTxt) + '</div>' : '') +
          (o.postContractPriceStr ? '<div class="offer-post">' + esc(o.postContractPriceStr) + '</div>' : '') +
          (o.balanceCapNote ? '<div class="offer-post">' + esc(o.balanceCapNote) + '</div>' : '') +
          '<span class="offer-term">' + esc(termTxt) + '</span>' +
        '</div>' +
      '</div>';
    }).join('');

    const tipsHtml = (c.switchingTips || []).map(t => '<li>' + esc(t) + '</li>').join('');

    document.getElementById('app').innerHTML =
      '<div class="broc-header">' +
        '<div class="broc-brand"><img class="broc-avatar clive" src="${CLIVE_AVATAR_DATA_URI}" alt="Clive" /><div>' +
          '<div class="broc-title">' + esc(c.categoryLabel) + '</div>' +
          '<div class="broc-sub">' + esc(periodLabel) + ' · Lowest: ' + esc(c.topPick) + '</div>' +
        '</div></div>' +
        '<span class="broc-pill">' + (isSavings ? '+€' : '~€') + esc(c.estimatedAnnualSavingsEur) + '/yr diff</span>' +
      '</div>' +
      '<div class="broc-body">' +
        '<div style="font-size:13px;color:#334155;">' + esc(c.topPickRationale) + '</div>' +
        '<div class="offers">' + offersHtml + '</div>' +
        (tipsHtml ? '<div class="tips-box"><strong>Irish Switching &amp; Verification Checklist</strong><ul>' + tipsHtml + '</ul></div>' : '') +
        '<div class="disclaimer-note">' + esc(disclaimerText) + '</div>' +
      '</div>' +
      '${BROC_PLATFORM_WIDGET_FOOTER_HTML.replace(/'/g, "\\'")}';
  };
</script>
<script>${DUAL_BRIDGE_SCRIPT}</script>
</body>
</html>`;
}
