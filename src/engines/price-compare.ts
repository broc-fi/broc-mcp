export type PriceCompareCategory =
  | 'broadband'
  | 'electricity'
  | 'gas'
  | 'dual-fuel'
  | 'mobile'
  | 'savings'
  | 'insurance'
  | 'streaming';

export interface PriceOffer {
  provider: string;
  planName: string;
  monthlyPriceEur: number;
  annualCostEur: number;
  priceDisplay: string;
  postContractPriceStr?: string;
  contractMonths: number;
  setupFeeEur: number;
  keyBenefit: string;
  specs: string;
  url: string;
  isBestDeal: boolean;
  estimatedMonthlySavingsEur?: number;
  estimatedAnnualSavingsEur?: number;
  grossAerPct?: number;
  netAfterDirtPct?: number;
  balanceCapNote?: string;
}

export interface PriceComparisonResult {
  query: string;
  resolvedCategory: PriceCompareCategory;
  categoryLabel: string;
  currency: 'EUR';
  currentProvider?: string;
  currentMonthlyBenchmarkEur: number;
  depositBalanceEur?: number;
  topPick: string;
  topPickPlan: string;
  topPickMonthlyEur: number;
  estimatedMonthlySavingsEur: number;
  estimatedAnnualSavingsEur: number;
  topPickRationale: string;
  switchingTips: string[];
  offers: PriceOffer[];
  markdownReport: string;
  referenceCatalogPeriod: string;
  disclaimer: string;
  outOfScope?: boolean;
  generatedAt: string;
}

interface CatalogOfferSeed {
  provider: string;
  planName: string;
  monthlyPriceEur: number;
  postContractMonthlyEur?: number;
  contractMonths: number;
  setupFeeEur: number;
  keyBenefit: string;
  specs: string;
  url: string;
  tags: string[];
  grossAerPct?: number;
  balanceCapEur?: number | null;
  excessAerPct?: number;
}

const OUT_OF_CONTRACT_BENCHMARKS: Record<PriceCompareCategory, number> = {
  broadband: 65.0,
  electricity: 148.0,
  gas: 118.0,
  'dual-fuel': 255.0,
  mobile: 30.0,
  savings: 0,
  insurance: 68.0,
  streaming: 42.0
};

const CATEGORY_LABELS: Record<PriceCompareCategory, string> = {
  broadband: 'Irish Fibre & High-Speed Broadband',
  electricity: 'Irish Residential Electricity (4,200 kWh CRU Benchmark)',
  gas: 'Irish Residential Natural Gas (11,000 kWh CRU Benchmark)',
  'dual-fuel': 'Irish Dual-Fuel Electricity & Gas Bundles',
  mobile: 'Irish SIM-Only Mobile Plans',
  savings: 'High-Yield Instant-Access & Deposit Accounts (Ireland / EU)',
  insurance: 'Irish Home & Motor Property Insurance Benchmarks',
  streaming: 'Streaming & Digital Subscription Tiers (Ireland)'
};

