export interface BrocBlogPost {
  slug: string;
  title: string;
  link: string;
  tag: string;
  tagColor: 'gold' | 'blue' | 'green';
  snippet: string;
  readTime: string;
  publishedAt: string;
  author: string;
  content: string;
}

const BUILTIN_BLOG_POSTS: BrocBlogPost[] = [
  {
    slug: 'why-youre-paying-a-loyalty-penalty-on-broadband-and-energy',
    title: "Why You're Paying a Loyalty Penalty on Broadband & Energy",
    link: 'https://blog.broc.fi/why-youre-paying-a-loyalty-penalty-on-broadband-and-energy',
    tag: 'Consumer Rights',
    tagColor: 'gold',
    snippet: 'Out-of-contract rates cost average Irish households over €1,200 every year. Here is how consumer switching and agentic price auditing change the game.',
    readTime: '5 min read',
    publishedAt: '2026-09-18',
    author: 'Broc Editorial Team',
    content: `# Why You're Paying a Loyalty Penalty on Broadband & Energy

Across Ireland, the most expensive financial habit isn't takeaway coffee — it's staying loyal to utility, broadband, and insurance providers once your introductory 12-month contract expires.

## The €1,200+ Out-of-Contract Trap
According to Commission for Regulation of Utilities (CRU) and ComReg market figures, households that roll onto standard variable electricity, gas, and fibre broadband tariffs routinely overpay by **€1,100 to €1,500 per year** compared to new-customer acquisition deals:
- **Electricity & Dual-Fuel Energy**: Introductory discounts of 25%–34% vanish on day 366, jumping unit rates from ~24c–26c/kWh to 35c+/kWh. On a typical 4,200 kWh Irish home, that adds **€420–€580/year** overnight.
- **FTTH Fibre Broadband**: Promotional €30–€35/mo 500Mb–1Gb plans step up to €60–€75/mo post-contract — an extra **€360–€480/year** for the exact same fibre line (SIRO, NBI, or open eir).
- **Mobile SIM-Only**: Legacy €35–€45/mo plans persist when SIM-only 5G plans on identical networks (GoMo, 48, Clear Mobile) cost €12.99–€14.99/mo.

## Why Consumers Don't Switch
Providers rely on "administrative friction": obscured contract end dates, confusing standing charges, and multi-step phone retention queues.

## How Clara & Clive Fix It
1. **Clara** spots recurring utility & telecom direct debits in your bank CSV or Open Banking feed and flags any bill sitting above Irish market benchmarks.
2. **Clive** compares live Irish tariffs across Digiweb, Pure Telecom, Sky, Vodafone, Yuno Energy, Bord Gáis Energy, Electric Ireland, Energia, and SSE Airtricity — calculating your exact annual euro savings before you switch.`
  },
  {
    slug: 'how-clive-and-clara-work-together-to-protect-your-wallet',
    title: 'How Clive & Clara Work Together to Protect Your Wallet',
    link: 'https://blog.broc.fi/how-clive-and-clara-work-together-to-protect-your-wallet',
    tag: 'AI Architecture',
    tagColor: 'blue',
    snippet: 'A deep dive into how multi-agent AI pairs strategic market negotiation with real-time cash flow analytics.',
    readTime: '4 min read',
    publishedAt: '2026-09-29',
    author: 'Ruairí Hickson & Stephen Flanagan',
    content: `# How Clive & Clara Work Together to Protect Your Wallet

Most personal finance apps stop at showing you a pie chart of money you've already spent. At Broc, we separated personal finance into two distinct disciplines — **quantitative analysis** and **real-world execution** — embodied by two specialised AI agents.

## Clara: Precision Financial Analysis
Clara is your Personal Financial Analyst. When you upload a bank CSV (Revolut, AIB, Bank of Ireland, PTSB, N26, Bunq, or Monzo) or connect via Open Banking:
- **Own-Account & Reimbursed Noise Stripping**: Clara automatically strips internal pocket/vault transfers, FX exchanges, same-day bank fee waivers, and split-bill reimbursements so your monthly spending baseline reflects *true* net consumption.
- **Sankey Cash Flow Mapping**: Maps every euro from salary and inflows down into Needs, Wants, and Savings.
- **Subscription & Tier-Cliff Detection**: Identifies overlapping video/audio streaming services and flags savings balances earning sub-tier AER rates above bank balance caps.

## Clive: Actionable Market Strategy
Once Clara establishes verified baselines, Clive steps in:
- **Help Me Shop**: Benchmarks your actual current bills against live Irish broadband, energy, mobile, and high-yield deposit rates.
- **Guardrails & Assisted Cancelling**: Recommends realistic category guardrails (like trimming a 22% dining spike without unrealistic austerity) and prepares switches for 1-tap approval.
- **Human-in-the-Loop Control**: Nothing ever happens without your explicit confirmation.`
  },
  {
    slug: 'the-2026-guide-to-automated-utility-switching-in-ireland',
    title: 'The 2026 Guide to Automated Utility Switching in Ireland',
    link: 'https://blog.broc.fi/the-2026-guide-to-automated-utility-switching-in-ireland',
    tag: 'Energy Savings',
    tagColor: 'green',
    snippet: 'Everything you need to know about MPRN/GPRN switching, smart meter Day/Night/Peak tariffs, green energy, and locking in 12-month discounts.',
    readTime: '6 min read',
    publishedAt: '2026-10-08',
    author: 'Broc Editorial Team',
    content: `# The 2026 Guide to Automated Utility Switching in Ireland

Switching electricity or gas supplier in Ireland requires **zero rewiring, zero engineer visits, and zero interruption to supply**. ESB Networks maintains all electricity lines and Gas Networks Ireland maintains all gas pipes regardless of who bills you.

## What You Need to Switch in 5 Minutes
1. **MPRN (11-digit Meter Point Reference Number)** for electricity, or **GPRN (7-digit Gas Point Reference Number)** for gas.
2. **Current meter reading** (or automatic half-hourly smart meter profile).
3. **Nightsaver / Smart Meter check**: Know whether you have a standard 24-hour tariff, a Day/Night meter, or an activated Smart Tariff (Day / Night / Peak 5pm–7pm + EV boost window 2am–5am).

## Key Rules Irish Households Miss
- **Standing Charges Matter**: Low unit-rate headlines sometimes hide €300+/year rural standing charges. Always compare **total estimated annual cost** (Unit Rate × kWh + Standing Charge + PSO Levy + 9% VAT).
- **Smart Meter Caution**: Once you move onto a time-of-use Smart Tariff, you generally cannot revert to a legacy non-smart 24hr meter structure — though many suppliers offer flat "Smart 24-hour" plans if your household uses heavy power between 5pm and 7pm.
- **Check Contract End Dates**: Mark day 355 in your calendar (or let Clive track it automatically) to avoid early-exit fees (typically €50 per fuel) while never paying a single month of standard variable loyalty rates.`
  },
  {
    slug: 'budgeting-apps-tell-you-what-you-spent-ai-copilots-fix-it',
    title: 'Budgeting Apps Tell You What You Spent. AI Co-Pilots Fix It.',
    link: 'https://blog.broc.fi/budgeting-apps-tell-you-what-you-spent-ai-copilots-fix-it',
    tag: 'Productivity',
    tagColor: 'gold',
    snippet: 'Why passive transaction tracking fails, how to fix idle Irish bank deposits earning 0.01% AER, and why proactive AI co-pilots win.',
    readTime: '4 min read',
    publishedAt: '2026-10-21',
    author: 'Barry Hanley',
    content: `# Budgeting Apps Tell You What You Spent. AI Co-Pilots Fix It.

Over €150 billion of Irish household deposits sit in overnight or current accounts earning between **0.00% and 0.25% gross AER**. Meanwhile, ECB-linked instant-access accounts and EU deposit platforms pay **2.75%–3.50% gross AER** (even after 33% Irish DIRT, that is ~1.85%–2.35% net return).

## Three Quiet Leaks in Irish Bank Statements
When households run Broc's instant CSV audit, three patterns show up in over 70% of statements:
1. **Idle Current Account Buffers**: Keeping €6,000–€15,000 in a 0% current account "just in case" instead of sweeping excess above 1.2× monthly outflows into an instant-access pot — costing **€180–€450/year**.
2. **Tiered Savings Cliffs**: Dedicated Irish "Regular Saver" accounts advertise 3.00% AER on the first €5,000–€12,000, then silently drop to **0.10%–0.25% AER** on every euro above the cap.
3. **Stacked Digital Subscriptions**: Paying individually for Spotify + Apple Music/iCloud + Netflix + Disney+ + Amazon Prime instead of pruning unused overlaps or using Duo/Family plans — leaking **€300–€540/year**.

Broc turns those diagnostics directly into side-by-side price comparisons and one-tap action plans.`
  }
];

