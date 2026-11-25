/**
 * Shared zero-dependency dual-protocol bridge for MCP Apps (Claude, VS Code, Goose)
 * AND OpenAI Apps SDK (ChatGPT `window.openai`).
 */
export const DUAL_BRIDGE_SCRIPT = `
(function() {
  let rendered = false;
  let initReqId = 1;
  let nextRpcId = 100;
  const pendingOpenLinks = new Map();

  function notifyHeight() {
    const h = Math.ceil(document.documentElement.scrollHeight || document.body.scrollHeight || 480);
    try {
      if (window.openai && typeof window.openai.notifyIntrinsicHeight === 'function') {
        window.openai.notifyIntrinsicHeight(h);
      }
    } catch (_) {}
    try {
      window.parent.postMessage({
        jsonrpc: '2.0',
        method: 'ui/notifications/size-changed',
        params: { height: h }
      }, '*');
    } catch (_) {}
  }

  function showLinkFallbackToast(url) {
    let toast = document.getElementById('broc-link-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'broc-link-toast';
      toast.style.cssText = 'position:fixed;bottom:12px;left:50%;transform:translateX(-50%);background:#0f172a;color:#fff;padding:8px 14px;border-radius:999px;font-size:12px;font-weight:600;box-shadow:0 6px 20px rgba(0,0,0,0.22);z-index:9999;white-space:nowrap;';
      document.body.appendChild(toast);
    }
    let copied = false;
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        navigator.clipboard.writeText(url).catch(function() {});
        copied = true;
      }
    } catch (_) {}
    toast.textContent = copied ? 'Link copied: ' + url : 'Visit: ' + url;
    toast.style.display = 'block';
    clearTimeout(toast.__hideTimer);
    toast.__hideTimer = setTimeout(function() { toast.style.display = 'none'; }, 4000);
  }

  function openExternalUrl(url, ev) {
    if (!url || !/^https?:\\/\\//i.test(url)) return;
    const inIframe = (function() {
      try { return window.self !== window.top; } catch (_) { return true; }
    })();
    if (!inIframe) return; // Top-level browser preview: let native <a target="_blank"> work

    if (ev && typeof ev.preventDefault === 'function') {
      ev.preventDefault();
    }

    // 1. OpenAI Apps SDK (ChatGPT window.openai.openExternal)
    try {
      if (window.openai && typeof window.openai.openExternal === 'function') {
        window.openai.openExternal({ href: url });
        return;
      }
    } catch (_) {}

    // 2. Official MCP Apps JSON-RPC 2.0 request (Claude, ChatGPT MCP Apps, VS Code, Goose)
    const rpcId = ++nextRpcId;
    let settled = false;
    const fallbackTimer = setTimeout(function() {
      if (settled) return;
      pendingOpenLinks.delete(rpcId);
      // Try window.open in case sandbox includes allow-popups; otherwise show clipboard fallback
      let win = null;
      try { win = window.open(url, '_blank', 'noopener,noreferrer'); } catch (_) {}
      if (!win) showLinkFallbackToast(url);
    }, 900);

    pendingOpenLinks.set(rpcId, function(isErr) {
      settled = true;
      clearTimeout(fallbackTimer);
      pendingOpenLinks.delete(rpcId);
      if (isErr) showLinkFallbackToast(url);
    });

    try {
      window.parent.postMessage({
        jsonrpc: '2.0',
        id: rpcId,
        method: 'ui/open-link',
        params: { url: url }
      }, '*');
    } catch (_) {
      clearTimeout(fallbackTimer);
      pendingOpenLinks.delete(rpcId);
      showLinkFallbackToast(url);
    }
  }

  window.__BROC_OPEN_LINK__ = openExternalUrl;

  function deliverData(payload) {
    if (!payload || typeof payload !== 'object') return;
    rendered = true;
    if (typeof window.__BROC_RENDER__ === 'function') {
      window.__BROC_RENDER__(payload);
      requestAnimationFrame(notifyHeight);
      setTimeout(notifyHeight, 120);
    }
  }

  // 1. Check OpenAI Apps SDK immediate injection
  if (window.openai && window.openai.toolOutput) {
    window.addEventListener('DOMContentLoaded', () => deliverData(window.openai.toolOutput));
  }

  // 2. Listen for OpenAI Apps SDK async event
  window.addEventListener('openai:set_globals', (ev) => {
    const out = (ev && ev.detail && ev.detail.globals && ev.detail.globals.toolOutput) || (window.openai && window.openai.toolOutput);
    if (out) deliverData(out);
  });

  // 3. Listen for standard MCP Apps JSON-RPC postMessage notifications
  window.addEventListener('message', (event) => {
    const msg = event.data;
    if (!msg || typeof msg !== 'object') return;

    // Handle ui/open-link responses from MCP Apps host
    if (msg.jsonrpc === '2.0' && msg.id && pendingOpenLinks.has(msg.id)) {
      const cb = pendingOpenLinks.get(msg.id);
      const isErr = Boolean(msg.error || (msg.result && msg.result.isError));
      cb(isErr);
      return;
    }

    // Reply to ui/initialize -> send ui/notifications/initialized
    if (msg.jsonrpc === '2.0' && msg.id === initReqId && msg.result) {
      try {
        window.parent.postMessage({
          jsonrpc: '2.0',
          method: 'ui/notifications/initialized',
          params: {}
        }, '*');
      } catch (_) {}
      return;
    }

    if (msg.jsonrpc === '2.0' && msg.method === 'ui/notifications/tool-result') {
      const p = msg.params || {};
      if (p.structuredContent) {
        deliverData(p.structuredContent);
        return;
      }
      if (p.result && p.result.structuredContent) {
        deliverData(p.result.structuredContent);
        return;
      }
      const contentArr = p.content || (p.result && p.result.content);
      if (Array.isArray(contentArr)) {
        for (const item of contentArr) {
          if (item && item.type === 'text' && typeof item.text === 'string') {
            try {
              const parsed = JSON.parse(item.text);
              if (parsed && typeof parsed === 'object') {
                deliverData(parsed);
                return;
              }
            } catch (_) {}
          }
        }
      }
    }
  });

  // 4. Initiate MCP Apps handshake on load + ResizeObserver
  window.addEventListener('DOMContentLoaded', () => {
    if (window.__BROC_INITIAL_DATA__ && !rendered) {
      deliverData(window.__BROC_INITIAL_DATA__);
    }
    try {
      window.parent.postMessage({
        jsonrpc: '2.0',
        id: initReqId,
        method: 'ui/initialize',
        params: {
          protocolVersion: '2025-06-18',
          appInfo: { name: 'broc-financial-ui', version: '1.0.0' },
          appCapabilities: {}
        }
      }, '*');
    } catch (_) {}

    // Delegate external <a href="https://..."> clicks through MCP Apps ui/open-link & OpenAI openExternal
    document.addEventListener('click', (ev) => {
      const anchor = ev.target && typeof ev.target.closest === 'function' ? ev.target.closest('a[href]') : null;
      if (!anchor) return;
      const href = anchor.getAttribute('href');
      if (href && /^https?:\\/\\//i.test(href)) {
        openExternalUrl(href, ev);
      }
    });

    if (typeof ResizeObserver !== 'undefined') {
      new ResizeObserver(() => notifyHeight()).observe(document.body);
    }
  });
})();
`;