const CATALOG: Record<PriceCompareCategory, CatalogOfferSeed[]> = {
  broadband: [
    {
      provider: 'Pure Telecom',
      planName: 'Purely Broadband 500Mb FTTH',
      monthlyPriceEur: 30.0,
      postContractMonthlyEur: 60.0,
      contractMonths: 12,
      setupFeeEur: 0,
      keyBenefit: 'Lowest Year-1 500Mb full-fibre monthly cost',
      specs: '500 Mbps symmetrical/FTTH · Wi-Fi 6 router · Unlimited usage (open eir / SIRO)',
      url: 'https://www.puretelecom.ie',
      tags: ['500mb', 'fibre', 'cheap', 'budget', 'ftth']
    },
    {
      provider: 'Digiweb',
      planName: 'SIRO / FTTH Lightning 1Gb',
      monthlyPriceEur: 34.95,
      postContractMonthlyEur: 59.95,
      contractMonths: 12,
      setupFeeEur: 0,
      keyBenefit: 'Irish-based support + FRITZ!Box Wi-Fi 6 router',
      specs: '1,000 Mbps FTTH (SIRO / NBI / open eir) · FRITZ!Box router · Unlimited data',
      url: 'https://digiweb.ie',
      tags: ['1gb', 'gigabit', 'fibre', 'siro', 'nbi', 'ftth', 'best']
    },
    {
      provider: 'Sky Ireland',
      planName: 'Sky Full Fibre 500',
      monthlyPriceEur: 35.0,
      postContractMonthlyEur: 65.0,
      contractMonths: 12,
      setupFeeEur: 0,
      keyBenefit: '12-month fixed rate with Wall-to-Wall Wi-Fi guarantee option',
      specs: '500 Mbps FTTH · Sky Max Hub · 12-month contract',
      url: 'https://www.sky.com/ie/broadband',
      tags: ['500mb', 'fibre', 'tv', 'ftth']
    },
    {
      provider: 'Vodafone Ireland',
      planName: 'Gigabit Fibre Broadband 1Gb',
      monthlyPriceEur: 35.0,
      postContractMonthlyEur: 65.0,
      contractMonths: 12,
      setupFeeEur: 0,
      keyBenefit: '€5/mo extra discount when bundled with Vodafone mobile',
      specs: '1,000 Mbps FTTH (SIRO / NBI / open eir) · Super Wi-Fi 6 · Always Connected backup option',
      url: 'https://n.vodafone.ie/shop/broadband.html',
      tags: ['1gb', 'gigabit', 'fibre', 'bundle']
    },
    {
      provider: 'Virgin Media',
      planName: '1Gb Home Broadband',
      monthlyPriceEur: 40.0,
      postContractMonthlyEur: 72.0,
      contractMonths: 12,
      setupFeeEur: 0,
      keyBenefit: 'Dedicated Virgin network in urban areas (up to 2Gb available)',
      specs: '1,000 Mbps download / 100 Mbps upload · Hub 5 Wi-Fi 6 · 99.9% network reliability',
      url: 'https://www.virginmedia.ie',
      tags: ['1gb', 'gigabit', 'cable', 'urban', 'fast']
    },
    {
      provider: 'eir',
      planName: 'eir Fibre 1Gb + eir TV',
      monthlyPriceEur: 44.99,
      postContractMonthlyEur: 75.99,
      contractMonths: 12,
      setupFeeEur: 0,
      keyBenefit: 'Includes Apple TV 4K box + Amazon Prime Video',
      specs: '1,000 Mbps FTTH · Smart Wi-Fi 6 · Includes Prime Video & eir TV',
      url: 'https://www.eir.ie/broadband/',
      tags: ['1gb', 'tv', 'bundle', 'fibre']
    }
  ],
  electricity: [
    {
      provider: 'Yuno Energy',
      planName: '24hr Fixed / Variable Smart Discount',
      monthlyPriceEur: 103.5,
      postContractMonthlyEur: 146.0,
      contractMonths: 12,
      setupFeeEur: 0,
      keyBenefit: 'Lowest unit rate (~24.2c/kWh incl. VAT) + live app kWh forecasts',
      specs: 'Est. €1,242/yr @ 4,200 kWh · ~24.2c/kWh · €226/yr urban standing charge (incl. 9% VAT)',
      url: 'https://yunoenergy.ie',
      tags: ['smart', 'cheap', '24hr', 'electricity']
    },
    {
      provider: 'Bord Gáis Energy',
      planName: 'New Customer 32% Green Electricity Discount',
      monthlyPriceEur: 106.8,
      postContractMonthlyEur: 151.0,
      contractMonths: 12,
      setupFeeEur: 0,
      keyBenefit: 'Strong 32% acquisition discount + Rewards club perks',
      specs: 'Est. €1,282/yr @ 4,200 kWh · ~25.1c/kWh · €228/yr urban standing charge · 100% green',
      url: 'https://www.bordgaisenergy.ie',
      tags: ['green', '24hr', 'ev', 'smart']
    },
    {
      provider: 'Energia',
      planName: 'Smart Data / EV Night Boost Plan',
      monthlyPriceEur: 108.2,
      postContractMonthlyEur: 154.0,
      contractMonths: 12,
      setupFeeEur: 0,
      keyBenefit: 'Ultra-low 2am–6am EV boost window (~8.5c/kWh) for EV/heat-pump homes',
      specs: 'Est. €1,298/yr @ 4,200 kWh · 100% renewable electricity · Smart Day/Night/EV rates',
      url: 'https://www.energia.ie',
      tags: ['ev', 'night', 'smart', 'green', 'solar']
    },
    {
      provider: 'SSE Airtricity',
      planName: '1-Year Home Electricity 28% Discount',
      monthlyPriceEur: 112.5,
      postContractMonthlyEur: 152.0,
      contractMonths: 12,
      setupFeeEur: 0,
      keyBenefit: '100% Irish wind & renewable generation + microgen export credits',
      specs: 'Est. €1,350/yr @ 4,200 kWh · ~26.4c/kWh · €232/yr urban standing charge',
      url: 'https://www.sseairtricity.com/ie/home/',
      tags: ['green', 'solar', 'wind', '24hr']
    },
    {
      provider: 'Electric Ireland',
      planName: 'ValueSaver Green Electricity (24% DD + eBill)',
      monthlyPriceEur: 115.0,
      postContractMonthlyEur: 150.0,
      contractMonths: 12,
      setupFeeEur: 0,
      keyBenefit: '25c/kWh microgeneration solar export credit + nationwide billing options',
      specs: 'Est. €1,380/yr @ 4,200 kWh · ~27.1c/kWh · €238/yr urban standing charge',
      url: 'https://www.electricireland.ie',
      tags: ['solar', '24hr', 'green']
    }
  ],
  gas: [
    {
      provider: 'Flogas',
      planName: 'Residential Natural Gas Fixed Saver',
      monthlyPriceEur: 86.5,
      postContractMonthlyEur: 118.0,
      contractMonths: 12,
      setupFeeEur: 0,
      keyBenefit: 'Competitive unit rate (~8.1c/kWh incl. VAT + carbon tax)',
      specs: 'Est. €1,038/yr @ 11,000 kWh · ~8.1c/kWh · €147/yr standing charge',
      url: 'https://www.flogas.ie',
      tags: ['fixed', 'gas', 'cheap']
    },
    {
      provider: 'Bord Gáis Energy',
      planName: 'New Customer 28% Gas Discount',
      monthlyPriceEur: 88.0,
      postContractMonthlyEur: 121.0,
      contractMonths: 12,
      setupFeeEur: 0,
      keyBenefit: 'Discounted boiler service bundle option',
      specs: 'Est. €1,056/yr @ 11,000 kWh · ~8.3c/kWh · €143/yr standing charge',
      url: 'https://www.bordgaisenergy.ie',
      tags: ['boiler', 'gas']
    },
    {
      provider: 'Energia',
      planName: 'Smart Choice Gas 25% Discount',
      monthlyPriceEur: 90.5,
      postContractMonthlyEur: 122.0,
      contractMonths: 12,
      setupFeeEur: 0,
      keyBenefit: 'Pairs cleanly with Energia EV/Smart electricity plans',
      specs: 'Est. €1,086/yr @ 11,000 kWh · ~8.5c/kWh · €151/yr standing charge',
      url: 'https://www.energia.ie',
      tags: ['gas', 'bundle']
    },
    {
      provider: 'SSE Airtricity',
      planName: '1-Year Home Gas 24% Discount',
      monthlyPriceEur: 92.0,
      postContractMonthlyEur: 120.0,
      contractMonths: 12,
      setupFeeEur: 0,
      keyBenefit: 'Simple monthly budget plan equalisation',
      specs: 'Est. €1,104/yr @ 11,000 kWh · ~8.7c/kWh · €149/yr standing charge',
      url: 'https://www.sseairtricity.com/ie/home/',
      tags: ['gas']
    }
  ],
  'dual-fuel': [
    {
      provider: 'Bord Gáis Energy',
      planName: 'Dual Fuel 33% Electricity + 28% Gas Saver',
      monthlyPriceEur: 189.0,
      postContractMonthlyEur: 268.0,
      contractMonths: 12,
      setupFeeEur: 0,
      keyBenefit: 'Single consolidated bill + extra dual-fuel discount tier',
      specs: 'Est. €2,268/yr combined (4,200 kWh elec + 11,000 kWh gas) · Direct Debit + eBill',
      url: 'https://www.bordgaisenergy.ie',
      tags: ['dual', 'bundle', 'green', 'best']
    },
    {
      provider: 'Energia',
      planName: 'Dual Fuel Smart / EV Bundle',
      monthlyPriceEur: 193.5,
      postContractMonthlyEur: 272.0,
      contractMonths: 12,
      setupFeeEur: 0,
      keyBenefit: 'Ideal for households with gas heating + electric vehicle',
      specs: 'Est. €2,322/yr combined · 100% green electricity + discounted gas',
      url: 'https://www.energia.ie',
      tags: ['dual', 'ev', 'smart']
    },
    {
      provider: 'Flogas',
      planName: 'Dual Fuel Fixed Rate Bundle',
      monthlyPriceEur: 196.0,
      postContractMonthlyEur: 265.0,
      contractMonths: 12,
      setupFeeEur: 0,
      keyBenefit: 'Predictable fixed unit rates protected from winter wholesale spikes',
      specs: 'Est. €2,352/yr combined · 12-month fixed rate certainty',
      url: 'https://www.flogas.ie',
      tags: ['dual', 'fixed']
    },
    {
      provider: 'SSE Airtricity',
      planName: 'Dual Fuel Green Home Bundle',
      monthlyPriceEur: 199.0,
      postContractMonthlyEur: 270.0,
      contractMonths: 12,
      setupFeeEur: 0,
      keyBenefit: '100% renewable electricity + level-pay monthly billing',
      specs: 'Est. €2,388/yr combined · 12-month contract',
      url: 'https://www.sseairtricity.com/ie/home/',
      tags: ['dual', 'green']
    }
  ],
  mobile: [
    {
      provider: '48 Mobile',
      planName: 'Unlimited 5G All-Rounder SIM-Only',
      monthlyPriceEur: 12.99,
      postContractMonthlyEur: 12.99,
      contractMonths: 1,
      setupFeeEur: 0,
      keyBenefit: 'Lowest 5G unlimited SIM-only price in Ireland — rolling 30-day plan',
      specs: 'Unlimited 5G Ireland data (Three network) · Unlimited calls/texts · 14GB EU roaming · No contract',
      url: 'https://48.ie',
      tags: ['5g', 'sim', 'no contract', 'cheap']
    },
    {
      provider: 'GoMo',
      planName: 'GoMo World 5G SIM-Only (For Life)',
      monthlyPriceEur: 14.99,
      postContractMonthlyEur: 14.99,
      contractMonths: 1,
      setupFeeEur: 14.99,
      keyBenefit: 'Price locked for life — never steps up after 12 months',
      specs: 'Unlimited 5G data (eir network, 120GB fair-use) · Unlimited calls/texts · 16GB EU roaming · Rolling 30-day',
      url: 'https://gomo.ie',
      tags: ['5g', 'sim', 'no contract', 'price lock', 'best']
    },
    {
      provider: 'Clear Mobile',
      planName: 'Unlimited Everything SIM-Only',
      monthlyPriceEur: 12.99,
      postContractMonthlyEur: 12.99,
      contractMonths: 1,
      setupFeeEur: 0,
      keyBenefit: 'Runs on Vodafone Ireland network with zero contract lock-in',
      specs: 'Unlimited 4G/5G data (Vodafone network, speed-managed) · Unlimited calls/texts · 14GB EU roaming',
      url: 'https://clearmobile.ie',
      tags: ['vodafone', 'sim', 'no contract', 'cheap']
    },
    {
      provider: 'Tesco Mobile Ireland',
      planName: 'Clubcard SIM-Only Unlimited 5G',
      monthlyPriceEur: 15.0,
      postContractMonthlyEur: 15.0,
      contractMonths: 12,
      setupFeeEur: 0,
      keyBenefit: 'No annual CPI price increases + double Clubcard points perks',
      specs: 'Unlimited 5G data (Three network) · Unlimited calls/texts · 17GB EU roaming',
      url: 'https://www.tescomobile.ie',
      tags: ['5g', 'sim', 'clubcard']
    },
    {
      provider: 'Vodafone Ireland',
      planName: 'RED Unlimited 5G SIM-Only',
      monthlyPriceEur: 25.0,
      postContractMonthlyEur: 35.0,
      contractMonths: 12,
      setupFeeEur: 0,
      keyBenefit: 'Uncapped full-speed Vodafone 5G + generous 35GB EU roaming',
      specs: 'Uncapped 5G speed · Unlimited calls/texts · 35GB EU data roaming',
      url: 'https://n.vodafone.ie/shop/pay-monthly-sim-only.html',
      tags: ['5g', 'roaming', 'uncapped']
    }
  ],
  savings: [
    {
      provider: 'Trade Republic',
      planName: 'ECB-Linked Instant Access EUR Cash',
      monthlyPriceEur: 0,
      contractMonths: 0,
      setupFeeEur: 0,
      keyBenefit: '3.00% Gross AER paid monthly up to €50,000 with zero lock-in',
      specs: '3.00% Gross AER (~2.01% net after 33% Irish DIRT self-declared) · Instant access · EU DGS up to €100k',
      url: 'https://traderepublic.com/en-ie',
      tags: ['instant', 'uncapped', 'high yield', 'best'],
      grossAerPct: 3.0,
      balanceCapEur: 50000,
      excessAerPct: 0
    },
    {
      provider: 'Raisin.ie (EU Partner Banks)',
      planName: '6–12 Month Fixed Term / Demand Deposit Marketplace',
      monthlyPriceEur: 0,
      contractMonths: 6,
      setupFeeEur: 0,
      keyBenefit: 'Up to 3.25% Gross AER up to €100,000 across AAA/AA EU banks',
      specs: '3.25% Gross AER (~2.18% net after 33% DIRT) · Up to €100,000 per EU bank under statutory DGS',
      url: 'https://www.raisin.ie',
      tags: ['fixed', 'high balance', 'eu', '100k'],
      grossAerPct: 3.25,
      balanceCapEur: 100000,
      excessAerPct: 3.0
    },
    {
      provider: 'Bunq',
      planName: 'Free Savings Account (MassInterest)',
      monthlyPriceEur: 0,
      contractMonths: 0,
      setupFeeEur: 0,
      keyBenefit: 'Weekly interest payouts + Dutch €100,000 DGS protection',
      specs: '2.65% Gross AER (~1.78% net after 33% DIRT) · Up to 2 withdrawals/month · Up to €100,000',
      url: 'https://www.bunq.com/en-ie',
      tags: ['instant', 'weekly', '100k'],
      grossAerPct: 2.65,
      balanceCapEur: 100000,
      excessAerPct: 0
    },
    {
      provider: 'Revolut Bank UAB (Ireland)',
      planName: 'Instant Access Savings (EUR)',
      monthlyPriceEur: 0,
      contractMonths: 0,
      setupFeeEur: 0,
      keyBenefit: 'Automatic Irish DIRT withholding at source + daily interest payouts',
      specs: '2.00%–3.00% Gross AER depending on plan (Standard ~2.00% / Ultra ~3.00%) · DIRT auto-withheld · €100k DGS',
      url: 'https://www.revolut.com/en-IE/instant-access-savings/',
      tags: ['instant', 'dirt withheld', 'revolut'],
      grossAerPct: 2.25,
      balanceCapEur: 100000,
      excessAerPct: 2.0
    },
    {
      provider: 'AIB',
      planName: 'Online Saver (Regular Monthly Saver)',
      monthlyPriceEur: 0,
      contractMonths: 0,
      setupFeeEur: 0,
      keyBenefit: '3.00% AER on monthly €10–€1,000 regular savings tier (watch tier cliff!)',
      specs: '3.00% Gross AER up to progressive monthly €1k–€12k cap; drops to 0.25% AER above cap · DIRT withheld at source',
      url: 'https://aib.ie/our-products/savings-and-deposits/online-saver',
      tags: ['irish bank', 'regular saver', 'dirt withheld'],
      grossAerPct: 3.0,
      balanceCapEur: 12000,
      excessAerPct: 0.25
    }
  ],
  insurance: [
    {
      provider: 'Aviva Ireland',
      planName: 'Online Direct Comprehensive Motor / Home',
      monthlyPriceEur: 44.0,
      postContractMonthlyEur: 64.0,
      contractMonths: 12,
      setupFeeEur: 0,
      keyBenefit: '15% online new-policy discount + multi-policy 10% reduction',
      specs: 'Est. €528/yr comprehensive benchmark · Step-back NCB protection · 24/7 breakdown rescue',
      url: 'https://www.aviva.ie',
      tags: ['car', 'motor', 'home', 'comprehensive', 'best']
    },
    {
      provider: '123.ie',
      planName: 'Smart Comprehensive / Home Value Policy',
      monthlyPriceEur: 46.5,
      postContractMonthlyEur: 66.0,
      contractMonths: 12,
      setupFeeEur: 0,
      keyBenefit: 'Competitive quotes for clean No-Claims-Bonus drivers & modern BER A/B homes',
      specs: 'Est. €558/yr benchmark · Windscreen + courtesy car cover options',
      url: 'https://www.123.ie',
      tags: ['car', 'home', 'cheap']
    },
    {
      provider: 'Allianz Ireland',
      planName: 'Direct Online Custom Cover',
      monthlyPriceEur: 49.0,
      postContractMonthlyEur: 69.0,
      contractMonths: 12,
      setupFeeEur: 0,
      keyBenefit: 'Modular add-ons — strip duplicate breakdown/key cover to cut 12%–18%',
      specs: 'Est. €588/yr benchmark · Up to 20% online discount for new policies',
      url: 'https://www.allianz.ie',
      tags: ['car', 'home', 'pet']
    },
    {
      provider: 'AXA Ireland',
      planName: 'Plus Comprehensive / Smart Home',
      monthlyPriceEur: 52.0,
      postContractMonthlyEur: 72.0,
      contractMonths: 12,
      setupFeeEur: 0,
      keyBenefit: 'Open driving options + local Irish branch claim support',
      specs: 'Est. €624/yr benchmark · 10% Fuel Card / retail partner rewards',
      url: 'https://www.axa.ie',
      tags: ['car', 'home', 'branch']
    }
  ],
  streaming: [
    {
      provider: 'Spotify Ireland',
      planName: 'Premium Duo / Family Consolidation (vs 2× Individual)',
      monthlyPriceEur: 16.99,
      postContractMonthlyEur: 23.98,
      contractMonths: 1,
      setupFeeEur: 0,
      keyBenefit: 'Saves €6.99/mo (€84/yr) vs two separate €11.99 Individual accounts',
      specs: '2 independent Premium accounts at same address (or Family 6 accounts @ €20.99/mo)',
      url: 'https://www.spotify.com/ie/premium/',
      tags: ['music', 'audio', 'spotify', 'duo', 'family']
    },
    {
      provider: 'Disney+ Ireland',
      planName: 'Standard Annual Plan (12 Months for Price of 10)',
      monthlyPriceEur: 8.33,
      postContractMonthlyEur: 9.99,
      contractMonths: 12,
      setupFeeEur: 0,
      keyBenefit: '€99.90/yr upfront (~€8.33/mo) — saves 17% vs monthly €9.99/€13.99 billing',
      specs: '1080p Full HD · 2 concurrent streams · Ad-free downloads',
      url: 'https://www.disneyplus.com/en-ie',
      tags: ['video', 'disney', 'annual']
    },
    {
      provider: 'Apple One Ireland',
      planName: 'Individual / Family All-in-One Bundle',
      monthlyPriceEur: 19.95,
      postContractMonthlyEur: 31.96,
      contractMonths: 1,
      setupFeeEur: 0,
      keyBenefit: 'Replaces separate Apple Music + Apple TV+ + iCloud+ + Arcade charges',
      specs: 'Apple Music + TV+ + Arcade + iCloud+ (50GB Individual €19.95 / 200GB Family €25.95 shared with 5 people)',
      url: 'https://www.apple.com/ie/apple-one/',
      tags: ['apple', 'music', 'icloud', 'video', 'bundle']
    },
    {
      provider: 'Amazon Prime (IE)',
      planName: 'Annual Prime Membership (Prime Video + Free Delivery)',
      monthlyPriceEur: 8.99,
      postContractMonthlyEur: 11.49,
      contractMonths: 1,
      setupFeeEur: 0,
      keyBenefit: 'Includes Prime Video, Deliveroo Plus Silver, and free fast Irish delivery',
      specs: 'Prime Video + Prime Gaming + free delivery + Deliveroo Plus perk (eliminates separate delivery sub)',
      url: 'https://www.amazon.ie',
      tags: ['video', 'delivery', 'amazon', 'deliveroo']
    },
    {
      provider: 'Netflix Ireland',
      planName: 'Standard HD (vs Legacy 4K Premium Downgrade)',
      monthlyPriceEur: 14.99,
      postContractMonthlyEur: 20.99,
      contractMonths: 1,
      setupFeeEur: 0,
      keyBenefit: 'Downgrading unused 4-screen €20.99 Premium to €14.99 Standard saves €72/yr instantly',
      specs: '1080p Full HD · 2 simultaneous devices · Ad-free',
      url: 'https://www.netflix.com/ie/',
      tags: ['video', 'netflix']
    }
  ]
};

