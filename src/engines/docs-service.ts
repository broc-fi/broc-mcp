export interface BrocDocSection {
  id: string;
  title: string;
  summary: string;
  uri: string;
  tags: string[];
  content: string;
}

export const LLMS_TXT = `# Broc

> Where financial noise becomes peace. Broc is an AI-powered personal financial assistant and consumer procurement platform operated by Broc-AI Limited (Dublin, Ireland). Meet Clara (your personal financial analyst) and Clive (your personal financial strategist and negotiator) — a two-agent AI financial team that helps you understand your cash flow, optimise recurring bills, and build toward long-term financial goals.

Broc connects to 2,000+ Irish and European bank accounts in 60 seconds via regulated read-only Open Banking (powered by Yapily) or accepts multi-account manual uploads across **CSV bank exports (\`.csv\`)**, **Excel spreadsheets (\`.xlsx\` / \`.xls\`)**, **PDF bank statements (\`.pdf\`)**, and **receipt images/PDFs** over multi-year histories (with automatic own-account transfer stripping). Nothing happens without your explicit approval: explore insights yourself, collaborate with Clara and Clive in real time, or review and approve Clive's recommendations in one tap.

## Core Pillars & Capabilities

- **1. Understand (Led by Clara — Financial Analyst)**:
  - **Clara Baseline Insights**: Ask Clara anything about your spending and receive instant visual explanations backed by your actual numbers.
  - **Visual Cash Flow & Spend Pulse**: Interactive Sankey cash flow mapping of income, fixed bills, and discretionary spending.
  - **Interactive Statement Ledger**: Connect via 60-second Open Banking or upload multi-account CSV (\`.csv\`), Excel (\`.xlsx\`), and PDF (\`.pdf\`) statements; filter, re-tag categories, and exclude one-off outliers inline.
  - **Receipt & Tax Vault**: Snap paper receipts or upload PDFs; Clara automatically extracts merchants, line items, and VAT logs.
- **2. Optimise (Led by Clive — Strategist & Negotiator)**:
  - **Proactive Bill & Contract Auditing**: Monitors accounts for expired contracts, loyalty penalties, overcharges, and savings opportunities.
  - **Help Me Shop (Agentic Price Finding)**: Searches across providers and retailers, compares tariffs and specifications, and finds the best real-world price before you buy.
  - **Smart Category Budgets & Assisted Cancelling**: Set custom category guardrails and let Clive handle cancelling or downgrading unused recurring services with your approval.
  - **AI Consumer Tenders (Coming Soon)**: Automated reverse-tenders where broadband, energy, and insurance providers bid for your business.
- **3. Grow (Roadmap)**:
  - **Tax & Reliefs Specialist (In Development)**: Automatically matches Receipt Vault and medical/remote-work expenses against Irish Revenue rules so you claim every euro of tax relief owed.
  - **Wealth & Index Strategist (2027 Roadmap)**: Turns unlocked monthly savings into risk-managed, low-fee index and high-yield deposit trajectories.
  - **Mortgage & Protection Shield (2027 Roadmap)**: Monitors mortgage fixed-rate windows, home insurance, and life cover.

## Security, Privacy & Compliance

- **Read-Only Open Banking**: Powered by Yapily Regulated Open Banking Account Information Services (AIS). Broc never stores bank login credentials and cannot move money from your accounts.
- **EU Data Residency & Encryption**: Primary databases hosted in the European Union (Supabase & Google Cloud Platform EU regions) with TLS encryption in transit, AES-256 encryption at rest, and per-user row-level security.
- **GDPR Data Controller**: Broc-AI Limited (Venture Hub, 136 Capel St, Dublin, D01 T2C9, Ireland). Broc never sells personal or financial data to advertisers or data brokers.
- **Financial Disclaimer**: Broc is not a registered broker-dealer, investment advisor, or tax advisor. All insights and recommendations are provided for informational and educational purposes only.

## Leadership & Institutional Support

- **Founders**:
  - **Barry Hanley** — Co-Founder & CEO (Ex-Google Revenue Ops, Founder of Kindora / TechStars '21)
  - **Stephen Flanagan** — Co-Founder & CPO (17 years at Google leading hyperscale software infrastructure and ML platforms)
  - **Ruairí Hickson** — Co-Founder & CTO (Ex-Kinzen, Boxever, and AIB ML Lead specialising in financial transaction models)
- **Supported By**: Enterprise Ireland, NDRC (Pre-Accelerator Graduate), RDI Hub, LIST Institute, and Yapily Open Banking.

## Key Links

- [Homepage](https://broc.fi/)
- [Broc Data Lab — 8 Free Irish Calculators & Reality Maps (Dublin, Cork & Galway)](https://datalab.broc.fi/) (https://broc.fi/datalab/ie/dublin · https://broc.fi/datalab/ie/cork · https://broc.fi/datalab/ie/galway)
  - [Dublin, Cork & Galway Rent Reality Maps](https://rentmap.datalab.broc.fi/ie/dublin) (https://broc.fi/datalab/ie/dublin/rent-map · https://broc.fi/datalab/ie/cork/rent-map · https://broc.fi/datalab/ie/galway/rent-map)
  - [Dublin, Cork & Galway Mortgage Reality Maps](https://mortgagemap.datalab.broc.fi/ie/dublin) (https://broc.fi/datalab/ie/dublin/mortgage-map · https://broc.fi/datalab/ie/cork/mortgage-map · https://broc.fi/datalab/ie/galway/mortgage-map)
  - [Commuter Belt Reality Map (Dublin, Cork & Galway)](https://commutemap.datalab.broc.fi/ie/dublin) (https://broc.fi/datalab/ie/dublin/commuter-map · https://broc.fi/datalab/ie/cork/commuter-map · https://broc.fi/datalab/ie/galway/commuter-map)
  - [“Should I Emigrate?” Simulator](https://emigrate.datalab.broc.fi/ie/dublin) (https://broc.fi/datalab/ie/dublin/emigrate · https://broc.fi/datalab/ie/cork/emigrate · https://broc.fi/datalab/ie/galway/emigrate)
  - [Childcare & 2nd Earner Reality](https://childcare.datalab.broc.fi/ie/dublin) (https://broc.fi/datalab/ie/dublin/childcare · https://broc.fi/datalab/ie/cork/childcare · https://broc.fi/datalab/ie/galway/childcare)
  - [Irish Bank Inertia Tax](https://savings.datalab.broc.fi/ie/dublin) (https://broc.fi/datalab/ie/dublin/bank-inertia)
  - [Takeaway Coffee Calculator](https://coffee.datalab.broc.fi/ie/dublin) (https://broc.fi/datalab/ie/dublin/coffee)
  - [Office Lunch Budgeter & Saver](https://lunch.datalab.broc.fi/ie/dublin) (https://broc.fi/datalab/ie/dublin/lunch)
  - [Open CC-BY CSV & JSON Housing & Commuter Datasets](https://broc.fi/datalab/datasets)
- [Irish Tax, Pension, Savings & Commuter Guides](https://broc.fi/guides)
  - [MyFutureFund Auto-Enrolment vs PRSA Calculator](https://broc.fi/guides/myfuturefund-auto-enrolment-vs-prsa-ireland)
  - [Ireland ETF 8-Year Deemed Disposal vs 33% CGT Calculator](https://broc.fi/guides/ireland-etf-deemed-disposal-vs-cgt-calculator)
  - [Ireland Tech RSU, ESPP & Share Option Tax Calculator](https://broc.fi/guides/ireland-rsu-espp-share-tax-calculator)
  - [Trade Republic vs Raisin vs Bunq vs NTMA State Savings](https://broc.fi/guides/trade-republic-vs-raisin-vs-state-savings-ireland)
  - [Dublin Commuter Towns: Naas vs Maynooth vs Drogheda](https://broc.fi/guides/naas-vs-maynooth-vs-drogheda-dublin-commuter)
  - [Cork Commuter Towns: Midleton vs Cobh vs Ballincollig](https://broc.fi/guides/midleton-vs-ballincollig-vs-carrigaline-cork-commuter)
  - [Galway Commuter Towns: Oranmore vs Athenry vs Moycullen](https://broc.fi/guides/oranmore-vs-athenry-vs-moycullen-galway-commuter)
  - [Ireland Rent vs Buy 2026 (77-Zone Comparison)](https://broc.fi/guides/ireland-rent-vs-buy-mortgage-comparison-2026)
- [Pricing](https://broc.fi/pricing)
- [Web Application](https://app.broc.fi/)
- [Broc Blog](https://blog.broc.fi/)
- [Important Links & Founder Contacts](https://links.broc.fi/)
- [Privacy Policy](https://broc.fi/privacy)
- [Terms of Service](https://broc.fi/terms)
- [Financial Disclaimer](https://broc.fi/disclaimer)

## Contact & Social Channels

- **Support & General Inquiries**: help@broc.fi
- **Data Protection Officer (DPO)**: ruairi@broc.fi
- **LinkedIn**: https://www.linkedin.com/company/broc-ai
- **YouTube**: https://www.youtube.com/@Broc-AI
- **Instagram**: https://www.instagram.com/brocaico
- **TikTok**: https://www.tiktok.com/@broc_ai
- **Bluesky**: https://bsky.app/profile/brocai.bsky.social
`;

