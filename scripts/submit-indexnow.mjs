#!/usr/bin/env node
/**
 * Submits all URLs from broc.fi/sitemap.xml and mcp.broc.fi/sitemap.xml to IndexNow
 * (syndicating immediately to Bing / Microsoft Copilot, ChatGPT Search, Duck.ai, Naver, Seznam & Yep).
 */

const INDEXNOW_KEY = (process.env.BROC_INDEXNOW_KEY || 'b7c94e2f8a1d406cb53e92a7f108d4e6').trim();
const INDEXNOW_ENDPOINT = 'https://api.indexnow.org/IndexNow';

const TARGETS = [
  {
    host: 'broc.fi',
    sitemapUrl: 'https://broc.fi/sitemap.xml',
    keyLocation: `https://broc.fi/${INDEXNOW_KEY}.txt`
  },
  {
    host: 'mcp.broc.fi',
    sitemapUrl: 'https://mcp.broc.fi/sitemap.xml',
    keyLocation: `https://mcp.broc.fi/${INDEXNOW_KEY}.txt`
  }
];

function extractLocUrls(xml, expectedHost) {
  const matches = [...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/gi)];
  const urls = new Set();
  for (const m of matches) {
    try {
      const parsed = new URL(m[1]);
      if (parsed.hostname === expectedHost) {
        urls.add(parsed.toString());
      }
    } catch {
      // ignore invalid URL
    }
  }
  return [...urls];
}

let anyFailure = false;

for (const target of TARGETS) {
  console.log(`\n─── IndexNow: ${target.host} ───`);
  const keyCheck = await fetch(target.keyLocation);
  if (!keyCheck.ok) {
    console.warn(
      `  [skip] Key file ${target.keyLocation} returned HTTP ${keyCheck.status} (deploy latest revision first, then re-run).`
    );
    continue;
  }
  const keyBody = (await keyCheck.text()).trim();
  if (keyBody !== INDEXNOW_KEY) {
    console.warn(`  [skip] Key mismatch at ${target.keyLocation} (got "${keyBody.slice(0, 40)}").`);
    continue;
  }

  const smRes = await fetch(target.sitemapUrl);
  if (!smRes.ok) {
    console.error(`  [error] Failed to fetch ${target.sitemapUrl}: HTTP ${smRes.status}`);
    anyFailure = true;
    continue;
  }
  const xml = await smRes.text();
  const urlList = extractLocUrls(xml, target.host);
  console.log(`  Found ${urlList.length} canonical URLs in ${target.sitemapUrl}`);

  const res = await fetch(INDEXNOW_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({
      host: target.host,
      key: INDEXNOW_KEY,
      keyLocation: target.keyLocation,
      urlList
    })
  });

  if (res.status === 200 || res.status === 202) {
    console.log(`  ✓ IndexNow accepted ${urlList.length} URLs for ${target.host} (HTTP ${res.status})`);
  } else {
    const errText = await res.text().catch(() => '');
    console.error(`  ✗ IndexNow returned HTTP ${res.status} for ${target.host}: ${errText}`);
    anyFailure = true;
  }
}

if (anyFailure) {
  process.exit(1);
}