export const SHARED_WIDGET_CSS = `
  :root {
    --bg: #f8fafc;
    --surface: #ffffff;
    --border: #e2e8f0;
    --text: #0f172a;
    --muted: #64748b;
    --emerald: #10b981;
    --emerald-dark: #059669;
    --emerald-soft: #ecfdf5;
    --amber: #d97706;
    --amber-soft: #fffbeb;
    --blue: #0284c7;
    --blue-soft: #f0f9ff;
    --danger: #dc2626;
    --radius: 14px;
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: -apple-system, BlinkMacSystemFont, 'Inter', 'Segoe UI', Roboto, sans-serif;
    background: var(--bg);
    color: var(--text);
    padding: 14px;
    line-height: 1.45;
    -webkit-font-smoothing: antialiased;
  }
  .broc-shell {
    max-width: 760px;
    margin: 0 auto;
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 18px;
    box-shadow: 0 6px 24px rgba(15, 23, 42, 0.05);
    overflow: hidden;
  }
  .broc-header {
    padding: 16px 18px;
    background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%);
    color: #ffffff;
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: 10px;
  }
  .broc-brand {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .broc-avatar {
    width: 36px;
    height: 36px;
    border-radius: 50%;
    object-fit: cover;
    border: 2px solid rgba(52, 211, 153, 0.55);
    background: var(--emerald);
    flex-shrink: 0;
  }
  .broc-avatar.clive {
    border-color: rgba(56, 189, 248, 0.65);
  }
  .broc-title { font-size: 15px; font-weight: 700; letter-spacing: -0.01em; }
  .broc-sub { font-size: 12px; color: #94a3b8; }
  .broc-pill {
    padding: 5px 11px;
    border-radius: 999px;
    font-size: 12px;
    font-weight: 700;
    background: rgba(16, 185, 129, 0.18);
    color: #34d399;
    border: 1px solid rgba(52, 211, 153, 0.35);
  }
  .broc-body { padding: 16px 18px; display: flex; flex-direction: column; gap: 16px; }
  .kpi-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
    gap: 10px;
  }
  .kpi-card {
    background: #f8fafc;
    border: 1px solid var(--border);
    border-radius: 12px;
    padding: 11px 13px;
  }
  .kpi-label { font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.04em; color: var(--muted); }
  .kpi-val { font-size: 18px; font-weight: 800; margin-top: 3px; color: var(--text); }
  .kpi-val.emerald { color: var(--emerald-dark); }
  .section-title {
    font-size: 12px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--muted);
    margin-bottom: 8px;
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
  .badge {
    display: inline-flex;
    align-items: center;
    padding: 2px 8px;
    border-radius: 999px;
    font-size: 11px;
    font-weight: 700;
  }
  .badge-good { background: var(--emerald-soft); color: var(--emerald-dark); }
  .badge-warn { background: var(--amber-soft); color: var(--amber); }
  .badge-blue { background: var(--blue-soft); color: var(--blue); }
  .scope-banner {
    background: #fffbeb;
    border: 1px solid #fde68a;
    border-radius: 10px;
    padding: 9px 12px;
    font-size: 11.5px;
    color: #92400e;
  }
  .broc-platform-card {
    border-top: 1px solid var(--border);
    background: linear-gradient(180deg, #f8fafc 0%, #f1f5f9 100%);
    padding: 14px 18px;
    font-size: 12px;
    color: #334155;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .broc-platform-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
    font-weight: 800;
    color: var(--text);
    font-size: 12.5px;
  }
  .broc-platform-pillars {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
    gap: 8px;
    font-size: 11.5px;
  }
  .broc-pillar-box {
    background: #ffffff;
    border: 1px solid var(--border);
    border-radius: 10px;
    padding: 8px 10px;
  }
  .broc-cta-link {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 5px 11px;
    border-radius: 999px;
    background: #0f172a;
    color: #ffffff;
    text-decoration: none;
    font-size: 11.5px;
    font-weight: 700;
    cursor: pointer;
    transition: background 0.15s ease, transform 0.1s ease;
  }
  .broc-cta-link:hover {
    background: #059669;
  }
  .broc-cta-link:active {
    transform: scale(0.98);
  }
  .empty-state { padding: 28px; text-align: center; color: var(--muted); font-size: 13px; }
`;

export const BROC_PLATFORM_WIDGET_FOOTER_HTML =
  '<div class="broc-platform-card">' +
    '<div class="broc-platform-head">' +
      '<span>Broc — Where financial noise becomes peace (broc.fi)</span>' +
      '<a class="broc-cta-link" href="https://app.broc.fi/signup?utm_source=broc_mcp&utm_medium=mcp_widget&utm_campaign=explore_full_app&source=broc_mcp_widget" target="_blank" rel="noopener noreferrer">Explore Full App (Free €0/wk) ↗</a>' +
    '</div>' +
    '<div class="broc-platform-pillars">' +
      '<div class="broc-pillar-box"><strong>Live Open Banking (Clara)</strong><br/>60s read-only Yapily sync (€1.15/wk) or Free €0/wk CSV &amp; Receipt/Irish Tax Relief Vault.</div>' +
      '<div class="broc-pillar-box"><strong>Assisted Switching &amp; Tenders (Clive)</strong><br/>Year-round contract expiry tracking, Assisted Cancelling &amp; AI Consumer Tenders — 100% 1-tap approval gated.</div>' +
    '</div>' +
  '</div>';