const SWITCHING_TIPS: Record<PriceCompareCategory, string[]> = {
  broadband: [
    'Check your Eircode on SIRO, NBI, and open eir — multiple retailers sell over the exact same physical fibre cable at €25–€35/mo lower rates.',
    'Confirm you are past your initial 12-month minimum term before switching to avoid early cease charges.',
    'Set a calendar reminder (or Broc alert) for Month 11 before the promotional rate steps up to €60–€75/mo.'
  ],
  electricity: [
    'Have your 11-digit MPRN and a fresh meter reading ready — ESB Networks handles the switch remotely with zero power interruption.',
    'Compare total annual cost (unit rate + standing charge + PSO + 9% VAT), especially if you are on a Rural standing charge.',
    'Note: activating a Time-of-Use Smart Tariff is one-way (you cannot revert to legacy non-smart 24hr registers, though flat Smart 24hr plans exist).'
  ],
  gas: [
    'Have your 7-digit GPRN ready — Gas Networks Ireland switches billing supplier seamlessly with no pipe work.',
    'Always switch or re-contract in September/October before winter space-heating consumption peaks.'
  ],
  'dual-fuel': [
    'Splitting electricity (e.g. Yuno / Energia EV) and gas (e.g. Flogas) across two specialist suppliers sometimes beats a single Dual-Fuel bundle by €60–€110/yr — check both!',
    'Ensure Direct Debit and Paperless eBilling are toggled on, as suppliers strip 10%–20% of the headline discount without them.'
  ],
  mobile: [
    'Request your 30-day PAC/porting code via text once out of handset contract — number porting to GoMo, 48, or Clear Mobile takes under 2 hours.',
    'Buying a phone SIM-free + a €12.99–€14.99 SIM-only plan typically saves €350–€550 over a 24-month €55/mo bill-pay contract.'
  ],
  savings: [
    'Irish DIRT (Deposit Interest Retention Tax) is 33% on deposit interest. Irish banks deduct DIRT at source; EU platforms like Trade Republic or Bunq pay gross so you declare interest via Revenue myAccount Form 12.',
    'Watch out for "Regular Saver" balance tier cliffs (e.g. 3.00% up to €12k dropping to 0.25% on excess balances).',
    'Verify statutory EU Deposit Guarantee Scheme (DGS) protection up to €100,000 per person, per banking licence.'
  ],
  insurance: [
    'Never auto-renew motor or home insurance: Central Bank of Ireland rules ban price-walking on Year 2+, yet new-business online discounts (15%–20%) still regularly beat renewals.',
    'For home buildings cover, insure for the SCSI.ie Chartered Surveyors rebuild cost rather than market sale price — over-insuring for land value inflates premiums unnecessarily.'
  ],
  streaming: [
    'Rotate single-show video platforms (Netflix, Disney+, NOW, Apple TV+) one at a time rather than paying 4 subscriptions simultaneously.',
    'Check if your mobile/broadband plan (eir, Sky, Three, Revolut Premium/Metal) or Amazon Prime (Deliveroo Plus) already bundles a service you pay for separately.'
  ]
};