export const LLMS_FULL_TXT = `# Broc — Comprehensive Platform & Legal Reference

> Where financial noise becomes peace. Broc is an AI-powered personal financial assistant and consumer procurement platform operated by Broc-AI Limited (Venture Hub, 136 Capel St, Dublin, D01 T2C9, Ireland).

---

## 1. Executive Summary

Broc pairs two specialised AI financial agents — **Clara** (Analyst) and **Clive** (Strategist & Negotiator) — to help households understand their cash flow, eliminate loyalty penalties on recurring bills, and build toward long-term financial goals.

Users can connect their bank accounts in 60 seconds via regulated read-only Open Banking (powered by Yapily) or upload bank statements and receipts manually. Users remain in complete control at all times:
1. **Explore yourself**: Browse cash flow breakdowns, compare provider offers side by side, and track savings forecasts at your own pace.
2. **Work together**: Collaborate with Clive and Clara in real time, asking questions and digging into financial analysis on demand.
3. **Approve or decline**: Let Clive and Clara research, compare, and prepare switches or cancellations; review the recommendation and approve or decline with a single tap.

---

## 2. Meet Your AI Financial Team

### Clara — Personal Financial Analyst
Analyses recurring cash flow, models savings trajectories, and provides Clive with the verified quantitative analysis he needs to work on your behalf — ensuring every decision is backed by your actual numbers.
- **Clara Baseline Insights**: Real-time spending drivers and anomaly explanations.
- **Monthly Financial Pulse**: Net cash flow, savings rate, and category health at a glance.
- **Visual Cash Flow Map**: Interactive Sankey diagram mapping income to fixed bills and discretionary spend automatically.
- **Interactive Statement Ledger**: Filter, re-tag categories, and exclude one-off outliers inline across connected bank accounts or uploaded statements.
- **Cumulative Spend Pace**: Live daily spend tracked against your 6-month historical average.
- **Receipt & Tax Vault**: Snap paper receipts or upload PDFs; Clara automatically extracts merchants, line items, and downloadable VAT logs.

### Clive — Financial Strategist & Negotiator
Monitors your accounts for expired contracts, overcharges, and savings opportunities, acting on your behalf in the real world with your explicit approval.
- **Smart Financial Goals**: Custom target timelines and automated monthly allocations.
- **Help Me Shop (Agentic Price Finding)**: Live multi-retailer specification and real-world price comparison before you buy.
- **Category Guardrails & Assisted Cancelling**: Custom category spending limits and 1-tap assisted cancellation or downgrading of unused recurring subscriptions.
- **AI Consumer Tenders (Coming Soon)**: Automated reverse-tenders where verified broadband, energy, and insurance providers bid for your business.

### Future Specialist Agents (Grow Roadmap)
- **Tax & Reliefs Specialist (In Development)**: Automatically matches your Receipt Vault and medical/remote-work expenses against Irish Revenue rules so you claim every euro of tax relief owed.
- **Wealth & Index Strategist (2027 Roadmap)**: Turns the monthly savings Clive unlocks into risk-managed, low-fee index and high-yield deposit trajectories tailored to your timeline.
- **Mortgage & Protection Shield (2027 Roadmap)**: Continuously monitors mortgage fixed-rate windows, home insurance, and life cover so your largest household commitments stay optimised.

---

## 3. Transparent Pricing

- **Free Tier (€0 / week — Free Forever, no card required)**:
  - Your own personal AI team: Clive & Clara
  - Multi-account bank statement & receipt uploads across CSV (\`.csv\`), Excel (\`.xlsx\` / \`.xls\`), PDF (\`.pdf\`), and receipt images (Revolut, AIB, Bank of Ireland, PTSB, N26, Bunq, Monzo, Wise, Nationwide, & arbitrary CSVs/XLSX)
  - Visual Sankey cash flow mapping & interactive statement ledger
  - Help Me Shop price finding & assisted cancelling
  - Custom budgets, spend limits & long-term goals
  - Sign up: https://app.broc.fi/signup?plan=free
- **Standard Tier (€1.15 / week, billed €4.98 / month via Stripe)**:
  - Everything included on Free
  - **Open Banking Integration**: Connect bank accounts securely in 60 seconds (read-only via Yapily)
  - **Automatic Syncing**: Transactions, cash flow & budgets update automatically with no uploads needed
  - **Plan Guarantees**: No lock-in contracts, 1-click cancellation, 14-day full refund guarantee
  - *Why €1.15/week?* Priced as low as possible to cover Open Banking partnership costs, validated directly with user surveys.
  - Sign up: https://app.broc.fi/signup?plan=standard

---

## 4. Security & Bank-Grade Architecture

1. **Open Banking API**: Read-only Account Information Services (AIS) integration via **Yapily**. Broc never stores your bank login credentials and cannot move money or initiate transactions from your accounts without your explicit authorisation.
2. **Multi-Agent Engine**: Clara analyses cash flow; Clive acts on your behalf in the real world.
3. **Tender Marketplace (Coming Soon)**: Verified providers bid on anonymised consumer tenders; users approve with a single tap.
4. **Encryption & EU Data Residency**: Primary application databases are hosted in the European Union (Supabase and Google Cloud Platform EU regions) with TLS encryption in transit, AES-256 encryption at rest, and per-user row-level security.

---

## 5. Leadership & Institutional Support

Founded in Ireland by veteran technology and machine learning leaders from Google, TechStars, Kinzen, Boxever, and AIB:
- **Barry Hanley (Co-Founder & CEO)**: Ex-Google Revenue Ops, founder of Kindora (TechStars '21). Serial product builder. (https://www.linkedin.com/in/barryhanley/, barry@broc.fi)
- **Stephen Flanagan (Co-Founder & CPO)**: 17 years at Google leading hyperscale software infrastructure and ML platforms. (https://www.linkedin.com/in/stephenjamesflanagan/, stephen@broc.fi)
- **Ruairí Hickson (Co-Founder & CTO)**: Ex-Kinzen, Boxever, and AIB ML lead specialising in financial transaction models. (https://www.linkedin.com/in/ruhickson/, ruairi@broc.fi)

**Institutional Support & Partners**: Enterprise Ireland, NDRC (Pre-Accelerator Graduate), RDI Hub, LIST Institute, Yapily Regulated Open Banking.

---

## 6. Broc Data Lab, Open Datasets & Consumer Calculators

- **Data Lab Hubs**: https://broc.fi/datalab/ie/dublin · https://broc.fi/datalab/ie/cork · https://broc.fi/datalab/ie/galway · https://datalab.broc.fi
- **Open CC-BY 4.0 CSV & JSON Benchmarks**: https://broc.fi/datalab/datasets (77 Dublin/Cork/Galway housing zones, 32 commuter towns incl. TFI 90-min & NTA Leap fares, 33% DIRT & loyalty penalties)
- **Standalone Irish Calculators & Comparison Matrices**:
  - https://broc.fi/guides/myfuturefund-auto-enrolment-vs-prsa-ireland
  - https://broc.fi/guides/ireland-etf-deemed-disposal-vs-cgt-calculator
  - https://broc.fi/guides/ireland-rsu-espp-share-tax-calculator
  - https://broc.fi/guides/trade-republic-vs-raisin-vs-state-savings-ireland
  - https://broc.fi/guides/naas-vs-maynooth-vs-drogheda-dublin-commuter
  - https://broc.fi/guides/midleton-vs-ballincollig-vs-carrigaline-cork-commuter
  - https://broc.fi/guides/oranmore-vs-athenry-vs-moycullen-galway-commuter
  - https://broc.fi/guides/ireland-rent-vs-buy-mortgage-comparison-2026
`;