let cachedLivePosts: { fetchedAt: number; source: string; posts: BrocBlogPost[] } | null = null;
const CACHE_TTL_MS = 5 * 60 * 1000;

function slugifyTitle(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

function stripHtmlTags(raw: string): string {
  return raw
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&euro;/g, '€')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

async function fetchRssPosts(timeoutMs = 2500): Promise<BrocBlogPost[] | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch('https://blog.broc.fi/rss/', {
      signal: controller.signal,
      headers: { Accept: 'application/rss+xml, application/xml, text/xml' }
    });
    if (!res.ok) return null;
    const xml = await res.text();
    const itemMatches = xml.match(/<item>[\s\S]*?<\/item>/gi) || [];
    const parsed: BrocBlogPost[] = [];

    for (const itemXml of itemMatches.slice(0, 12)) {
      const titleMatch = itemXml.match(/<title><!\[CDATA\[([\s\S]*?)\]\]><\/title>/i) || itemXml.match(/<title>([\s\S]*?)<\/title>/i);
      const linkMatch = itemXml.match(/<link>([\s\S]*?)<\/link>/i);
      const descMatch = itemXml.match(/<description><!\[CDATA\[([\s\S]*?)\]\]><\/description>/i) || itemXml.match(/<description>([\s\S]*?)<\/description>/i);
      const contentMatch = itemXml.match(/<content:encoded><!\[CDATA\[([\s\S]*?)\]\]><\/content:encoded>/i);
      const catMatch = itemXml.match(/<category><!\[CDATA\[([\s\S]*?)\]\]><\/category>/i) || itemXml.match(/<category>([\s\S]*?)<\/category>/i);
      const pubDateMatch = itemXml.match(/<pubDate>([\s\S]*?)<\/pubDate>/i);

      if (titleMatch && linkMatch) {
        const title = stripHtmlTags(titleMatch[1]);
        const link = linkMatch[1].trim();
        const urlSlug = link.replace(/\/+$/, '').split('/').pop() || slugifyTitle(title);
        const cleanDesc = descMatch ? stripHtmlTags(descMatch[1]) : 'Read the full article on the Broc Blog.';
        const fullText = contentMatch ? stripHtmlTags(contentMatch[1]) : cleanDesc;
        const tag = catMatch ? stripHtmlTags(catMatch[1]) : 'Insights';
        const tagLower = tag.toLowerCase();
        const tagColor: 'gold' | 'blue' | 'green' = tagLower.includes('energy')
          ? 'green'
          : tagLower.includes('ai')
            ? 'blue'
            : 'gold';

        parsed.push({
          slug: urlSlug || slugifyTitle(title),
          title,
          link,
          tag,
          tagColor,
          snippet: cleanDesc.length > 180 ? `${cleanDesc.slice(0, 177)}...` : cleanDesc,
          readTime: `${Math.max(3, Math.round(fullText.split(/\s+/).length / 200))} min read`,
          publishedAt: pubDateMatch ? new Date(pubDateMatch[1].trim()).toISOString().slice(0, 10) : '2026-10-01',
          author: 'Broc Editorial Team',
          content: `# ${title}\n\n${fullText}\n\nOriginal URL: ${link}`
        });
      }
    }

    return parsed.length > 0 ? parsed : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function listBrocBlogPosts(options: {
  query?: string;
  tag?: string;
  limit?: number;
  offlineOnly?: boolean;
} = {}): Promise<{
  source: string;
  blogUrl: string;
  total: number;
  posts: Omit<BrocBlogPost, 'content'>[];
}> {
  let posts = BUILTIN_BLOG_POSTS;
  let source = 'local-curated';

  if (!options.offlineOnly && process.env.BROC_OFFLINE_ONLY !== '1') {
    if (cachedLivePosts && Date.now() - cachedLivePosts.fetchedAt < CACHE_TTL_MS) {
      posts = cachedLivePosts.posts;
      source = cachedLivePosts.source;
    } else {
      const rssPosts = await fetchRssPosts(2200);
      if (rssPosts && rssPosts.length > 0) {
        // Merge RSS posts with builtin posts (deduplicated by slug/title)
        const seen = new Set(rssPosts.map(p => p.title.toLowerCase()));
        const merged = [
          ...rssPosts,
          ...BUILTIN_BLOG_POSTS.filter(b => !seen.has(b.title.toLowerCase()))
        ];
        cachedLivePosts = { fetchedAt: Date.now(), source: 'rss+curated', posts: merged };
        posts = merged;
        source = 'rss+curated';
      }
    }
  }

  let filtered = posts;
  if (options.tag && options.tag.trim()) {
    const t = options.tag.trim().toLowerCase();
    filtered = filtered.filter(p => p.tag.toLowerCase().includes(t));
  }
  if (options.query && options.query.trim()) {
    const q = options.query.trim().toLowerCase();
    filtered = filtered.filter(
      p =>
        p.title.toLowerCase().includes(q) ||
        p.snippet.toLowerCase().includes(q) ||
        p.tag.toLowerCase().includes(q) ||
        p.content.toLowerCase().includes(q)
    );
  }

  const limit = Math.max(1, Math.min(options.limit ?? 10, 25));
  const sliced = filtered.slice(0, limit).map(({ content: _content, ...summary }) => summary);

  return {
    source,
    blogUrl: 'https://blog.broc.fi/',
    total: filtered.length,
    posts: sliced
  };
}

export async function getBrocBlogPost(slugOrTitle: string): Promise<BrocBlogPost | null> {
  const allPosts = cachedLivePosts?.posts ?? BUILTIN_BLOG_POSTS;
  const target = slugOrTitle.trim().toLowerCase();

  const exact = allPosts.find(
    p => p.slug.toLowerCase() === target || p.title.toLowerCase() === target
  );
  if (exact) return exact;

  const partial = allPosts.find(
    p => p.slug.toLowerCase().includes(target) || p.title.toLowerCase().includes(target)
  );
  return partial ?? null;
}