const REFERENCE_CATALOG_PERIOD = 'Q4 2026 Indicative Irish Reference Schedule';
const INFORMATIONAL_DISCLAIMER =
  'Indicative Irish market reference benchmarks (CRU 4,200 kWh electricity / 11,000 kWh gas, ComReg, and CCPC public schedules). Informational comparison only — not live binding supplier quotes or regulated financial, deposit, or insurance advice. Verify current rates and eligibility directly with providers or official Irish bodies (cru.ie, comreg.ie, ccpc.ie).';

const OUT_OF_SCOPE_HEALTHCARE_RE =
  /\b(health\s*insurance|medical\s*insurance|health\s*plan|health\s*plans|health\s*cover|medical\s*cover|healthcare|health\s*care|medical\s*care|medical|vhi|laya|irish\s*life\s*health|healthia|hia\.ie|\bhia\b|dental\s*insurance|dental\s*cover|dental\s*plan|hospital\s*plan|hospital\s*cover|gp\s*visit|maternity\s*cover|outpatient|inpatient)\b/i;

const OUT_OF_SCOPE_RETAIL_RE =
  /\b(iphone|ipad|macbook|laptop|headphones|airpods|tv\s*set|playstation|xbox|nintendo|fridge|washing\s*machine|shoes|clothes|flight|flights|hotel|hotels|airbnb|car\s*hire|groceries|supermarket|tesco\s*food|stock|stocks|etf|crypto|bitcoin|nvidia|shares|mortgage\s*broker)\b/i;