export const DOC_SECTIONS: BrocDocSection[] = [
  {
    id: 'overview',
    title: 'Broc Platform Overview & Core Pillars',
    summary: 'Executive overview of Broc ("Where financial noise becomes peace"), how it works, and the Understand, Optimise, and Grow pillars.',
    uri: 'broc://docs/overview',
    tags: ['overview', 'product', 'features', 'understand', 'optimise', 'grow', 'about', 'broc'],
    content: LLMS_TXT
  },
  {
    id: 'datalab',
    title: 'Broc Data Lab — 8 Official Irish Financial Calculators & Reality Maps for Dublin, Cork & Galway (*.datalab.broc.fi)',
    summary: 'Dublin (28 zones), Cork (25 zones) & Galway (24 zones) Rent & Mortgage Reality Maps, Commuter Belt Maps, Emigrate Simulator, Childcare & 2nd Earner, Bank Inertia DIRT, Coffee & Lunch Budgeter.',
    uri: 'broc://docs/datalab',
    tags: ['datalab', 'rent', 'mortgage', 'dublin', 'cork', 'galway', 'commuter', 'emigrate', 'childcare', 'ncs', 'dirt', 'savings', 'coffee', 'lunch', 'paye', 'usc', 'prsi'],
    content: `# Broc Data Lab — Official Irish Financial Calculators & Reality Maps (Dublin, Cork & Galway)

Hubs: https://broc.fi/datalab/ie/dublin (Dublin) · https://broc.fi/datalab/ie/cork (Cork) · https://broc.fi/datalab/ie/galway (Galway) · https://broc.fi/datalab/datasets (Open CSV/JSON) · https://datalab.broc.fi

1. **Dublin, Cork & Galway Rent Reality Maps** (https://rentmap.datalab.broc.fi/ie/dublin · https://broc.fi/datalab/ie/dublin/rent-map · https://broc.fi/datalab/ie/cork/rent-map · https://broc.fi/datalab/ie/galway/rent-map) — MCP tool: \`analyze_dublin_housing(city="dublin"|"cork"|"galway", mode="rent")\`
   28 Dublin zones, 25 Cork zones, and 24 Galway zones benchmarked to RTB/ESRI Q1 2026 new & existing rents vs 2026 Revenue PAYE/USC/4.2% PRSI net pay (2012–2026 playback).
2. **Dublin, Cork & Galway Mortgage Reality Maps** (https://mortgagemap.datalab.broc.fi/ie/dublin · https://broc.fi/datalab/ie/dublin/mortgage-map · https://broc.fi/datalab/ie/cork/mortgage-map · https://broc.fi/datalab/ie/galway/mortgage-map) — MCP tool: \`analyze_dublin_housing(city="dublin"|"cork"|"galway", mode="mortgage")\`
   CSO RPPI Eircode house/apt medians vs Central Bank 4.0× FTB / 3.5× Mover LTI caps, +0.5× 15% exemptions, €35k Help to Buy, and Rent Trap Paradox.
3. **Commuter Belt Reality Maps** (https://commutemap.datalab.broc.fi/ie/dublin · https://broc.fi/datalab/ie/dublin/commuter-map · https://broc.fi/datalab/ie/cork/commuter-map · https://broc.fi/datalab/ie/galway/commuter-map) — MCP tool: \`compare_dublin_commuter_towns(city="dublin"|"cork"|"galway")\`
   16 Leinster/Dublin towns, 8 Cork towns (Ballincollig, Carrigaline, Cobh, Midleton, Kinsale, Mallow, Fermoy, Bandon), and 8 Galway towns (Oranmore, Barna, Clarinbridge, Athenry, Moycullen, Claregalway, Tuam, Loughrea) incl. motorway tolls, EV/petrol, TFI 90-minute & NTA Commuter Zone Leap PAYG + Young Adult 50% discount + 7-day caps, and 52% TaxSaver rail relief.
4. **“Should I Emigrate?” Simulator** (https://emigrate.datalab.broc.fi/ie/dublin · https://broc.fi/datalab/ie/dublin/emigrate · https://broc.fi/datalab/ie/cork/emigrate · https://broc.fi/datalab/ie/galway/emigrate) — MCP tool: \`simulate_ireland_emigration\`
   8 cities (Dublin, Cork, Galway, Sydney, London, Dubai, Toronto, Amsterdam) across Irish careers (Nurse, Teacher, Software Engineer, Accountant, Electrician) modeling 3-yr cash pots, 12% Australian Super, UK ISA & months to save €50,000.
5. **Childcare & 2nd Earner Reality** (https://childcare.datalab.broc.fi/ie/dublin · https://broc.fi/datalab/ie/dublin/childcare · https://broc.fi/datalab/ie/cork/childcare · https://broc.fi/datalab/ie/galway/childcare) — MCP tool: \`calculate_ireland_childcare_and_tax\`
   Pobal Dublin, Cork (€1,180/mo), Galway (€1,120/mo) & regional creche fees, NCS subsidies (€2.14–€5.10/hr), free ECCE preschool, Revenue Joint Assessment & €1,950 Home Carer Credit taper.
6. **Irish Bank Inertia Tax** (https://savings.datalab.broc.fi/ie/dublin · https://broc.fi/datalab/ie/dublin/bank-inertia) — MCP tool: \`calculate_everyday_wealth_leaks(focus="bank_inertia")\`
   Post-33% DIRT & CPI returns across AIB/BOI/PTSB demand accounts (~0.10%) vs EU high-yield banks, MMFs & 100% DIRT-free NTMA State Savings.
7. **Takeaway Coffee Calculator** (https://coffee.datalab.broc.fi/ie/dublin · https://broc.fi/datalab/ie/dublin/coffee) — MCP tool: \`calculate_everyday_wealth_leaks(focus="coffee")\`
   Dublin (€4.35), Cork (€4.10), Galway (€4.10) & regional café prices vs 2026 marginal tax rates, minutes worked per cup & 10-year Pension AVC compounding.
8. **Office Lunch Budgeter & Saver** (https://lunch.datalab.broc.fi/ie/dublin · https://broc.fi/datalab/ie/dublin/lunch) — MCP tool: \`calculate_everyday_wealth_leaks(focus="lunch")\`
   Salary-calibrated daily office lunch budget (3%–5% net pay) and 0-to-5-day packed-lunch savings ladder across Dublin, Cork & Galway.`
  },
  {
    id: 'ai-team',
    title: 'Meet Your AI Financial Team — Clara, Clive & Roadmap Specialists',
    summary: 'Detailed breakdown of Clara (Personal Financial Analyst), Clive (Financial Strategist & Negotiator), and 2027 Grow specialist agents.',
    uri: 'broc://docs/ai-team',
    tags: ['clara', 'clive', 'agents', 'ai', 'team', 'sankey', 'help me shop', 'tenders', 'tax', 'roadmap'],
    content: `# Meet Your Broc AI Financial Team

## Clara — Personal Financial Analyst
Clara analyses recurring cash flow, models savings trajectories, and provides Clive with verified quantitative analysis backed by your actual numbers.
- **Clara Baseline Insights**: Ask Clara anything about your spending and receive instant visual explanations.
- **Monthly Financial Pulse**: Net cash flow, 50/30/20 Needs/Wants/Savings split, and category health at a glance.
- **Visual Cash Flow Map**: Interactive Sankey diagram mapping income sources through accounts to fixed bills and discretionary categories.
- **Interactive Statement Ledger**: Supports multi-bank CSV statements (Revolut, AIB, Bank of Ireland, PTSB, N26, Bunq, Monzo, Nationwide) and Open Banking; cleans 100+ merchant brands, strips internal own-account transfers, and nets split-bill reimbursements.
- **Cumulative Spend Pace**: Tracks live spend against your 6-month historical average.
- **Receipt & Tax Vault**: Extracts merchants, line items, and downloadable VAT logs from paper receipts and PDFs.

## Clive — Financial Strategist & Negotiator
Clive monitors accounts for expired contracts, loyalty penalties, overcharges, and idle cash drag — acting with your explicit approval.
- **Help Me Shop (Agentic Price Finding)**: Compares real-world Irish broadband, electricity/gas, mobile, savings, insurance, and retail offers side by side before you buy or renew.
- **Smart Financial Goals**: Custom target timelines and automated monthly allocations.
- **Category Guardrails & Assisted Cancelling**: Sets monthly spend caps and assists with cancelling or downgrading overlapping subscriptions.
- **AI Consumer Tenders (Coming Soon)**: Automated reverse-tenders where verified Irish broadband, energy, and insurance providers bid for your business.

## Grow Roadmap Specialists
- **Tax & Reliefs Specialist (In Development)**: Matches Receipt Vault and medical/remote-work expenses against Irish Revenue rules.
- **Wealth & Index Strategist (2027 Roadmap)**: Low-fee index and high-yield deposit trajectories.
- **Mortgage & Protection Shield (2027 Roadmap)**: Monitors mortgage fixed-rate windows, home insurance, and life cover.`
  },
  {
    id: 'pricing',
    title: 'Broc Pricing Tiers & Refund Guarantee',
    summary: 'Transparent pricing comparison between Broc Free (€0/wk) and Broc Standard (€1.15/wk, billed €4.98/mo) including guarantees.',
    uri: 'broc://docs/pricing',
    tags: ['pricing', 'cost', 'free', 'standard', 'subscription', 'refund', 'stripe', 'open banking', 'billing'],
    content: `# Broc Transparent Pricing

> **Start for free. Upgrade for live bank syncing.** Every feature is included on Free with statement uploads. Standard simply covers the cost of live Open Banking.

## Plan Guarantees
- No lock-in contracts
- 1-click cancellation
- 14-day full refund guarantee (under the Irish Consumer Rights Act 2022 & EU consumer law)

## Tier 1: Free — €0 / week (Free Forever)
- **Billing**: €0, no credit card required
- **Sign up**: https://app.broc.fi/signup?plan=free
- **Included**:
  1. Your own personal AI team: **Clive & Clara**
  2. Manual bank statement & receipt uploads
  3. Visual cash flow mapping & interactive statement ledger
  4. **Help Me Shop** price finding & assisted cancelling
  5. Custom budgets, spend limits & long-term goals

## Tier 2: Standard — €1.15 / week (€4.98 / month)
- **Billing**: €4.98/month billed monthly in advance (inclusive of applicable Irish/EU VAT) via Stripe Payments Europe, Ltd. Cancel any time.
- **Sign up**: https://app.broc.fi/signup?plan=standard
- **Included**:
  1. **Everything included on Free**
  2. **Open Banking Integration**: Connect your bank accounts securely in 60 seconds (read-only Account Information Services via Yapily).
  3. **Automatic Syncing**: Transactions, cash flow & budgets update automatically with no CSV uploads needed.
- **Why €1.15/week?**: Priced as low as it can possibly be to cover Broc's regulated Open Banking partnership costs, validated by surveying Broc users first.`
  },
  {
    id: 'security-gdpr',
    title: 'Security, Open Banking & GDPR Privacy Policy',
    summary: 'Bank-grade security architecture, Yapily read-only Open Banking AIS, EU data residency, sub-processors, and GDPR rights.',
    uri: 'broc://docs/security-gdpr',
    tags: ['security', 'privacy', 'gdpr', 'yapily', 'open banking', 'encryption', 'eu', 'data protection', 'dpo', 'sub-processors'],
    content: `# Privacy, Data Protection & Security Architecture

**GDPR Data Controller**: Broc-AI Limited ("Broc", Venture Hub, 136 Capel St, Dublin, D01 T2C9, Ireland)
- **Support Contact**: help@broc.fi
- **Data Protection Officer (DPO)**: ruairi@broc.fi

## 1. Data We Collect
We collect only what is necessary to deliver the service:
- **Account & Identity**: Name, email, preferences via Firebase Authentication.
- **Financial Data**: Statements/receipts you upload or accounts connected via read-only Open Banking on the Standard plan (account balances, transaction descriptions, amounts, dates, budgets, and goals).
- **AI Conversations**: Interactions with Clara and Clive.
- **First-Party Product Analytics**: Pseudonymous session events that strictly strip out transaction amounts, balances, receipt contents, chat text, and emails.

## 2. Payments & Open Banking Sub-Processors
We **never** sell personal or financial data to advertisers or data brokers. Data is shared only with contracted GDPR-compliant sub-processors required to operate Broc:
- **Yapily**: Provides regulated read-only Open Banking Account Information Services (AIS) when linking a bank account on the Standard tier. Broc never stores bank login credentials and cannot move money from your accounts.
- **Stripe Payments Europe, Ltd. (Dublin, Ireland)**: Processes Standard tier subscription payments (€1.15/week billed monthly at €4.98/mo). Broc never receives or stores raw payment card numbers (PCI-DSS & 3D Secure handled by Stripe).
- **Supabase & Google Cloud Platform (EU Regions)**: Encrypted EU database storage, authentication (Firebase), and AI inference (Google Gemini).

## 3. Data Residency, Security & Retention
- Primary application databases are hosted in the **European Union** with encryption in transit (**TLS**) and at rest (**AES-256**) plus per-user **Row-Level Security (RLS)**.
- Financial transactions and budgets are retained while your account is active and deleted upon account deletion.
- Receipt images and AI chat histories are retained for up to 6 months or until you delete them.

## 4. Your GDPR Rights
Under UK/EEA data protection law, you have the right to access, rectify, export, restrict, or permanently delete your personal data at any time. Email **help@broc.fi** (responses within 30 days). You also have the right to lodge a complaint with the **Irish Data Protection Commission** (https://www.dataprotection.ie).`
  },
  {
    id: 'terms-disclaimer',
    title: 'Terms of Service & Financial Advice Disclaimer',
    summary: 'Official Terms of Service, 14-day refund policy, cancellation rules, governing Irish law, and Financial Advice Disclaimer.',
    uri: 'broc://docs/terms-disclaimer',
    tags: ['terms', 'tos', 'legal', 'disclaimer', 'financial advice', 'cancellation', 'ireland', 'liability'],
    content: `# Terms of Service & Financial Advice Disclaimer

Welcome to Broc (operated by Broc-AI Limited, Venture Hub, 136 Capel St, Dublin, D01 T2C9, Ireland).

## Terms of Service
1. **Description of Service & Plan Tiers**: Broc provides an AI-driven personal financial tracking, cash flow visualisation, and bill-optimisation platform featuring Clive and Clara across **Free (€0)** and **Standard (€1.15/week, billed €4.98/month)**.
2. **Standard Subscription Billing & Auto-Renewal**: Billed monthly in advance at €4.98/month (inclusive of applicable Irish/EU VAT) via Stripe Payments Europe, Ltd. Automatically renews monthly unless cancelled before the next billing date.
3. **Cancellation, Downgrades & 14-Day Refund Policy**: Cancel any time in one click from Account Settings or by emailing help@broc.fi. Open Banking remains active until the end of the current paid billing period, after which the account reverts to Free with all historical data preserved. Under the Irish Consumer Rights Act 2022 and EU consumer law, first-time Standard subscribers may request a full refund within **14 days** of initial purchase via help@broc.fi.
4. **Open Banking Connectivity**: Powered via regulated read-only AIS through Yapily. Broc never stores bank login credentials and cannot move money without explicit authorisation.
5. **User Responsibilities & Limitation of Liability**: Users are responsible for verifying imported financial data and reviewing any switch or cancellation before approval. Provided "AS IS" and "AS AVAILABLE".
6. **Governing Law**: Governed by the laws of Ireland.

## Financial Advice Disclaimer
- **No Professional Advice**: Broc is **NOT** a regulated financial adviser, broker-dealer, investment adviser, or tax adviser. All insights, comparisons, and communications from Clive and Clara are strictly for **general informational and educational purposes only**.
- **At Your Own Risk**: Decisions made using Broc insights are made at your own risk. Past performance is not indicative of future results.
- **Consult a Professional**: Always consult a qualified financial adviser, tax professional, or legal counsel before making significant financial decisions, tax filings, or investments.`
  },
  {
    id: 'team-links',
    title: 'Founders, Institutional Partners & Official Channels',
    summary: 'Leadership bios & direct contact emails (Barry Hanley, Stephen Flanagan, Ruairí Hickson), Dublin HQ, partners, and official links.',
    uri: 'broc://docs/team-links',
    tags: ['founders', 'leadership', 'contact', 'links', 'social', 'barry', 'stephen', 'ruairi', 'dublin', 'partners', 'business'],
    content: `# Broc Leadership, Contacts & Official Channels

## Registered Office
**Broc-AI Limited**
Venture Hub, 136 Capel St, Dublin, D01 T2C9, Ireland

## Co-Founders
- **Barry Hanley — Co-Founder & CEO**
  - Ex-Google Revenue Ops, Founder of Kindora (TechStars '21), serial product builder.
  - Email: barry@broc.fi | LinkedIn: https://www.linkedin.com/in/barryhanley/
- **Stephen Flanagan — Co-Founder & CPO**
  - 17 years at Google leading hyperscale software infrastructure and ML platforms.
  - Email: stephen@broc.fi | LinkedIn: https://www.linkedin.com/in/stephenjamesflanagan/
- **Ruairí Hickson — Co-Founder & CTO / DPO**
  - Ex-Kinzen, Boxever, and AIB ML Lead specialising in financial transaction models.
  - Email: ruairi@broc.fi | LinkedIn: https://www.linkedin.com/in/ruhickson/

## Institutional Partners & Backing
- **Enterprise Ireland**
- **NDRC** (Pre-Accelerator Graduate)
- **RDI Hub**
- **LIST Institute**
- **Yapily** (Regulated Open Banking Partner)

## Official Links & Social Channels
- **Website**: https://broc.fi/
- **Pricing**: https://broc.fi/pricing
- **Web App**: https://app.broc.fi/ (Login: https://app.broc.fi/login | Signup: https://app.broc.fi/signup)
- **Blog**: https://blog.broc.fi/
- **Links Hub**: https://links.broc.fi/
- **General Support**: help@broc.fi
- **Business & Partnership Enquiries**: stephen@broc.fi / help@broc.fi
- **LinkedIn**: https://www.linkedin.com/company/broc-ai
- **YouTube**: https://www.youtube.com/@Broc-AI
- **Instagram**: https://www.instagram.com/brocaico
- **TikTok**: https://www.tiktok.com/@broc_ai
- **Bluesky**: https://bsky.app/profile/brocai.bsky.social`
  },
  {
    id: 'llms-full',
    title: 'Complete Broc Reference (llms-full.txt)',
    summary: 'Single-document complete platform, product, pricing, security, GDPR, and legal reference.',
    uri: 'broc://docs/llms-full.txt',
    tags: ['llms', 'full', 'complete', 'reference', 'all'],
    content: LLMS_FULL_TXT
  }
];