export function inferPriceCategory(queryOrCategory: string): PriceCompareCategory {
  const q = String(queryOrCategory || '').toLowerCase().trim();
  if (q === 'broadband' || q === 'electricity' || q === 'gas' || q === 'dual-fuel' || q === 'mobile' || q === 'savings' || q === 'insurance' || q === 'streaming') {
    return q;
  }
  if (/\b(dual\s*fuel|elec.*gas|gas.*elec)\b/.test(q)) return 'dual-fuel';
  if (/\b(broadband|fibre|fiber|wifi|wi-fi|internet|ftth|siro|nbi|virgin|digiweb|pure\s*telecom)\b/.test(q)) return 'broadband';
  if (/\b(gas|gprn|flogas|boiler)\b/.test(q) && !/\belectric/.test(q)) return 'gas';
  if (/\b(electric|electricity|energy|power|mprn|kwh|ev\s*rate|night\s*rate|yuno|energia|airtricity|bord\s*g[aá]is)\b/.test(q)) return 'electricity';
  if (/\b(mobile|sim|phone\s*plan|5g|gomo|clear\s*mobile|48\.ie|tesco\s*mobile|roaming)\b/.test(q)) return 'mobile';
  if (/\b(saving|savings|deposit|aer|interest|dirt|idle\s*cash|trade\s*republic|raisin|bunq)\b/.test(q)) return 'savings';
  if (/\b(insurance|car\s*cover|motor|home\s*insurance|house\s*insurance|buildings\s*cover|aviva|axa|allianz|123\.ie)\b/.test(q)) return 'insurance';
  if (/\b(stream|streaming|subscription|netflix|spotify|disney|apple\s*one|youtube|prime)\b/.test(q)) return 'streaming';
  return 'broadband';
}

export function listPriceCompareCategories(): Array<{
  category: PriceCompareCategory;
  label: string;
  typicalOutOfContractMonthlyEur: number;
  providerCount: number;
}> {
  return (Object.keys(CATALOG) as PriceCompareCategory[]).map(cat => ({
    category: cat,
    label: CATEGORY_LABELS[cat],
    typicalOutOfContractMonthlyEur: OUT_OF_CONTRACT_BENCHMARKS[cat],
    providerCount: CATALOG[cat].length
  }));
}

export function comparePrices(params: {
  query?: string;
  category?: PriceCompareCategory;
  currentProvider?: string;
  currentMonthlySpend?: number;
  depositBalanceEur?: number;
  currentAerPct?: number;
  preferences?: string;
}): PriceComparisonResult {
  const rawQuery = (params.query || params.category || 'broadband').trim();
  const combinedText = `${rawQuery} ${params.preferences || ''}`.trim();
  const resolvedCategory = params.category || inferPriceCategory(combinedText);
  const fullInspectionText = `${rawQuery} ${params.preferences || ''} ${params.currentProvider || ''}`.trim();

  // Strictly block any health/medical insurance or healthcare plan queries across all categories
  if (OUT_OF_SCOPE_HEALTHCARE_RE.test(fullInspectionText)) {
    return {
      query: rawQuery,
      resolvedCategory,
      categoryLabel: CATEGORY_LABELS[resolvedCategory],
      currency: 'EUR',
      currentMonthlyBenchmarkEur: 0,
      topPick: 'Out of Scope',
      topPickPlan: 'Health & Medical Insurance Not Supported',
      topPickMonthlyEur: 0,
      estimatedMonthlySavingsEur: 0,
      estimatedAnnualSavingsEur: 0,
      topPickRationale:
        'Broc does not support health or medical insurance comparisons, healthcare plans, or medical workflows. Within `compare_prices`, `category="insurance"` covers non-medical Irish home and motor property insurance reference benchmarks only.',
      switchingTips: [],
      offers: [],
      markdownReport:
        'Out of scope for `compare_prices`: health and medical insurance comparisons (including VHI, Laya, Irish Life Health, and HIA plans) and healthcare workflows are not supported. `category="insurance"` benchmarks non-medical Irish home and motor property insurance only.',
      referenceCatalogPeriod: REFERENCE_CATALOG_PERIOD,
      disclaimer: INFORMATIONAL_DISCLAIMER,
      outOfScope: true,
      generatedAt: new Date().toISOString()
    };
  }

  // Reject out-of-scope retail/travel/investment shopping queries cleanly instead of silently returning broadband
  if (
    OUT_OF_SCOPE_RETAIL_RE.test(rawQuery) &&
    !/\b(broadband|fibre|electricity|gas|dual[-\s]*fuel|sim|mobile|saving|deposit|dirt|insurance|netflix|spotify|disney|apple\s*one|streaming)\b/i.test(
      rawQuery
    )
  ) {
    return {
      query: rawQuery,
      resolvedCategory,
      categoryLabel: CATEGORY_LABELS[resolvedCategory],
      currency: 'EUR',
      currentMonthlyBenchmarkEur: 0,
      topPick: 'Out of Scope',
      topPickPlan: 'Unsupported Retail / Non-Bill Category',
      topPickMonthlyEur: 0,
      estimatedMonthlySavingsEur: 0,
      estimatedAnnualSavingsEur: 0,
      topPickRationale:
        'This tool only benchmarks the 8 supported Irish household recurring bill and deposit DIRT categories (broadband, electricity, gas, dual-fuel, mobile, savings, insurance, streaming).',
      switchingTips: [],
      offers: [],
      markdownReport:
        'Out of scope for `compare_prices`: this tool only benchmarks indicative Irish household recurring bill categories (`broadband`, `electricity`, `gas`, `dual-fuel`, `mobile`, `savings`, `insurance`, `streaming`) and does not compare retail goods, travel, or investment securities.',
      referenceCatalogPeriod: REFERENCE_CATALOG_PERIOD,
      disclaimer: INFORMATIONAL_DISCLAIMER,
      outOfScope: true,
      generatedAt: new Date().toISOString()
    };
  }

  const seeds = CATALOG[resolvedCategory];
  const prefText = combinedText.toLowerCase();
  const currentProvNorm = (params.currentProvider || '').trim().toLowerCase();

  // Savings comparison works on yield gained rather than bill cost reduced
  if (resolvedCategory === 'savings') {
    const balance = params.depositBalanceEur && params.depositBalanceEur > 0 ? params.depositBalanceEur : 10000;
    const baselineAer = params.currentAerPct !== undefined && params.currentAerPct >= 0 ? params.currentAerPct : 0.25;
    const baselineAnnualGross = balance * (baselineAer / 100);

    const offers: PriceOffer[] = seeds
      .map(s => {
        const grossRate = s.grossAerPct ?? 2.5;
        const cap = s.balanceCapEur ?? balance;
        const excessRate = s.excessAerPct ?? 0;
        const cappedBal = Math.min(balance, cap);
        const excessBal = Math.max(0, balance - cap);
        const annualGrossInterest = cappedBal * (grossRate / 100) + excessBal * (excessRate / 100);
        const annualNetInterest = annualGrossInterest * 0.67; // Net of 33% Irish DIRT
        const extraAnnualGross = Math.max(0, Math.round(annualGrossInterest - baselineAnnualGross));
        const extraMonthlyGross = Math.round(extraAnnualGross / 12);
        const netEffectivePct = Number(((annualNetInterest / balance) * 100).toFixed(2));

        return {
          provider: s.provider,
          planName: s.planName,
          monthlyPriceEur: Math.round(annualGrossInterest / 12),
          annualCostEur: Math.round(annualGrossInterest),
          priceDisplay: `${grossRate.toFixed(2)}% Gross AER (~€${Math.round(annualGrossInterest)}/yr gross)`,
          contractMonths: s.contractMonths,
          setupFeeEur: 0,
          keyBenefit: s.keyBenefit,
          specs: s.specs,
          url: s.url,
          isBestDeal: false,
          estimatedMonthlySavingsEur: extraMonthlyGross,
          estimatedAnnualSavingsEur: extraAnnualGross,
          grossAerPct: grossRate,
          netAfterDirtPct: netEffectivePct,
          balanceCapNote:
            balance > cap
              ? `Note: €${(balance - cap).toLocaleString('en-IE')} exceeds €${cap.toLocaleString('en-IE')} cap (${excessRate}% on excess)`
              : s.balanceCapEur
                ? `Up to €${s.balanceCapEur.toLocaleString('en-IE')}`
                : 'Uncapped'
        };
      })
      .sort((a, b) => (b.estimatedAnnualSavingsEur ?? 0) - (a.estimatedAnnualSavingsEur ?? 0));

    if (offers.length > 0) offers[0].isBestDeal = true;
    const winner = offers[0];

    const mdLines = [
      `### Irish Deposit & 33% DIRT Yield Reference Benchmark (${REFERENCE_CATALOG_PERIOD})`,
      `Modelling indicative yields on **€${balance.toLocaleString('en-IE')}** vs baseline **${baselineAer.toFixed(2)}% AER** (~€${Math.round(baselineAnnualGross)}/yr gross):`,
      '',
      '| Provider | Account Tier | Indicative Gross Rate | Est. Net (after 33% DIRT) | Annual Difference | Notes |',
      '| :--- | :--- | :--- | :--- | :--- | :--- |',
      ...offers.map(
        o =>
          `| ${o.isBestDeal ? `**${o.provider} (Highest Net Reference)**` : o.provider} | ${o.planName} | ${o.priceDisplay} | ${o.netAfterDirtPct}% net | **+€${o.estimatedAnnualSavingsEur}/yr** | ${o.keyBenefit} |`
      ),
      '',
      `**Highest Net Reference Yield — ${winner.provider} (${winner.planName}):** Indicative ~€${winner.annualCostEur}/yr gross (+€${winner.estimatedAnnualSavingsEur}/yr above a ${baselineAer.toFixed(2)}% baseline before 33% DIRT).`,
      '',
      `> *${INFORMATIONAL_DISCLAIMER}*`
    ];

    return {
      query: rawQuery,
      resolvedCategory,
      categoryLabel: CATEGORY_LABELS[resolvedCategory],
      currency: 'EUR',
      currentProvider: params.currentProvider,
      currentMonthlyBenchmarkEur: Math.round(baselineAnnualGross / 12),
      depositBalanceEur: balance,
      topPick: winner.provider,
      topPickPlan: winner.planName,
      topPickMonthlyEur: winner.monthlyPriceEur,
      estimatedMonthlySavingsEur: winner.estimatedMonthlySavingsEur ?? 0,
      estimatedAnnualSavingsEur: winner.estimatedAnnualSavingsEur ?? 0,
      topPickRationale: `On a €${balance.toLocaleString('en-IE')} balance in Broc's ${REFERENCE_CATALOG_PERIOD}, ${winner.provider} (${winner.planName}) shows the highest indicative annual return (~€${winner.annualCostEur}/yr gross, ${winner.netAfterDirtPct}% net after 33% Irish DIRT), ~€${winner.estimatedAnnualSavingsEur}/yr above a ${baselineAer.toFixed(2)}% baseline.`,
      switchingTips: SWITCHING_TIPS.savings,
      offers,
      markdownReport: mdLines.join('\n'),
      referenceCatalogPeriod: REFERENCE_CATALOG_PERIOD,
      disclaimer: INFORMATIONAL_DISCLAIMER,
      generatedAt: new Date().toISOString()
    };
  }

  // Standard bill / subscription / insurance comparison
  const benchmarkMonthly =
    params.currentMonthlySpend && params.currentMonthlySpend > 0
      ? params.currentMonthlySpend
      : OUT_OF_CONTRACT_BENCHMARKS[resolvedCategory];

  const scoredOffers = seeds.map(s => {
    const annualCost = Math.round((s.monthlyPriceEur * 12 + s.setupFeeEur) * 100) / 100;
    const effectiveMo = annualCost / 12;
    const monthlySavings = Math.max(0, Math.round((benchmarkMonthly - effectiveMo) * 100) / 100);
    const annualSavings = Math.max(0, Math.round(monthlySavings * 12));

    // Score by effective cost + preference tag matches + avoid recommending user's current provider unless switching plan tier
    let rankScore = 200 - effectiveMo;
    for (const tag of s.tags) {
      if (prefText.includes(tag)) rankScore += 18;
    }
    if (currentProvNorm && s.provider.toLowerCase().includes(currentProvNorm)) {
      rankScore -= 25; // Acquisition discounts usually require switching away from current supplier
    }

    const offer: PriceOffer = {
      provider: s.provider,
      planName: s.planName,
      monthlyPriceEur: s.monthlyPriceEur,
      annualCostEur: Math.round(annualCost),
      priceDisplay:
        s.setupFeeEur > 0
          ? `€${s.monthlyPriceEur.toFixed(2)}/mo (+€${s.setupFeeEur.toFixed(2)} setup)`
          : `€${s.monthlyPriceEur.toFixed(2)}/mo`,
      postContractPriceStr: s.postContractMonthlyEur ? `€${s.postContractMonthlyEur.toFixed(2)}/mo after ${s.contractMonths}m` : undefined,
      contractMonths: s.contractMonths,
      setupFeeEur: s.setupFeeEur,
      keyBenefit: s.keyBenefit,
      specs: s.specs,
      url: s.url,
      isBestDeal: false,
      estimatedMonthlySavingsEur: Math.round(monthlySavings),
      estimatedAnnualSavingsEur: annualSavings
    };

    return { offer, rankScore };
  });

  scoredOffers.sort((a, b) => b.rankScore - a.rankScore);
  const offers = scoredOffers.map(x => x.offer);
  if (offers.length > 0) offers[0].isBestDeal = true;

  const winner = offers[0];
  const baselineNote = params.currentMonthlySpend
    ? `your current **€${benchmarkMonthly.toFixed(2)}/mo** spend${params.currentProvider ? ` with ${params.currentProvider}` : ''}`
    : `typical Irish out-of-contract benchmark (**€${benchmarkMonthly.toFixed(2)}/mo**)`;

  const mdLines = [
    `### Irish Household Tariff Reference Benchmark — ${CATEGORY_LABELS[resolvedCategory]} (${REFERENCE_CATALOG_PERIOD})`,
    `Benchmarked against ${baselineNote}:`,
    '',
    '| Provider | Reference Plan | Indicative Monthly | Year-1 Total | Indicative Diff / Yr | Tariff Notes |',
    '| :--- | :--- | :--- | :--- | :--- | :--- |',
    ...offers.map(
      o =>
        `| ${o.isBestDeal ? `**${o.provider} (Lowest Reference Cost)**` : o.provider} | ${o.planName} | ${o.priceDisplay} | €${o.annualCostEur}/yr | **€${o.estimatedAnnualSavingsEur}/yr** | ${o.keyBenefit} |`
    ),
    '',
    `**Lowest Reference Cost in Catalog — ${winner.provider} (${winner.planName} at ${winner.priceDisplay}):** Indicative difference of ~**€${winner.estimatedMonthlySavingsEur}/mo** (**€${winner.estimatedAnnualSavingsEur}/yr**) against baseline (${winner.specs}).`,
    '',
    `> *${INFORMATIONAL_DISCLAIMER}*`
  ];

  return {
    query: rawQuery,
    resolvedCategory,
    categoryLabel: CATEGORY_LABELS[resolvedCategory],
    currency: 'EUR',
    currentProvider: params.currentProvider,
    currentMonthlyBenchmarkEur: benchmarkMonthly,
    topPick: winner.provider,
    topPickPlan: winner.planName,
    topPickMonthlyEur: winner.monthlyPriceEur,
    estimatedMonthlySavingsEur: winner.estimatedMonthlySavingsEur ?? 0,
    estimatedAnnualSavingsEur: winner.estimatedAnnualSavingsEur ?? 0,
    topPickRationale: `In Broc's ${REFERENCE_CATALOG_PERIOD}, ${winner.provider}'s ${winner.planName} (${winner.priceDisplay}) is the lowest-cost matching reference plan${params.preferences ? ` for "${params.preferences}"` : ''}, showing an indicative difference of ~€${winner.estimatedMonthlySavingsEur}/mo (€${winner.estimatedAnnualSavingsEur}/yr) vs €${benchmarkMonthly.toFixed(2)}/mo. ${winner.keyBenefit}.`,
    switchingTips: SWITCHING_TIPS[resolvedCategory],
    offers,
    markdownReport: mdLines.join('\n'),
    referenceCatalogPeriod: REFERENCE_CATALOG_PERIOD,
    disclaimer: INFORMATIONAL_DISCLAIMER,
    generatedAt: new Date().toISOString()
  };
}