export function getBrocDocs(topicOrQuery?: string): {
  matchedTopic: string;
  sections: BrocDocSection[];
  availableTopics: Array<{ id: string; title: string; summary: string }>;
} {
  const availableTopics = DOC_SECTIONS.map(s => ({
    id: s.id,
    title: s.title,
    summary: s.summary
  }));

  if (!topicOrQuery || topicOrQuery.trim() === '' || topicOrQuery.trim().toLowerCase() === 'all') {
    return {
      matchedTopic: 'all',
      sections: DOC_SECTIONS.filter(s => s.id !== 'llms-full'),
      availableTopics
    };
  }

  const q = topicOrQuery.trim().toLowerCase();

  // Exact ID match
  const exact = DOC_SECTIONS.find(s => s.id === q || s.uri.endsWith(`/${q}`));
  if (exact) {
    return { matchedTopic: exact.id, sections: [exact], availableTopics };
  }

  // Keyword / tag / content scoring
  const tokens = q.split(/\s+/).filter(t => t.length >= 2);
  const scored = DOC_SECTIONS
    .filter(s => s.id !== 'llms-full')
    .map(section => {
      let score = 0;
      const hayTitle = section.title.toLowerCase();
      const hayTags = section.tags.join(' ').toLowerCase();
      const hayContent = section.content.toLowerCase();

      if (hayTitle.includes(q)) score += 10;
      if (hayTags.includes(q)) score += 8;
      if (hayContent.includes(q)) score += 4;

      for (const tok of tokens) {
        if (section.tags.some(tag => tag.includes(tok))) score += 4;
        if (hayTitle.includes(tok)) score += 3;
        if (hayContent.includes(tok)) score += 1;
      }
      return { section, score };
    })
    .filter(item => item.score > 0)
    .sort((a, b) => b.score - a.score);

  if (scored.length > 0) {
    return {
      matchedTopic: q,
      sections: scored.slice(0, 3).map(s => s.section),
      availableTopics
    };
  }

  // Fallback to comprehensive reference
  return {
    matchedTopic: 'llms-full',
    sections: [DOC_SECTIONS.find(s => s.id === 'llms-full')!],
    availableTopics
  };
}

