import { buildBrocPersonalizedBridgeMarkdown } from './broc-messaging.js';

export interface DataLabWidgetPayload {
  toolId: string;
  agent: 'clara' | 'clive';
  title: string;
  subtitle: string;
  pillText: string;
  interactiveUrl: string;
  canonicalUrl: string;
  interactiveCtaLabel: string;
  kpis: Array<{ label: string; value: string; sub?: string; tone?: 'emerald' | 'amber' | 'danger' | 'default' }>;
  bars?: Array<{ label: string; valueText: string; pct: number; color: string; sub?: string }>;
  tableHeaders: string[];
  tableRows: Array<{ cells: string[]; highlight?: boolean }>;
  agentTip: string;
  dataSources: string[];
}

// ─── 1. OFFICIAL 2012–2026 IRISH PAYE, USC & PRSI ENGINE ─────────────────────

interface TaxSchedule {
  year: number;
  singleStandardBand: number;
  coupleDualMaxBand: number;
  coupleSingleIncomeBand: number;
  singleCredits: number;
  coupleDualCredits: number;
  marriedPersonalCredit: number;
  employeeCredit: number;
  homeCarerCreditMax: number;
  prsiRate: number;
  uscExemptLimit: number;
  uscBands: Array<{ limit: number; rate: number }>;
}

const TAX_SCHEDULES: Record<number, TaxSchedule> = {
  2012: { year: 2012, singleStandardBand: 32800, coupleDualMaxBand: 65600, coupleSingleIncomeBand: 41800, singleCredits: 3300, coupleDualCredits: 6600, marriedPersonalCredit: 3300, employeeCredit: 1650, homeCarerCreditMax: 810, prsiRate: 0.04, uscExemptLimit: 10036, uscBands: [{ limit: 10036, rate: 0.02 }, { limit: 16016, rate: 0.04 }, { limit: Infinity, rate: 0.07 }] },
  2014: { year: 2014, singleStandardBand: 32800, coupleDualMaxBand: 65600, coupleSingleIncomeBand: 41800, singleCredits: 3300, coupleDualCredits: 6600, marriedPersonalCredit: 3300, employeeCredit: 1650, homeCarerCreditMax: 810, prsiRate: 0.04, uscExemptLimit: 10036, uscBands: [{ limit: 10036, rate: 0.02 }, { limit: 16016, rate: 0.04 }, { limit: Infinity, rate: 0.07 }] },
  2016: { year: 2016, singleStandardBand: 33800, coupleDualMaxBand: 67600, coupleSingleIncomeBand: 42800, singleCredits: 3300, coupleDualCredits: 6600, marriedPersonalCredit: 3300, employeeCredit: 1650, homeCarerCreditMax: 1000, prsiRate: 0.04, uscExemptLimit: 13000, uscBands: [{ limit: 12012, rate: 0.01 }, { limit: 18668, rate: 0.03 }, { limit: 70044, rate: 0.055 }, { limit: Infinity, rate: 0.08 }] },
  2018: { year: 2018, singleStandardBand: 34550, coupleDualMaxBand: 69100, coupleSingleIncomeBand: 43550, singleCredits: 3300, coupleDualCredits: 6600, marriedPersonalCredit: 3300, employeeCredit: 1650, homeCarerCreditMax: 1200, prsiRate: 0.04, uscExemptLimit: 13000, uscBands: [{ limit: 12012, rate: 0.005 }, { limit: 19372, rate: 0.02 }, { limit: 70044, rate: 0.0475 }, { limit: Infinity, rate: 0.08 }] },
  2020: { year: 2020, singleStandardBand: 35300, coupleDualMaxBand: 70600, coupleSingleIncomeBand: 44300, singleCredits: 3300, coupleDualCredits: 6600, marriedPersonalCredit: 3300, employeeCredit: 1650, homeCarerCreditMax: 1600, prsiRate: 0.04, uscExemptLimit: 13000, uscBands: [{ limit: 12012, rate: 0.005 }, { limit: 20484, rate: 0.02 }, { limit: 70044, rate: 0.045 }, { limit: Infinity, rate: 0.08 }] },
  2022: { year: 2022, singleStandardBand: 36800, coupleDualMaxBand: 73600, coupleSingleIncomeBand: 45800, singleCredits: 3400, coupleDualCredits: 6800, marriedPersonalCredit: 3400, employeeCredit: 1700, homeCarerCreditMax: 1600, prsiRate: 0.04, uscExemptLimit: 13000, uscBands: [{ limit: 12012, rate: 0.005 }, { limit: 21295, rate: 0.02 }, { limit: 70044, rate: 0.045 }, { limit: Infinity, rate: 0.08 }] },
  2024: { year: 2024, singleStandardBand: 42000, coupleDualMaxBand: 84000, coupleSingleIncomeBand: 51000, singleCredits: 3750, coupleDualCredits: 7500, marriedPersonalCredit: 3750, employeeCredit: 1875, homeCarerCreditMax: 1800, prsiRate: 0.04025, uscExemptLimit: 13000, uscBands: [{ limit: 12012, rate: 0.005 }, { limit: 25760, rate: 0.02 }, { limit: 70044, rate: 0.04 }, { limit: Infinity, rate: 0.08 }] },
  2025: { year: 2025, singleStandardBand: 44000, coupleDualMaxBand: 88000, coupleSingleIncomeBand: 53000, singleCredits: 4000, coupleDualCredits: 8000, marriedPersonalCredit: 4000, employeeCredit: 2000, homeCarerCreditMax: 1950, prsiRate: 0.04125, uscExemptLimit: 13000, uscBands: [{ limit: 12012, rate: 0.005 }, { limit: 27382, rate: 0.02 }, { limit: 70044, rate: 0.03 }, { limit: Infinity, rate: 0.08 }] },
  2026: { year: 2026, singleStandardBand: 44000, coupleDualMaxBand: 88000, coupleSingleIncomeBand: 53000, singleCredits: 4000, coupleDualCredits: 8000, marriedPersonalCredit: 4000, employeeCredit: 2000, homeCarerCreditMax: 1950, prsiRate: 0.042, uscExemptLimit: 13000, uscBands: [{ limit: 12012, rate: 0.005 }, { limit: 28700, rate: 0.02 }, { limit: 70044, rate: 0.03 }, { limit: Infinity, rate: 0.08 }] }
};

function getTaxSchedule(year = 2026): TaxSchedule {
  if (TAX_SCHEDULES[year]) return TAX_SCHEDULES[year];
  const years = Object.keys(TAX_SCHEDULES).map(Number).sort((a, b) => a - b);
  let chosen = years[0];
  for (const y of years) if (y <= year) chosen = y;
  return { ...TAX_SCHEDULES[chosen], year };
}

function calcUsc(gross: number, s: TaxSchedule): number {
  if (gross <= s.uscExemptLimit) return 0;
  let rem = gross;
  let prev = 0;
  let total = 0;
  for (const b of s.uscBands) {
    const width = b.limit === Infinity ? rem : Math.max(0, b.limit - prev);
    const slice = Math.min(rem, width);
    total += slice * b.rate;
    rem -= slice;
    prev = b.limit;
    if (rem <= 0) break;
  }
  return total;
}

function calcPrsi(gross: number, s: TaxSchedule): number {
  const wk = gross / 52;
  if (wk <= 352) return 0;
  let prsiWk = wk * s.prsiRate;
  if (wk <= 424) {
    const credit = Math.max(0, 12 - (wk - 352.01) / 6);
    prsiWk = Math.max(0, prsiWk - credit);
  }
  return prsiWk * 52;
}

function calcPaye(gross: number, stdBand: number, credits: number): number {
  const g = Math.max(0, gross);
  return Math.max(0, Math.min(g, stdBand) * 0.2 + Math.max(0, g - stdBand) * 0.4 - credits);
}

export function calculateIrishTakeHomePay(
  grossAnnual: number,
  filingStatus: 'single' | 'couple_dual' = 'single',
  year = 2026
) {
  const g = Math.max(0, grossAnnual);
  const s = getTaxSchedule(year);
  let paye = 0;
  let usc = 0;
  let prsi = 0;
  if (filingStatus === 'single') {
    paye = calcPaye(g, s.singleStandardBand, s.singleCredits);
    usc = calcUsc(g, s);
    prsi = calcPrsi(g, s);
  } else {
    const half = g / 2;
    paye = calcPaye(g, s.coupleDualMaxBand, s.coupleDualCredits);
    usc = calcUsc(half, s) * 2;
    prsi = calcPrsi(half, s) * 2;
  }
  const totalTax = paye + usc + prsi;
  const netAnnual = Math.max(0, g - totalTax);
  const step = 100;
  const taxPlus =
    filingStatus === 'single'
      ? calcPaye(g + step, s.singleStandardBand, s.singleCredits) + calcUsc(g + step, s) + calcPrsi(g + step, s)
      : calcPaye(g + step, s.coupleDualMaxBand, s.coupleDualCredits) + calcUsc((g + step) / 2, s) * 2 + calcPrsi((g + step) / 2, s) * 2;
  const marginalTaxRate = g > 0 ? Math.min(0.65, Math.max(0, (taxPlus - totalTax) / step)) : 0;

  return {
    year,
    filingStatus,
    grossAnnual: Math.round(g),
    incomeTax: Math.round(paye),
    usc: Math.round(usc),
    prsi: Math.round(prsi),
    totalTax: Math.round(totalTax),
    netAnnual: Math.round(netAnnual),
    netMonthly: Math.round(netAnnual / 12),
    effectiveTaxRate: g > 0 ? Number((totalTax / g).toFixed(4)) : 0,
    marginalTaxRate: Number(marginalTaxRate.toFixed(4))
  };
}

function calculateJointAssessmentTax(p1Gross: number, p2Gross: number, hasChildren = true, year = 2026) {
  const g1 = Math.max(0, p1Gross);
  const g2 = Math.max(0, p2Gross);
  const totalGross = g1 + g2;
  const lower = Math.min(g1, g2);
  const s = getTaxSchedule(year);
  const empCredits = (g1 > 0 ? Math.min(s.employeeCredit, g1 * 0.2) : 0) + (g2 > 0 ? Math.min(s.employeeCredit, g2 * 0.2) : 0);
  const dualBand = Math.min(s.coupleDualMaxBand, s.coupleSingleIncomeBand + Math.min(lower, 35000));
  const taxStandardDual = calcPaye(totalGross, dualBand, s.marriedPersonalCredit + empCredits);

  let homeCarer = 0;
  if (hasChildren && lower < 11100) {
    homeCarer = lower <= 7200 ? s.homeCarerCreditMax : Math.max(0, s.homeCarerCreditMax - (lower - 7200) * 0.5);
  }
  const taxWithHomeCarer = calcPaye(totalGross, s.coupleSingleIncomeBand, s.marriedPersonalCredit + empCredits + homeCarer);
  const usedHomeCarer = homeCarer > 0 && taxWithHomeCarer < taxStandardDual;
  const paye = usedHomeCarer ? taxWithHomeCarer : taxStandardDual;
  const usc = calcUsc(g1, s) + calcUsc(g2, s);
  const prsi = calcPrsi(g1, s) + calcPrsi(g2, s);
  const totalTax = paye + usc + prsi;
  const netAnnual = Math.max(0, totalGross - totalTax);
  return {
    incomeTax: Math.round(paye),
    usc: Math.round(usc),
    prsi: Math.round(prsi),
    totalTax: Math.round(totalTax),
    netAnnual: Math.round(netAnnual),
    netMonthly: Math.round(netAnnual / 12),
    usedHomeCarerCredit: usedHomeCarer,
    homeCarerCreditAmount: usedHomeCarer ? Math.round(homeCarer) : 0
  };
}

function solveGrossForTargetNetShare(monthlyHousingCost: number, maxNetShare = 0.3, filingStatus: 'single' | 'couple_dual' = 'single', year = 2026): number {
  if (monthlyHousingCost <= 0) return 0;
  const neededNetMo = monthlyHousingCost / maxNetShare;
  let lo = neededNetMo * 12;
  let hi = neededNetMo * 12 * 3.2;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (calculateIrishTakeHomePay(mid, filingStatus, year).netMonthly < neededNetMo) lo = mid;
    else hi = mid;
  }
  return Math.round((lo + hi) / 2 / 500) * 500;
}

function fmtEur(n: number, signed = false): string {
  const r = Math.round(n);
  const abs = Math.abs(r).toLocaleString('en-IE');
  return r < 0 ? `-€${abs}` : signed && r > 0 ? `+€${abs}` : `€${abs}`;
}

// ─── 2. DUBLIN RENT & MORTGAGE REALITY MAPS (28 ZONES, 2012–2026) ─────────────

export interface DublinZoneData {
  id: string;
  code: string;
  name: string;
  neighbourhoods: string;
  eircodeKey: string;
  region: 'Northside' | 'Southside' | 'Commuter Belt';
  rent2026New1Bed: number;
  rent2026New2Bed: number;
  rent2026New3Bed: number;
  existingRatio: number;
  price2026All: number;
  price2026House: number;
  price2026Apt: number;
  rentGrowthTilt: number;
  priceGrowthTilt: number;
}

export const DUBLIN_ZONES: DublinZoneData[] = [
  { id: 'D1', code: 'D1', name: 'Dublin 1', neighbourhoods: 'IFSC, North Wall, O’Connell St, Mountjoy', eircodeKey: 'D01', region: 'Northside', rent2026New1Bed: 2050, rent2026New2Bed: 2580, rent2026New3Bed: 2950, existingRatio: 0.81, price2026All: 375000, price2026House: 435000, price2026Apt: 345000, rentGrowthTilt: 1.04, priceGrowthTilt: 1.03 },
  { id: 'D3', code: 'D3', name: 'Dublin 3', neighbourhoods: 'Clontarf, Fairview, Marino, East Wall', eircodeKey: 'D03', region: 'Northside', rent2026New1Bed: 1960, rent2026New2Bed: 2490, rent2026New3Bed: 2920, existingRatio: 0.82, price2026All: 565000, price2026House: 620000, price2026Apt: 390000, rentGrowthTilt: 1.02, priceGrowthTilt: 1.04 },
  { id: 'D5', code: 'D5', name: 'Dublin 5', neighbourhoods: 'Raheny, Artane, Killester, Harmonstown', eircodeKey: 'D05', region: 'Northside', rent2026New1Bed: 1790, rent2026New2Bed: 2290, rent2026New3Bed: 2680, existingRatio: 0.83, price2026All: 495000, price2026House: 530000, price2026Apt: 355000, rentGrowthTilt: 0.99, priceGrowthTilt: 1.01 },
  { id: 'D7', code: 'D7', name: 'Dublin 7', neighbourhoods: 'Stoneybatter, Smithfield, Phibsborough, Cabra', eircodeKey: 'D07', region: 'Northside', rent2026New1Bed: 1980, rent2026New2Bed: 2520, rent2026New3Bed: 2890, existingRatio: 0.81, price2026All: 470000, price2026House: 515000, price2026Apt: 365000, rentGrowthTilt: 1.06, priceGrowthTilt: 1.07 },
  { id: 'D9', code: 'D9', name: 'Dublin 9', neighbourhoods: 'Drumcondra, Glasnevin, Santry, Whitehall', eircodeKey: 'D09', region: 'Northside', rent2026New1Bed: 1850, rent2026New2Bed: 2360, rent2026New3Bed: 2740, existingRatio: 0.82, price2026All: 485000, price2026House: 525000, price2026Apt: 350000, rentGrowthTilt: 1.01, priceGrowthTilt: 1.02 },
  { id: 'D11', code: 'D11', name: 'Dublin 11', neighbourhoods: 'Finglas, Ballymun, Glasnevin North', eircodeKey: 'D11', region: 'Northside', rent2026New1Bed: 1680, rent2026New2Bed: 2150, rent2026New3Bed: 2490, existingRatio: 0.84, price2026All: 355000, price2026House: 380000, price2026Apt: 285000, rentGrowthTilt: 0.97, priceGrowthTilt: 0.98 },
  { id: 'D13', code: 'D13', name: 'Dublin 13', neighbourhoods: 'Howth, Sutton, Baldoyle, Clongriffin', eircodeKey: 'D13', region: 'Northside', rent2026New1Bed: 1940, rent2026New2Bed: 2480, rent2026New3Bed: 2880, existingRatio: 0.82, price2026All: 510000, price2026House: 565000, price2026Apt: 365000, rentGrowthTilt: 1.02, priceGrowthTilt: 1.02 },
  { id: 'D15', code: 'D15', name: 'Dublin 15', neighbourhoods: 'Blanchardstown, Castleknock, Clonsilla, Ongar', eircodeKey: 'D15', region: 'Northside', rent2026New1Bed: 1760, rent2026New2Bed: 2260, rent2026New3Bed: 2620, existingRatio: 0.83, price2026All: 435000, price2026House: 465000, price2026Apt: 330000, rentGrowthTilt: 0.99, priceGrowthTilt: 0.99 },
  { id: 'D17', code: 'D17', name: 'Dublin 17', neighbourhoods: 'Coolock, Priorswood, Clarehall', eircodeKey: 'D17', region: 'Northside', rent2026New1Bed: 1690, rent2026New2Bed: 2180, rent2026New3Bed: 2510, existingRatio: 0.84, price2026All: 335000, price2026House: 355000, price2026Apt: 275000, rentGrowthTilt: 0.98, priceGrowthTilt: 0.97 },
  { id: 'D2', code: 'D2', name: 'Dublin 2', neighbourhoods: 'Grand Canal Dock, Merrion Sq, St Stephen’s Green', eircodeKey: 'D02', region: 'Southside', rent2026New1Bed: 2320, rent2026New2Bed: 2980, rent2026New3Bed: 3580, existingRatio: 0.8, price2026All: 545000, price2026House: 685000, price2026Apt: 475000, rentGrowthTilt: 1.05, priceGrowthTilt: 1.05 },
  { id: 'D4', code: 'D4', name: 'Dublin 4', neighbourhoods: 'Ballsbridge, Donnybrook, Sandymount, Ringsend', eircodeKey: 'D04', region: 'Southside', rent2026New1Bed: 2380, rent2026New2Bed: 3090, rent2026New3Bed: 3720, existingRatio: 0.8, price2026All: 745000, price2026House: 840000, price2026Apt: 495000, rentGrowthTilt: 1.04, priceGrowthTilt: 1.04 },
  { id: 'D6', code: 'D6', name: 'Dublin 6', neighbourhoods: 'Ranelagh, Rathmines, Rathgar, Dartry', eircodeKey: 'D06', region: 'Southside', rent2026New1Bed: 2190, rent2026New2Bed: 2820, rent2026New3Bed: 3450, existingRatio: 0.81, price2026All: 760000, price2026House: 830000, price2026Apt: 455000, rentGrowthTilt: 1.03, priceGrowthTilt: 1.05 },
  { id: 'D6W', code: 'D6W', name: 'Dublin 6W', neighbourhoods: 'Terenure, Templeogue, Harold’s Cross, Kimmage', eircodeKey: 'D6W', region: 'Southside', rent2026New1Bed: 1990, rent2026New2Bed: 2560, rent2026New3Bed: 3040, existingRatio: 0.82, price2026All: 635000, price2026House: 675000, price2026Apt: 405000, rentGrowthTilt: 1.01, priceGrowthTilt: 1.03 },
  { id: 'D8', code: 'D8', name: 'Dublin 8', neighbourhoods: 'Portobello, The Liberties, Kilmainham, Inchicore', eircodeKey: 'D08', region: 'Southside', rent2026New1Bed: 2040, rent2026New2Bed: 2590, rent2026New3Bed: 2990, existingRatio: 0.81, price2026All: 465000, price2026House: 525000, price2026Apt: 365000, rentGrowthTilt: 1.07, priceGrowthTilt: 1.08 },
  { id: 'D10', code: 'D10', name: 'Dublin 10', neighbourhoods: 'Ballyfermot, Cherry Orchard', eircodeKey: 'D10', region: 'Southside', rent2026New1Bed: 1660, rent2026New2Bed: 2120, rent2026New3Bed: 2440, existingRatio: 0.84, price2026All: 325000, price2026House: 345000, price2026Apt: 265000, rentGrowthTilt: 0.97, priceGrowthTilt: 0.96 },
  { id: 'D12', code: 'D12', name: 'Dublin 12', neighbourhoods: 'Crumlin, Drimnagh, Walkinstown, Bluebell', eircodeKey: 'D12', region: 'Southside', rent2026New1Bed: 1790, rent2026New2Bed: 2290, rent2026New3Bed: 2640, existingRatio: 0.83, price2026All: 425000, price2026House: 450000, price2026Apt: 325000, rentGrowthTilt: 1.01, priceGrowthTilt: 1.02 },
  { id: 'D14', code: 'D14', name: 'Dublin 14', neighbourhoods: 'Dundrum, Churchtown, Clonskeagh, Goatstown', eircodeKey: 'D14', region: 'Southside', rent2026New1Bed: 2140, rent2026New2Bed: 2740, rent2026New3Bed: 3280, existingRatio: 0.81, price2026All: 745000, price2026House: 790000, price2026Apt: 440000, rentGrowthTilt: 1.03, priceGrowthTilt: 1.04 },
  { id: 'D16', code: 'D16', name: 'Dublin 16', neighbourhoods: 'Rathfarnham, Ballinteer, Knocklyon', eircodeKey: 'D16', region: 'Southside', rent2026New1Bed: 1920, rent2026New2Bed: 2450, rent2026New3Bed: 2880, existingRatio: 0.82, price2026All: 585000, price2026House: 620000, price2026Apt: 400000, rentGrowthTilt: 1.0, priceGrowthTilt: 1.01 },
  { id: 'D18', code: 'D18', name: 'Dublin 18', neighbourhoods: 'Sandyford, Foxrock, Cabinteely, Cherrywood', eircodeKey: 'D18', region: 'Southside', rent2026New1Bed: 2160, rent2026New2Bed: 2780, rent2026New3Bed: 3240, existingRatio: 0.81, price2026All: 645000, price2026House: 710000, price2026Apt: 440000, rentGrowthTilt: 1.04, priceGrowthTilt: 1.05 },
  { id: 'D20', code: 'D20', name: 'Dublin 20', neighbourhoods: 'Chapelizod, Palmerstown', eircodeKey: 'D20', region: 'Southside', rent2026New1Bed: 1750, rent2026New2Bed: 2230, rent2026New3Bed: 2580, existingRatio: 0.83, price2026All: 435000, price2026House: 460000, price2026Apt: 325000, rentGrowthTilt: 0.99, priceGrowthTilt: 1.0 },
  { id: 'D22', code: 'D22', name: 'Dublin 22', neighbourhoods: 'Clondalkin, Neilstown, Citywest edge', eircodeKey: 'D22', region: 'Southside', rent2026New1Bed: 1690, rent2026New2Bed: 2160, rent2026New3Bed: 2480, existingRatio: 0.84, price2026All: 360000, price2026House: 385000, price2026Apt: 285000, rentGrowthTilt: 0.98, priceGrowthTilt: 0.98 },
  { id: 'D24', code: 'D24', name: 'Dublin 24', neighbourhoods: 'Tallaght, Firhouse, Jobstown, Citywest', eircodeKey: 'D24', region: 'Southside', rent2026New1Bed: 1740, rent2026New2Bed: 2240, rent2026New3Bed: 2560, existingRatio: 0.83, price2026All: 410000, price2026House: 435000, price2026Apt: 315000, rentGrowthTilt: 1.0, priceGrowthTilt: 1.0 },
  { id: 'DLR', code: 'DLR', name: 'Blackrock / Dún Laoghaire', neighbourhoods: 'Blackrock (A94), Monkstown, Dún Laoghaire, Dalkey', eircodeKey: 'A94', region: 'Southside', rent2026New1Bed: 2280, rent2026New2Bed: 2940, rent2026New3Bed: 3560, existingRatio: 0.8, price2026All: 835000, price2026House: 895000, price2026Apt: 485000, rentGrowthTilt: 1.03, priceGrowthTilt: 1.04 },
  { id: 'SWORDS', code: 'Swords', name: 'Swords & Malahide', neighbourhoods: 'Fingal North · Swords (K67), Malahide, Donabate', eircodeKey: 'K67', region: 'Commuter Belt', rent2026New1Bed: 1790, rent2026New2Bed: 2310, rent2026New3Bed: 2690, existingRatio: 0.83, price2026All: 475000, price2026House: 505000, price2026Apt: 345000, rentGrowthTilt: 1.01, priceGrowthTilt: 1.01 },
  { id: 'MAYNOOTH', code: 'Maynooth', name: 'Maynooth / Celbridge', neighbourhoods: 'North Kildare (W23) · Irish Rail Commuter Line', eircodeKey: 'W23', region: 'Commuter Belt', rent2026New1Bed: 1620, rent2026New2Bed: 2080, rent2026New3Bed: 2440, existingRatio: 0.84, price2026All: 455000, price2026House: 480000, price2026Apt: 325000, rentGrowthTilt: 1.0, priceGrowthTilt: 1.01 },
  { id: 'NAAS', code: 'Naas', name: 'Naas / Sallins', neighbourhoods: 'Kildare (W91) · M7 & Arrow Rail Corridor', eircodeKey: 'W91', region: 'Commuter Belt', rent2026New1Bed: 1540, rent2026New2Bed: 1980, rent2026New3Bed: 2340, existingRatio: 0.85, price2026All: 425000, price2026House: 445000, price2026Apt: 305000, rentGrowthTilt: 0.99, priceGrowthTilt: 0.99 },
  { id: 'BRAY', code: 'Bray', name: 'Bray', neighbourhoods: 'North Wicklow (A98) · DART & N11 Corridor', eircodeKey: 'A98', region: 'Commuter Belt', rent2026New1Bed: 1730, rent2026New2Bed: 2210, rent2026New3Bed: 2590, existingRatio: 0.83, price2026All: 495000, price2026House: 525000, price2026Apt: 350000, rentGrowthTilt: 1.01, priceGrowthTilt: 1.02 },
  { id: 'GREYSTONES', code: 'Greystones', name: 'Greystones', neighbourhoods: 'North Wicklow Coast (A63) · DART Terminus', eircodeKey: 'A63', region: 'Commuter Belt', rent2026New1Bed: 1840, rent2026New2Bed: 2390, rent2026New3Bed: 2820, existingRatio: 0.82, price2026All: 595000, price2026House: 635000, price2026Apt: 410000, rentGrowthTilt: 1.03, priceGrowthTilt: 1.04 }
];

export type DataLabCityId = 'dublin' | 'cork' | 'galway';

export const CORK_ZONES: DublinZoneData[] = [
  { id: 'BLARNEY_ST', code: 'Hollyhill', name: 'Hollyhill, Knocknaheeny & Blarney St', neighbourhoods: 'Apple European HQ Campus, Hollyhill, Blarney Road (T23)', eircodeKey: 'T23-NW', region: 'Northside', rent2026New1Bed: 1450, rent2026New2Bed: 1840, rent2026New3Bed: 2220, existingRatio: 0.84, price2026All: 315000, price2026House: 330000, price2026Apt: 255000, rentGrowthTilt: 0.98, priceGrowthTilt: 0.98 },
  { id: 'BLACKPOOL', code: 'Blackpool', name: 'Blackpool, Farranree & Kilcully', neighbourhoods: 'Blackpool Retail & Tech Park, Commons Road, Gurranabraher (T23)', eircodeKey: 'T23-N', region: 'Northside', rent2026New1Bed: 1480, rent2026New2Bed: 1880, rent2026New3Bed: 2260, existingRatio: 0.84, price2026All: 325000, price2026House: 345000, price2026Apt: 265000, rentGrowthTilt: 0.99, priceGrowthTilt: 0.98 },
  { id: 'MAYFIELD', code: 'Mayfield', name: 'Mayfield & Ballyvolane', neighbourhoods: 'Ballyvolane, Old Youghal Road, North Ring (T23)', eircodeKey: 'T23-NE', region: 'Northside', rent2026New1Bed: 1490, rent2026New2Bed: 1890, rent2026New3Bed: 2280, existingRatio: 0.84, price2026All: 335000, price2026House: 355000, price2026Apt: 270000, rentGrowthTilt: 0.98, priceGrowthTilt: 0.99 },
  { id: 'GLANMIRE', code: 'Glanmire', name: 'Glanmire, Riverstown & Sallybrook', neighbourhoods: 'Glashaboy Valley, Crestfield, Dunkettle Gateway (T45)', eircodeKey: 'T45', region: 'Northside', rent2026New1Bed: 1620, rent2026New2Bed: 2060, rent2026New3Bed: 2490, existingRatio: 0.83, price2026All: 415000, price2026House: 440000, price2026Apt: 325000, rentGrowthTilt: 1.02, priceGrowthTilt: 1.03 },
  { id: 'SUNDAYS_WELL', code: 'Sunday’s Well', name: 'Sunday’s Well & Lee Road', neighbourhoods: 'Sunday’s Well Avenue, Shanakiel, Fitzgerald’s Park View (T23)', eircodeKey: 'T23-SW', region: 'Northside', rent2026New1Bed: 1740, rent2026New2Bed: 2220, rent2026New3Bed: 2680, existingRatio: 0.82, price2026All: 475000, price2026House: 520000, price2026Apt: 365000, rentGrowthTilt: 1.03, priceGrowthTilt: 1.04 },
  { id: 'SHANDON', code: 'Shandon', name: 'Shandon, Pope’s Quay & North Mall', neighbourhoods: 'St Anne’s Shandon, North Abbey St, Franciscan Well (T23)', eircodeKey: 'T23-SH', region: 'Northside', rent2026New1Bed: 1680, rent2026New2Bed: 2120, rent2026New3Bed: 2540, existingRatio: 0.82, price2026All: 365000, price2026House: 390000, price2026Apt: 305000, rentGrowthTilt: 1.04, priceGrowthTilt: 1.03 },
  { id: 'ST_LUKES', code: 'St Luke’s', name: 'St Luke’s, Victorian Quarter & Kent', neighbourhoods: 'St Luke’s Cross, MacCurtain Street, Horgan’s Quay (T23)', eircodeKey: 'T23-SL', region: 'Northside', rent2026New1Bed: 1780, rent2026New2Bed: 2260, rent2026New3Bed: 2720, existingRatio: 0.82, price2026All: 435000, price2026House: 465000, price2026Apt: 350000, rentGrowthTilt: 1.05, priceGrowthTilt: 1.05 },
  { id: 'MONTENOTTE', code: 'Montenotte', name: 'Montenotte & Tivoli', neighbourhoods: 'Montenotte Park, Middle Glanmire Rd, Tivoli Ridge (T23)', eircodeKey: 'T23-MT', region: 'Northside', rent2026New1Bed: 1750, rent2026New2Bed: 2240, rent2026New3Bed: 2690, existingRatio: 0.82, price2026All: 465000, price2026House: 505000, price2026Apt: 360000, rentGrowthTilt: 1.03, priceGrowthTilt: 1.04 },
  { id: 'LITTLE_ISLAND', code: 'Little Island', name: 'Little Island & Glounthaune', neighbourhoods: 'Eastgate Business & Pharma Park, Glounthaune Estuary (T45)', eircodeKey: 'T45-LI', region: 'Northside', rent2026New1Bed: 1640, rent2026New2Bed: 2080, rent2026New3Bed: 2490, existingRatio: 0.83, price2026All: 425000, price2026House: 455000, price2026Apt: 330000, rentGrowthTilt: 1.02, priceGrowthTilt: 1.03 },
  { id: 'MODEL_FARM', code: 'Model Farm', name: 'Model Farm Road & Carrigrohane', neighbourhoods: 'Model Farm Rd, Lee Fields, MTU/IDA Tech Campus (T12)', eircodeKey: 'T12-MF', region: 'Southside', rent2026New1Bed: 1760, rent2026New2Bed: 2240, rent2026New3Bed: 2720, existingRatio: 0.83, price2026All: 485000, price2026House: 525000, price2026Apt: 365000, rentGrowthTilt: 1.03, priceGrowthTilt: 1.04 },
  { id: 'UCC_MARDYKE', code: 'UCC', name: 'UCC, Mardyke & The Lough', neighbourhoods: 'University College Cork, Western Rd, Fitzgerald’s Park, The Lough (T12)', eircodeKey: 'T12-UCC', region: 'Southside', rent2026New1Bed: 1840, rent2026New2Bed: 2340, rent2026New3Bed: 2820, existingRatio: 0.81, price2026All: 475000, price2026House: 515000, price2026Apt: 375000, rentGrowthTilt: 1.05, priceGrowthTilt: 1.04 },
  { id: 'CITY_ISLAND', code: 'City Core', name: 'City Island (Patrick St, South Mall & Huguenot)', neighbourhoods: 'St Patrick’s St, English Market, Grand Parade, South Mall (T12)', eircodeKey: 'T12-C', region: 'Southside', rent2026New1Bed: 1890, rent2026New2Bed: 2420, rent2026New3Bed: 2890, existingRatio: 0.8, price2026All: 410000, price2026House: 455000, price2026Apt: 365000, rentGrowthTilt: 1.06, priceGrowthTilt: 1.04 },
  { id: 'DOCKLANDS', code: 'Docklands', name: 'South Docklands, Marina & Albert Quay', neighbourhoods: 'Navigation Sq, Centre Park Rd, Marina Park, Páirc Uí Chaoimh (T12)', eircodeKey: 'T12-DK', region: 'Southside', rent2026New1Bed: 1960, rent2026New2Bed: 2490, rent2026New3Bed: 2980, existingRatio: 0.8, price2026All: 455000, price2026House: 495000, price2026Apt: 410000, rentGrowthTilt: 1.07, priceGrowthTilt: 1.06 },
  { id: 'BLACKROCK_CK', code: 'Blackrock', name: 'Blackrock & Ballintemple', neighbourhoods: 'Blackrock Village, Castle Rd, Beaumont, Marina Walk (T12)', eircodeKey: 'T12-BR', region: 'Southside', rent2026New1Bed: 1990, rent2026New2Bed: 2560, rent2026New3Bed: 3120, existingRatio: 0.81, price2026All: 565000, price2026House: 625000, price2026Apt: 425000, rentGrowthTilt: 1.04, priceGrowthTilt: 1.06 },
  { id: 'BISHOPSTOWN', code: 'Bishopstown', name: 'Bishopstown & Wilton (CUH)', neighbourhoods: 'Cork University Hospital (CUH), MTU Campus, Wilton Gardens (T12)', eircodeKey: 'T12-BP', region: 'Southside', rent2026New1Bed: 1710, rent2026New2Bed: 2180, rent2026New3Bed: 2620, existingRatio: 0.83, price2026All: 435000, price2026House: 465000, price2026Apt: 345000, rentGrowthTilt: 1.01, priceGrowthTilt: 1.02 },
  { id: 'TURNERS_CROSS', code: 'Turner’s X', name: 'Turner’s Cross, Ballyphehane & Friars Walk', neighbourhoods: 'Turner’s Cross Stadium, Tory Top, Tramore Valley Park North (T12)', eircodeKey: 'T12-TX', region: 'Southside', rent2026New1Bed: 1620, rent2026New2Bed: 2050, rent2026New3Bed: 2440, existingRatio: 0.84, price2026All: 375000, price2026House: 395000, price2026Apt: 305000, rentGrowthTilt: 1.01, priceGrowthTilt: 1.01 },
  { id: 'BALLINLOUGH', code: 'Ballinlough', name: 'Ballinlough & Boreenmanna Road', neighbourhoods: 'Ballinlough Rd, Páirc Uí Rinn, Bellair (T12)', eircodeKey: 'T12-BL', region: 'Southside', rent2026New1Bed: 1760, rent2026New2Bed: 2240, rent2026New3Bed: 2680, existingRatio: 0.82, price2026All: 465000, price2026House: 495000, price2026Apt: 365000, rentGrowthTilt: 1.02, priceGrowthTilt: 1.03 },
  { id: 'MAHON', code: 'Mahon', name: 'Mahon Point, Jacob’s Island & Skehard', neighbourhoods: 'Mahon Point Tech/Retail Hub, Lough Mahon Walkway, Jacob’s Island (T12)', eircodeKey: 'T12-MH', region: 'Southside', rent2026New1Bed: 1790, rent2026New2Bed: 2280, rent2026New3Bed: 2720, existingRatio: 0.82, price2026All: 410000, price2026House: 440000, price2026Apt: 355000, rentGrowthTilt: 1.03, priceGrowthTilt: 1.02 },
  { id: 'TOGHER', code: 'Togher', name: 'Togher, Lehenaghmore & Doughcloyne', neighbourhoods: 'Sarsfield Rd, Togher, Cork Airport Business Park North (T12)', eircodeKey: 'T12-TG', region: 'Southside', rent2026New1Bed: 1580, rent2026New2Bed: 1990, rent2026New3Bed: 2380, existingRatio: 0.84, price2026All: 365000, price2026House: 385000, price2026Apt: 295000, rentGrowthTilt: 1.0, priceGrowthTilt: 1.0 },
  { id: 'DOUGLAS', code: 'Douglas', name: 'Douglas, Maryborough & Rochestown', neighbourhoods: 'Douglas Village, Maryborough Hill, Garryduff, Rochestown Rd (T12)', eircodeKey: 'T12-DG', region: 'Southside', rent2026New1Bed: 1860, rent2026New2Bed: 2380, rent2026New3Bed: 2860, existingRatio: 0.82, price2026All: 495000, price2026House: 535000, price2026Apt: 385000, rentGrowthTilt: 1.03, priceGrowthTilt: 1.04 },
  { id: 'MALLOW_BLARNEY', code: 'Blarney', name: 'Blarney, Tower & Mallow Rail Spine', neighbourhoods: 'Blarney Castle Village, Tower (T23) & Mallow Mainline Rail (P51)', eircodeKey: 'T23/P51', region: 'Commuter Belt', rent2026New1Bed: 1490, rent2026New2Bed: 1890, rent2026New3Bed: 2280, existingRatio: 0.85, price2026All: 385000, price2026House: 410000, price2026Apt: 295000, rentGrowthTilt: 1.0, priceGrowthTilt: 1.01 },
  { id: 'BALLINCOLLIG', code: 'Ballincollig', name: 'Ballincollig', neighbourhoods: 'Ballincollig Regional Park, Dell/VMware Quarter, Future Luas West (P31)', eircodeKey: 'P31', region: 'Commuter Belt', rent2026New1Bed: 1740, rent2026New2Bed: 2190, rent2026New3Bed: 2640, existingRatio: 0.83, price2026All: 445000, price2026House: 475000, price2026Apt: 355000, rentGrowthTilt: 1.02, priceGrowthTilt: 1.03 },
  { id: 'MIDLETON', code: 'Midleton', name: 'Midleton & Castlemartyr', neighbourhoods: 'East Cork Commuter Rail Line (23 mins to Kent), Midleton Distillery (P25)', eircodeKey: 'P25', region: 'Commuter Belt', rent2026New1Bed: 1520, rent2026New2Bed: 1920, rent2026New3Bed: 2310, existingRatio: 0.85, price2026All: 365000, price2026House: 385000, price2026Apt: 285000, rentGrowthTilt: 1.0, priceGrowthTilt: 1.01 },
  { id: 'CARRIGALINE', code: 'Carrigaline', name: 'Carrigaline & Crosshaven', neighbourhoods: 'Ringaskiddy Biopharma Cluster, Owenabue Estuary & Crosshaven Yacht Club (P43)', eircodeKey: 'P43', region: 'Commuter Belt', rent2026New1Bed: 1620, rent2026New2Bed: 2040, rent2026New3Bed: 2450, existingRatio: 0.84, price2026All: 395000, price2026House: 420000, price2026Apt: 315000, rentGrowthTilt: 1.01, priceGrowthTilt: 1.02 },
  { id: 'COBH', code: 'Cobh', name: 'Cobh & Great Island', neighbourhoods: 'Cork Harbour Cathedral Town, 24-min Commuter Train to Kent (P24)', eircodeKey: 'P24', region: 'Commuter Belt', rent2026New1Bed: 1480, rent2026New2Bed: 1860, rent2026New3Bed: 2240, existingRatio: 0.85, price2026All: 345000, price2026House: 365000, price2026Apt: 275000, rentGrowthTilt: 1.0, priceGrowthTilt: 1.01 }
];

export const GALWAY_ZONES: DublinZoneData[] = [
  { id: 'BARNA_WOODS', code: 'Barna Rd', name: 'Barna Woods, Cappagh & Rusheen', neighbourhoods: 'Barna Woods, Silverstrand, Cappagh Park, Rusheen Bay (H91)', eircodeKey: 'H91-BW', region: 'Northside', rent2026New1Bed: 1680, rent2026New2Bed: 2120, rent2026New3Bed: 2560, existingRatio: 0.84, price2026All: 465000, price2026House: 495000, price2026Apt: 365000, rentGrowthTilt: 1.02, priceGrowthTilt: 1.03 },
  { id: 'RAHOON', code: 'Rahoon', name: 'Rahoon, Rosán Glas & Circular Rd', neighbourhoods: 'Circular Road, Rahoon, Bushypark Upper (H91)', eircodeKey: 'H91-RH', region: 'Northside', rent2026New1Bed: 1520, rent2026New2Bed: 1920, rent2026New3Bed: 2310, existingRatio: 0.84, price2026All: 365000, price2026House: 385000, price2026Apt: 295000, rentGrowthTilt: 1.0, priceGrowthTilt: 1.0 },
  { id: 'DANGAN', code: 'Dangan', name: 'Dangan, Bushypark & Upper Newcastle', neighbourhoods: 'Dangan Sportsgrounds, Corrib River Walk, Bushypark (H91)', eircodeKey: 'H91-DG', region: 'Northside', rent2026New1Bed: 1640, rent2026New2Bed: 2060, rent2026New3Bed: 2480, existingRatio: 0.83, price2026All: 445000, price2026House: 480000, price2026Apt: 350000, rentGrowthTilt: 1.02, priceGrowthTilt: 1.03 },
  { id: 'MENLO', code: 'Menlo', name: 'Menlo, Terryland & Coolough', neighbourhoods: 'Menlo Castle Corrib Shore, Dyke Rd, Terryland Forest Park (H91)', eircodeKey: 'H91-MN', region: 'Northside', rent2026New1Bed: 1590, rent2026New2Bed: 1990, rent2026New3Bed: 2390, existingRatio: 0.84, price2026All: 425000, price2026House: 455000, price2026Apt: 335000, rentGrowthTilt: 1.01, priceGrowthTilt: 1.02 },
  { id: 'CASTLEGAR', code: 'Castlegar', name: 'Castlegar, Tuam Road & Ballybrit', neighbourhoods: 'Galway Racecourse Belt, Castlegar, Liosban Industrial Hub (H91)', eircodeKey: 'H91-CG', region: 'Northside', rent2026New1Bed: 1480, rent2026New2Bed: 1860, rent2026New3Bed: 2240, existingRatio: 0.85, price2026All: 360000, price2026House: 380000, price2026Apt: 290000, rentGrowthTilt: 0.99, priceGrowthTilt: 1.0 },
  { id: 'PARKMORE', code: 'Parkmore', name: 'Parkmore MedTech Hub & Briarhill', neighbourhoods: 'Medtronic & Merit Medical Campus, Briarhill, Monivea Rd (H91)', eircodeKey: 'H91-PK', region: 'Northside', rent2026New1Bed: 1560, rent2026New2Bed: 1960, rent2026New3Bed: 2360, existingRatio: 0.84, price2026All: 385000, price2026House: 405000, price2026Apt: 315000, rentGrowthTilt: 1.01, priceGrowthTilt: 1.01 },
  { id: 'KNOCKNACARRA_W', code: 'Ballymoneen', name: 'Knocknacarra West & Ballymoneen', neighbourhoods: 'Ballymoneen Rd, Clybaun, Western Distributor Rd (H91)', eircodeKey: 'H91-KW', region: 'Southside', rent2026New1Bed: 1640, rent2026New2Bed: 2060, rent2026New3Bed: 2480, existingRatio: 0.83, price2026All: 425000, price2026House: 450000, price2026Apt: 345000, rentGrowthTilt: 1.02, priceGrowthTilt: 1.02 },
  { id: 'KNOCKNACARRA_E', code: 'Knocknacarra', name: 'Knocknacarra Central & Shangort', neighbourhoods: 'Joyce’s/Tesco Hub, McGrath’s Field, Kingston Edge (H91)', eircodeKey: 'H91-KC', region: 'Southside', rent2026New1Bed: 1680, rent2026New2Bed: 2110, rent2026New3Bed: 2540, existingRatio: 0.83, price2026All: 445000, price2026House: 475000, price2026Apt: 355000, rentGrowthTilt: 1.02, priceGrowthTilt: 1.03 },
  { id: 'TAYLORS_HILL', code: 'Taylor’s Hill', name: 'Taylor’s Hill & Threadneedle Rd', neighbourhoods: 'Taylor’s Hill Convent/Schools Belt, Kingston, Lower Salthill (H91)', eircodeKey: 'H91-TH', region: 'Southside', rent2026New1Bed: 1920, rent2026New2Bed: 2440, rent2026New3Bed: 2980, existingRatio: 0.81, price2026All: 585000, price2026House: 650000, price2026Apt: 445000, rentGrowthTilt: 1.04, priceGrowthTilt: 1.06 },
  { id: 'NEWCASTLE_NUIG', code: 'NUIG', name: 'Newcastle, University of Galway & UHG', neighbourhoods: 'University of Galway Quadrangle, UHG Hospital, Shantalla (H91)', eircodeKey: 'H91-NU', region: 'Northside', rent2026New1Bed: 1710, rent2026New2Bed: 2150, rent2026New3Bed: 2580, existingRatio: 0.82, price2026All: 425000, price2026House: 455000, price2026Apt: 355000, rentGrowthTilt: 1.04, priceGrowthTilt: 1.03 },
  { id: 'WESTEND_GAL', code: 'Westend', name: 'Galway Westend, Dominick St & Woodquay', neighbourhoods: 'Róisín Dubh, Monroe’s, Canal Basin, Salmon Weir Bridge (H91)', eircodeKey: 'H91-WE', region: 'Southside', rent2026New1Bed: 1790, rent2026New2Bed: 2260, rent2026New3Bed: 2690, existingRatio: 0.81, price2026All: 435000, price2026House: 470000, price2026Apt: 375000, rentGrowthTilt: 1.05, priceGrowthTilt: 1.04 },
  { id: 'EYRE_LATIN', code: 'Latin Qtr', name: 'Eyre Square, Shop St & Latin Quarter', neighbourhoods: 'Quay Street, Spanish Arch, Ceannt Station, Bohermore (H91)', eircodeKey: 'H91-LQ', region: 'Southside', rent2026New1Bed: 1850, rent2026New2Bed: 2340, rent2026New3Bed: 2790, existingRatio: 0.8, price2026All: 440000, price2026House: 475000, price2026Apt: 385000, rentGrowthTilt: 1.06, priceGrowthTilt: 1.04 },
  { id: 'WELLPARK_MERVUE', code: 'Mervue', name: 'Wellpark, Mervue & Ballybane', neighbourhoods: 'Wellpark Retail, Crown Square, Boston Scientific, ATU Campus (H91)', eircodeKey: 'H91-MV', region: 'Northside', rent2026New1Bed: 1540, rent2026New2Bed: 1940, rent2026New3Bed: 2320, existingRatio: 0.84, price2026All: 365000, price2026House: 385000, price2026Apt: 300000, rentGrowthTilt: 1.0, priceGrowthTilt: 1.01 },
  { id: 'DOUGHISKA', code: 'Doughiska', name: 'Doughiska & Merlin Park', neighbourhoods: 'Galway Clinic, Merlin Woods Park, Doughiska Road (H91)', eircodeKey: 'H91-DK', region: 'Northside', rent2026New1Bed: 1520, rent2026New2Bed: 1910, rent2026New3Bed: 2290, existingRatio: 0.84, price2026All: 355000, price2026House: 375000, price2026Apt: 295000, rentGrowthTilt: 1.0, priceGrowthTilt: 1.0 },
  { id: 'SALTHILL_W', code: 'Upper Salthill', name: 'Upper Salthill, Blackrock & Golf Links', neighbourhoods: 'Blackrock Diving Tower, Galway Golf Club, Promenade West (H91)', eircodeKey: 'H91-SW', region: 'Southside', rent2026New1Bed: 1950, rent2026New2Bed: 2480, rent2026New3Bed: 3040, existingRatio: 0.81, price2026All: 565000, price2026House: 625000, price2026Apt: 455000, rentGrowthTilt: 1.05, priceGrowthTilt: 1.06 },
  { id: 'SALTHILL_PROM', code: 'Salthill', name: 'Salthill Promenade & Grattan Beach', neighbourhoods: 'Salthill Village, Leisureland, Grattan Beach Promenade (H91)', eircodeKey: 'H91-SP', region: 'Southside', rent2026New1Bed: 1890, rent2026New2Bed: 2410, rent2026New3Bed: 2920, existingRatio: 0.81, price2026All: 535000, price2026House: 585000, price2026Apt: 435000, rentGrowthTilt: 1.05, priceGrowthTilt: 1.05 },
  { id: 'CLADDAGH_DOCKS', code: 'Claddagh', name: 'The Claddagh, Nimmo’s Pier & Bonham Quay', neighbourhoods: 'Claddagh Basin, South Park, Bonham Quay Tech Quarter (H91)', eircodeKey: 'H91-CL', region: 'Southside', rent2026New1Bed: 1840, rent2026New2Bed: 2320, rent2026New3Bed: 2780, existingRatio: 0.81, price2026All: 465000, price2026House: 505000, price2026Apt: 395000, rentGrowthTilt: 1.05, priceGrowthTilt: 1.05 },
  { id: 'RENMORE', code: 'Renmore', name: 'Renmore & Ballyloughane Beach', neighbourhoods: 'Lough Atalia, Ballyloughane Beach, Renmore Park (H91)', eircodeKey: 'H91-RM', region: 'Southside', rent2026New1Bed: 1650, rent2026New2Bed: 2080, rent2026New3Bed: 2490, existingRatio: 0.83, price2026All: 425000, price2026House: 455000, price2026Apt: 345000, rentGrowthTilt: 1.02, priceGrowthTilt: 1.03 },
  { id: 'ROSCAM', code: 'Roscam', name: 'Roscam & Oranmore Bay Edge', neighbourhoods: 'Roscam Peninsula, Boireann Bheag, Galway Bay Views (H91)', eircodeKey: 'H91-RC', region: 'Southside', rent2026New1Bed: 1660, rent2026New2Bed: 2090, rent2026New3Bed: 2510, existingRatio: 0.83, price2026All: 415000, price2026House: 445000, price2026Apt: 340000, rentGrowthTilt: 1.02, priceGrowthTilt: 1.02 },
  { id: 'BARNA_VILLAGE', code: 'Barna', name: 'Barna (Bearna) & Spiddal Coast', neighbourhoods: 'Barna Pier, Twelve Pins Hotel, R336 Connemara Coast (H91)', eircodeKey: 'H91-BRN', region: 'Commuter Belt', rent2026New1Bed: 1780, rent2026New2Bed: 2240, rent2026New3Bed: 2690, existingRatio: 0.83, price2026All: 515000, price2026House: 555000, price2026Apt: 395000, rentGrowthTilt: 1.03, priceGrowthTilt: 1.04 },
  { id: 'MOYCULLEN', code: 'Moycullen', name: 'Moycullen (Maigh Cuilinn)', neighbourhoods: 'N59 Lough Corrib Gateway, Connemara Greenway (H91)', eircodeKey: 'H91-MYC', region: 'Commuter Belt', rent2026New1Bed: 1520, rent2026New2Bed: 1910, rent2026New3Bed: 2290, existingRatio: 0.85, price2026All: 410000, price2026House: 435000, price2026Apt: 320000, rentGrowthTilt: 1.01, priceGrowthTilt: 1.01 },
  { id: 'CLAREGALWAY', code: 'Claregalway', name: 'Claregalway & Tuam M17 Belt', neighbourhoods: 'Claregalway Abbey, N83 Parkmore Access & M17 Corridor (H91)', eircodeKey: 'H91-CLG', region: 'Commuter Belt', rent2026New1Bed: 1460, rent2026New2Bed: 1840, rent2026New3Bed: 2210, existingRatio: 0.85, price2026All: 385000, price2026House: 410000, price2026Apt: 295000, rentGrowthTilt: 1.0, priceGrowthTilt: 1.01 },
  { id: 'ORANMORE', code: 'Oranmore', name: 'Oranmore & Clarinbridge', neighbourhoods: 'Oranmore Castle, Rinville Sailing Park, 12-min Train to Ceannt (H91)', eircodeKey: 'H91-ORN', region: 'Commuter Belt', rent2026New1Bed: 1680, rent2026New2Bed: 2110, rent2026New3Bed: 2540, existingRatio: 0.83, price2026All: 445000, price2026House: 475000, price2026Apt: 355000, rentGrowthTilt: 1.02, priceGrowthTilt: 1.03 },
  { id: 'ATHENRY', code: 'Athenry', name: 'Athenry & Dexcom Rail Hub', neighbourhoods: 'Walled Heritage Town, 18-min Commuter Rail to Eyre Square (H65)', eircodeKey: 'H65', region: 'Commuter Belt', rent2026New1Bed: 1380, rent2026New2Bed: 1740, rent2026New3Bed: 2090, existingRatio: 0.85, price2026All: 345000, price2026House: 365000, price2026Apt: 275000, rentGrowthTilt: 1.0, priceGrowthTilt: 1.01 }
];

const CITY_HOUSING_CONFIG: Record<DataLabCityId, {
  id: DataLabCityId;
  name: string;
  zones: DublinZoneData[];
  defaultSingleSalary: number;
  defaultCoupleSalary: number;
  crecheFeeMonthly: number;
  coffeeFlatWhite: number;
  homePodCost: number;
  boughtLunch: number;
  packedLunch: number;
}> = {
  dublin: {
    id: 'dublin',
    name: 'Dublin',
    zones: DUBLIN_ZONES,
    defaultSingleSalary: 54400,
    defaultCoupleSalary: 100400,
    crecheFeeMonthly: 1350,
    coffeeFlatWhite: 4.35,
    homePodCost: 0.65,
    boughtLunch: 11.5,
    packedLunch: 3.0
  },
  cork: {
    id: 'cork',
    name: 'Cork',
    zones: CORK_ZONES,
    defaultSingleSalary: 49500,
    defaultCoupleSalary: 99000,
    crecheFeeMonthly: 1180,
    coffeeFlatWhite: 4.1,
    homePodCost: 0.65,
    boughtLunch: 12.9,
    packedLunch: 3.5
  },
  galway: {
    id: 'galway',
    name: 'Galway',
    zones: GALWAY_ZONES,
    defaultSingleSalary: 48000,
    defaultCoupleSalary: 96000,
    crecheFeeMonthly: 1120,
    coffeeFlatWhite: 4.1,
    homePodCost: 0.65,
    boughtLunch: 12.6,
    packedLunch: 3.5
  }
};

function buildDataLabUrls(slug: string | null, subdomain: string, city: DataLabCityId): { interactiveUrl: string; canonicalUrl: string; hubUrl: string } {
  const cityPrefix = `/ie/${city}`;
  const hubUrl = `https://broc.fi/datalab${cityPrefix}`;
  if (!slug) {
    return {
      interactiveUrl: `https://datalab.broc.fi${cityPrefix}`,
      canonicalUrl: hubUrl,
      hubUrl
    };
  }
  return {
    interactiveUrl: `https://${subdomain}${cityPrefix}`,
    canonicalUrl: `https://broc.fi/datalab${cityPrefix}/${slug}`,
    hubUrl
  };
}

const RENT_INDEX: Record<number, number> = { 2012: 0.46, 2013: 0.49, 2014: 0.54, 2015: 0.59, 2016: 0.64, 2017: 0.69, 2018: 0.74, 2019: 0.79, 2020: 0.78, 2021: 0.83, 2022: 0.89, 2023: 0.93, 2024: 0.96, 2025: 0.985, 2026: 1.0 };
const PRICE_INDEX: Record<number, number> = { 2012: 0.365, 2013: 0.405, 2014: 0.485, 2015: 0.54, 2016: 0.585, 2017: 0.645, 2018: 0.705, 2019: 0.725, 2020: 0.72, 2021: 0.79, 2022: 0.87, 2023: 0.885, 2024: 0.935, 2025: 0.968, 2026: 1.0 };

function calcMonthlyPayment(principal: number, annualRate: number, termYears: number): number {
  if (principal <= 0 || termYears <= 0) return 0;
  const n = termYears * 12;
  if (annualRate <= 0) return Math.round(principal / n);
  const r = annualRate / 12;
  const pow = Math.pow(1 + r, n);
  return Math.round((principal * (r * pow)) / (pow - 1));
}

function calcStampDuty(price: number): number {
  if (price <= 0) return 0;
  return Math.round(Math.min(price, 1_000_000) * 0.01 + Math.max(0, Math.min(price, 1_500_000) - 1_000_000) * 0.02 + Math.max(0, price - 1_500_000) * 0.06);
}

function matchZoneInList(zones: DublinZoneData[], query?: string): DublinZoneData | null {
  if (!query) return null;
  const q = query.trim().toLowerCase().replace(/\s*,?\s*(cork|galway|dublin)$/i, '').trim();
  if (!q) return null;
  return (
    zones.find(z => z.id.toLowerCase() === q || z.code.toLowerCase() === q || z.eircodeKey.toLowerCase() === q) ||
    zones.find(z => z.name.toLowerCase().includes(q) || z.neighbourhoods.toLowerCase().includes(q)) ||
    null
  );
}

function inferCityFromAreaQuery(explicitCity?: DataLabCityId, areaQuery?: string): DataLabCityId {
  if (explicitCity && CITY_HOUSING_CONFIG[explicitCity]) return explicitCity;
  if (!areaQuery) return 'dublin';
  const raw = areaQuery.trim().toLowerCase();
  if (/\bcork\b|\bt12\b|\bt23\b|\bt45\b|\bp24\b|\bp25\b|\bp31\b|\bp43\b|\bp51\b/.test(raw)) return 'cork';
  if (/\bgalway\b|\bh91\b|\bh65\b/.test(raw)) return 'galway';
  if (matchZoneInList(DUBLIN_ZONES, raw)) return 'dublin';
  if (matchZoneInList(CORK_ZONES, raw)) return 'cork';
  if (matchZoneInList(GALWAY_ZONES, raw)) return 'galway';
  return 'dublin';
}

export interface AnalyzeDublinHousingInput {
  city?: DataLabCityId;
  mode?: 'rent' | 'mortgage' | 'both';
  grossAnnualSalary?: number;
  filingStatus?: 'single' | 'couple_dual';
  postcodeOrArea?: string;
  livingSetup?: 'share_2bed' | 'solo_1bed' | 'couple_2bed';
  tenancyType?: 'new' | 'existing';
  buyerType?: 'ftb' | 'mover';
  propertyType?: 'median_all' | 'house_3bed' | 'apt_2bed';
  interestRatePct?: number;
  termYears?: number;
  useCbiException?: boolean;
  useHelpToBuy?: boolean;
  cashSavedEur?: number;
  year?: number;
}

export function analyzeDublinHousing(input: AnalyzeDublinHousingInput = {}) {
  const city = inferCityFromAreaQuery(input.city, input.postcodeOrArea);
  const cityCfg = CITY_HOUSING_CONFIG[city];
  const zonesList = cityCfg.zones;
  const totalZoneCount = zonesList.length;
  const mode = input.mode || 'both';
  const year = Math.min(2026, Math.max(2012, Math.round(input.year || 2026)));
  const filingStatus = input.filingStatus || 'single';
  const grossAnnual = input.grossAnnualSalary ?? (filingStatus === 'couple_dual' ? cityCfg.defaultCoupleSalary : cityCfg.defaultSingleSalary);
  const setup = input.livingSetup || (filingStatus === 'couple_dual' ? 'couple_2bed' : 'solo_1bed');
  const tenancy = input.tenancyType || 'new';
  const buyerType = input.buyerType || 'ftb';
  const propertyType = input.propertyType || 'median_all';
  const rate = (input.interestRatePct ?? 3.55) / 100;
  const termYears = input.termYears ?? 30;
  const useCbiException = Boolean(input.useCbiException);
  const useHelpToBuy = Boolean(input.useHelpToBuy);

  const tax = calculateIrishTakeHomePay(grossAnnual, filingStatus, year);
  const baseLti = year < 2015 ? 4.5 : year < 2023 ? 3.5 : buyerType === 'ftb' ? 4.0 : 3.5;
  const ltiLimit = useCbiException && year >= 2015 ? baseLti + 0.5 : baseLti;
  const minDepositRate = year >= 2015 && year < 2023 && buyerType === 'mover' ? 0.2 : 0.1;

  const zoneResults = zonesList.map(z => {
    const baseRent = setup === 'solo_1bed' ? z.rent2026New1Bed : setup === 'share_2bed' ? z.rent2026New2Bed / 2 : z.rent2026New2Bed;
    const rIdx = RENT_INDEX[year] ?? 1;
    const prog = Math.max(0, Math.min(1, (year - 2012) / 14));
    const rTilt = 1 / z.rentGrowthTilt + (1 - 1 / z.rentGrowthTilt) * prog;
    const monthlyRent = Math.round((baseRent * rIdx * rTilt * (tenancy === 'existing' ? z.existingRatio : 1)) / 10) * 10;
    const rentSharePct = tax.netMonthly > 0 ? Math.round((monthlyRent / tax.netMonthly) * 100) : 100;
    const safeGrossForRent = solveGrossForTargetNetShare(monthlyRent, 0.3, filingStatus, year);

    const basePrice = propertyType === 'house_3bed' ? z.price2026House : propertyType === 'apt_2bed' ? z.price2026Apt : z.price2026All;
    const pIdx = PRICE_INDEX[year] ?? 1;
    const pTilt = 1 / z.priceGrowthTilt + (1 - 1 / z.priceGrowthTilt) * prog;
    const propertyPrice = Math.round((basePrice * pIdx * pTilt) / 1000) * 1000;

    const compRentBase = propertyType === 'apt_2bed' ? z.rent2026New2Bed : propertyType === 'house_3bed' ? z.rent2026New3Bed : Math.round((z.rent2026New2Bed + z.rent2026New3Bed) / 2);
    const comparableRent = Math.round((compRentBase * rIdx * rTilt) / 10) * 10;

    const minDepositEuro = Math.round(propertyPrice * minDepositRate);
    const stampDuty = calcStampDuty(propertyPrice);
    const legalFees = 4000;
    const htbCap = year >= 2026 ? 35000 : year >= 2020 ? 30000 : 20000;
    const htbGrant = useHelpToBuy && buyerType === 'ftb' && year >= 2017 && propertyPrice <= 500000
      ? Math.round(Math.min(htbCap, propertyPrice * 0.1, Math.max(0, tax.incomeTax * 4)))
      : 0;
    const upfrontCashNeeded = Math.max(0, minDepositEuro + stampDuty + legalFees - htbGrant);
    const maxMortgageByCbi = Math.round(grossAnnual * ltiLimit);
    const maxLoanByLtv = Math.round(propertyPrice * (1 - minDepositRate));
    const effectiveDeposit = typeof input.cashSavedEur === 'number'
      ? Math.max(0, input.cashSavedEur - stampDuty - legalFees) + htbGrant
      : minDepositEuro;
    const effectiveLoan = typeof input.cashSavedEur === 'number'
      ? Math.max(0, Math.min(maxLoanByLtv, propertyPrice - effectiveDeposit))
      : maxLoanByLtv;
    const maxBuyablePrice = typeof input.cashSavedEur === 'number' ? maxMortgageByCbi + effectiveDeposit : maxMortgageByCbi + minDepositEuro + htbGrant;
    const cashGap = typeof input.cashSavedEur === 'number' ? Math.max(0, upfrontCashNeeded - input.cashSavedEur) : 0;
    const fundingShortfall = Math.round(Math.max(Math.max(0, propertyPrice - maxBuyablePrice), cashGap));
    const passesCbiCap = fundingShortfall === 0;
    const monthlyMortgage = calcMonthlyPayment(effectiveLoan, rate, termYears);
    const mortgageNetSharePct = tax.netMonthly > 0 ? Math.round((monthlyMortgage / tax.netMonthly) * 100) : 100;
    const mortgageMinusRent = monthlyMortgage - comparableRent;
    const isRentTrapParadox = mortgageMinusRent < 0 && !passesCbiCap;
    const annualSavings20 = tax.netAnnual * 0.2;
    const yearsToSaveDeposit = annualSavings20 > 0 ? Number((upfrontCashNeeded / annualSavings20).toFixed(1)) : 99;
    const reqGrossCbi = Math.ceil(Math.max(0, propertyPrice - minDepositEuro - htbGrant) / ltiLimit / 500) * 500;
    const reqGrossCashflow = solveGrossForTargetNetShare(calcMonthlyPayment(Math.max(0, propertyPrice - minDepositEuro - htbGrant), rate, termYears), 0.3, filingStatus, year);
    const requiredGrossToBuy = Math.max(reqGrossCbi, reqGrossCashflow);

    return {
      id: z.id,
      code: z.code,
      name: z.name,
      eircodeKey: z.eircodeKey,
      neighbourhoods: z.neighbourhoods,
      region: z.region,
      monthlyRent,
      rentSharePct,
      leftAfterRent: tax.netMonthly - monthlyRent,
      safeGrossForRent,
      rentStatus: rentSharePct < 30 ? '<30% of net' : rentSharePct < 40 ? '30–40% of net' : rentSharePct <= 55 ? '40–55% of net' : '>55% of net',
      propertyPrice,
      monthlyMortgage,
      mortgageNetSharePct,
      comparableRent,
      mortgageMinusRent,
      passesCbiCap,
      fundingShortfall,
      upfrontCashNeeded,
      htbGrant,
      yearsToSaveDeposit,
      isRentTrapParadox,
      requiredGrossToBuy
    };
  });

  const matchedZone = matchZoneInList(zonesList, input.postcodeOrArea);
  const focusZone = matchedZone ? zoneResults.find(z => z.id === matchedZone.id)! : null;
  const rentAffordableCount = zoneResults.filter(z => z.rentSharePct <= 30).length;
  const buyableCount = zoneResults.filter(z => z.passesCbiCap).length;
  const paradoxCount = zoneResults.filter(z => z.isRentTrapParadox).length;

  const sortedByRent = [...zoneResults].sort((a, b) => a.monthlyRent - b.monthlyRent);
  const sortedByPrice = [...zoneResults].sort((a, b) => a.propertyPrice - b.propertyPrice);
  const primaryMode = mode === 'mortgage' ? 'mortgage' : 'rent';

  const rentUrls = buildDataLabUrls('rent-map', 'rentmap.datalab.broc.fi', city);
  const mortgageUrls = buildDataLabUrls('mortgage-map', 'mortgagemap.datalab.broc.fi', city);
  const activeUrls = primaryMode === 'mortgage' ? mortgageUrls : rentUrls;
  const interactiveUrl = activeUrls.interactiveUrl;
  const canonicalUrl = activeUrls.canonicalUrl;

  const widget: DataLabWidgetPayload = {
    toolId: primaryMode === 'mortgage' ? 'mortgage-map' : 'rent-map',
    agent: primaryMode === 'mortgage' ? 'clive' : 'clara',
    title: primaryMode === 'mortgage' ? `Clive · ${cityCfg.name} Mortgage Reality Map (${year})` : `Clara · ${cityCfg.name} Rent Reality Map (${year})`,
    subtitle: `${fmtEur(grossAnnual)} gross (${filingStatus === 'couple_dual' ? 'Dual Couple' : 'Single'}) → ${fmtEur(tax.netMonthly)}/mo net take-home`,
    pillText: primaryMode === 'mortgage' ? `${buyableCount}/${totalZoneCount} Buyable (${ltiLimit}× CBI)` : `${rentAffordableCount}/${totalZoneCount} Affordable (<30%)`,
    interactiveUrl,
    canonicalUrl,
    interactiveCtaLabel: primaryMode === 'mortgage' ? `Open ${cityCfg.name} Mortgage Map ↗` : `Open ${cityCfg.name} Rent Map ↗`,
    kpis: focusZone
      ? [
          { label: `${focusZone.name} (${focusZone.eircodeKey})`, value: primaryMode === 'mortgage' ? fmtEur(focusZone.propertyPrice) : `${fmtEur(focusZone.monthlyRent)}/mo`, sub: focusZone.neighbourhoods.split(',').slice(0, 2).join(',') },
          { label: primaryMode === 'mortgage' ? 'Monthly Mortgage' : '% of Net Take-Home', value: primaryMode === 'mortgage' ? `${fmtEur(focusZone.monthlyMortgage)}/mo` : `${focusZone.rentSharePct}%`, sub: primaryMode === 'mortgage' ? `${focusZone.mortgageNetSharePct}% of net pay` : `${fmtEur(focusZone.leftAfterRent)}/mo left after rent`, tone: (primaryMode === 'mortgage' ? focusZone.passesCbiCap : focusZone.rentSharePct <= 30) ? 'emerald' : 'danger' },
          { label: primaryMode === 'mortgage' ? `CBI ${ltiLimit}× Verdict` : 'Safe Gross (<30%)', value: primaryMode === 'mortgage' ? (focusZone.passesCbiCap ? 'Passes Cap' : `-${fmtEur(focusZone.fundingShortfall)}`) : fmtEur(focusZone.safeGrossForRent), sub: primaryMode === 'mortgage' ? `Upfront cash: ${fmtEur(focusZone.upfrontCashNeeded)}` : 'Gross needed for <30% rent', tone: focusZone.passesCbiCap ? 'emerald' : 'amber' },
          { label: 'Rent Trap Paradox', value: focusZone.mortgageMinusRent < 0 ? `${fmtEur(Math.abs(focusZone.mortgageMinusRent))}/mo cheaper` : `+${fmtEur(focusZone.mortgageMinusRent)}/mo vs rent`, sub: focusZone.isRentTrapParadox ? 'Cheaper than rent, CBI blocked!' : 'Mortgage vs comparable rent' }
        ]
      : [
          { label: `${year} Irish Net Pay`, value: `${fmtEur(tax.netMonthly)}/mo`, sub: `PAYE ${fmtEur(tax.incomeTax)} · USC ${fmtEur(tax.usc)} · PRSI ${fmtEur(tax.prsi)}` },
          { label: 'Rent Affordable (<30%)', value: `${rentAffordableCount} of ${totalZoneCount}`, sub: `30% safe cap: ${fmtEur(tax.netMonthly * 0.3)}/mo`, tone: rentAffordableCount > 5 ? 'emerald' : 'danger' },
          { label: `CBI ${ltiLimit}× Buyable`, value: `${buyableCount} of ${totalZoneCount}`, sub: `Max loan: ${fmtEur(grossAnnual * ltiLimit)}`, tone: buyableCount > 5 ? 'emerald' : 'amber' },
          { label: 'Rent Trap Paradox Zones', value: `${paradoxCount} zones`, sub: 'Mortgage < RTB rent, yet CBI blocked' }
        ],
    tableHeaders: primaryMode === 'mortgage'
      ? ['Zone', 'Median Price', 'Mortgage/mo', 'vs RTB Rent', 'CBI Verdict', 'Salary Needed']
      : ['Zone', 'Monthly Rent', '% Net Pay', 'Left Over/mo', 'Safe Gross (<30%)', 'Status'],
    tableRows: (primaryMode === 'mortgage' ? sortedByPrice : sortedByRent).slice(0, 12).map(z => ({
      highlight: Boolean(focusZone && z.id === focusZone.id),
      cells: primaryMode === 'mortgage'
        ? [
            `${z.name} (${z.eircodeKey})`,
            fmtEur(z.propertyPrice),
            `${fmtEur(z.monthlyMortgage)} (${z.mortgageNetSharePct}%)`,
            `${fmtEur(z.mortgageMinusRent, true)}/mo${z.isRentTrapParadox ? ' [Trap]' : ''}`,
            z.passesCbiCap ? `Passes ${ltiLimit}×` : `-${fmtEur(z.fundingShortfall)}`,
            fmtEur(z.requiredGrossToBuy)
          ]
        : [
            `${z.name} (${z.eircodeKey})`,
            `${fmtEur(z.monthlyRent)}/mo`,
            `${z.rentSharePct}%`,
            `${fmtEur(z.leftAfterRent)}/mo`,
            fmtEur(z.safeGrossForRent),
            z.rentStatus
          ]
    })),
    agentTip:
      primaryMode === 'mortgage'
        ? `${paradoxCount} ${cityCfg.name} & commuter zones are currently in the "Rent Trap Paradox" on ${fmtEur(grossAnnual)} — where monthly mortgage repayments are cheaper than 2026 RTB rent, yet Central Bank ${ltiLimit}× LTI caps block purchase.`
        : `Spending under 30% of net pay (${fmtEur(tax.netMonthly * 0.3)}/mo) leaves room for emergency savings. Don’t forget Revenue’s €1,000 Rent Tax Credit (€2,000 for couples)!`,
    dataSources: ['RTB/ESRI Q1 2026 Rent Index', 'CSO RPPI (HPM04/HPM08)', 'Central Bank of Ireland Mortgage Rules', 'Revenue.ie 2026 PAYE/USC/4.2% PRSI']
  };

  const mdLines: string[] = [
    `## 1. Broc Data Lab — ${cityCfg.name} ${mode === 'mortgage' ? 'Mortgage' : mode === 'rent' ? 'Rent' : 'Rent & Mortgage'} Reality Analysis (${year})`,
    `- **Interactive Choropleth Maps**: [${cityCfg.name} Rent Map](${rentUrls.interactiveUrl}) · [${cityCfg.name} Mortgage Map](${mortgageUrls.interactiveUrl}) ([${activeUrls.hubUrl.replace('https://', '')}](${activeUrls.hubUrl}))`,
    `- **${year} Irish Take-Home Pay (${fmtEur(grossAnnual)} gross, ${filingStatus === 'couple_dual' ? 'Dual-Income Couple' : 'Single PAYE'})**: **${fmtEur(tax.netMonthly)}/mo net** (${fmtEur(tax.netAnnual)}/yr — PAYE ${fmtEur(tax.incomeTax)}, USC ${fmtEur(tax.usc)}, PRSI ${fmtEur(tax.prsi)}; ${(tax.effectiveTaxRate * 100).toFixed(1)}% effective / ${(tax.marginalTaxRate * 100).toFixed(1)}% marginal)`,
    `- **${cityCfg.name} Affordability Snapshot (${totalZoneCount} Zones & Commuter Hubs)**:`,
    `  - **Rent Affordable (<30% of net pay = ${fmtEur(tax.netMonthly * 0.3)}/mo)**: **${rentAffordableCount} of ${totalZoneCount} zones** (${setup}, ${tenancy} tenancy)`,
    `  - **Mortgage Buyable under Central Bank ${ltiLimit}× LTI Cap (Max Loan ${fmtEur(grossAnnual * ltiLimit)})**: **${buyableCount} of ${totalZoneCount} zones** (${propertyType}, ${(rate * 100).toFixed(2)}% over ${termYears} yrs${useHelpToBuy ? ', incl. Help to Buy' : ''})`,
    `  - **Rent Trap Paradox Zones**: **${paradoxCount} zones** where monthly mortgage is cheaper than comparable RTB rent, yet CBI borrowing limits block purchase`
  ];

  if (focusZone) {
    mdLines.push(
      '',
      `### 2. Zone Spotlight — ${focusZone.name} (${focusZone.eircodeKey}: ${focusZone.neighbourhoods})`,
      `- **RTB Monthly Rent (${setup}, ${tenancy})**: **${fmtEur(focusZone.monthlyRent)}/mo** (**${focusZone.rentSharePct}%** of net pay · ${fmtEur(focusZone.leftAfterRent)}/mo remaining · Status: **${focusZone.rentStatus}** · Gross needed for <30% rent: **${fmtEur(focusZone.safeGrossForRent)}**)`,
      `- **CSO Median Purchase Price (${propertyType})**: **${fmtEur(focusZone.propertyPrice)}** → **${fmtEur(focusZone.monthlyMortgage)}/mo** mortgage (**${focusZone.mortgageNetSharePct}%** of net pay · Upfront cash needed incl. 1% Stamp Duty & legal: **${fmtEur(focusZone.upfrontCashNeeded)}**${focusZone.htbGrant > 0 ? ` after -${fmtEur(focusZone.htbGrant)} HTB` : ''} · ~${focusZone.yearsToSaveDeposit} yrs at 20% savings rate)`,
      `- **Central Bank ${ltiLimit}× Verdict**: **${focusZone.passesCbiCap ? 'Passes CBI Cap' : `Locked Out by ${fmtEur(focusZone.fundingShortfall)}`}** · Mortgage vs Comparable Rent (${fmtEur(focusZone.comparableRent)}/mo): **${fmtEur(focusZone.mortgageMinusRent, true)}/mo**${focusZone.isRentTrapParadox ? ' (**Rent Trap Paradox!**)' : ''} · Gross salary required to buy safely: **${fmtEur(focusZone.requiredGrossToBuy)}**`
    );
  }

  mdLines.push(
    '',
    `### ${focusZone ? '3' : '2'}. ${cityCfg.name} & Commuter Belt Leaderboard (Top 12 Most Accessible Zones)`,
    '| Zone / Eircode | Rent/mo (% Net) | Safe Rent Salary | Median Buy Price | Mortgage/mo | CBI Verdict | Buy Salary Needed |',
    '| :--- | :--- | :--- | :--- | :--- | :--- | :--- |',
    ...(primaryMode === 'mortgage' ? sortedByPrice : sortedByRent).slice(0, 12).map(
      z =>
        `| **${z.name} (${z.eircodeKey})** | ${fmtEur(z.monthlyRent)} (${z.rentSharePct}%) | ${fmtEur(z.safeGrossForRent)} | ${fmtEur(z.propertyPrice)} | ${fmtEur(z.monthlyMortgage)}/mo | ${z.passesCbiCap ? `Passes ${ltiLimit}×` : `Gap -${fmtEur(z.fundingShortfall)}`} | ${fmtEur(z.requiredGrossToBuy)} |`
    ),
    '',
    buildBrocPersonalizedBridgeMarkdown({ contextType: 'price-compare', categoryLabel: `${cityCfg.name} Housing & Deposit Strategy`, annualSavingsEur: 1440 }).replace(/^### /, `### ${focusZone ? '4' : '3'}. `)
  );

  return {
    city,
    tax,
    summary: { city, cityName: cityCfg.name, year, rentAffordableCount, buyableCount, paradoxCount, totalZones: zoneResults.length, ltiLimit, interactiveUrl, canonicalUrl },
    focusZone,
    zones: zoneResults,
    widget,
    markdown: mdLines.join('\n')
  };
}

// ─── 3. COMMUTER BELT REALITY MAP (16 LEINSTER TOWNS) ────────────────────────

export interface CommuterTown {
  id: string;
  name: string;
  county: string;
  medianHousePrice: number;
  oneWayKm: number;
  oneWayDriveMins: number;
  oneWayRailBusMins: number;
  returnTollEur: number;
  annualRailBusPassGross: number;
  leapSingleEur: number;
  weeklyCapEur: number;
  leapFareZone: string;
  corridor: string;
}

export const COMMUTER_TOWNS: CommuterTown[] = [
  { id: 'dublin_inner', name: 'Dublin Suburbs (D6W/D9/D14)', county: 'Dublin', medianHousePrice: 575000, oneWayKm: 7, oneWayDriveMins: 28, oneWayRailBusMins: 25, returnTollEur: 0, annualRailBusPassGross: 960, leapSingleEur: 2.0, weeklyCapEur: 24, leapFareZone: 'Zone 1 · TFI 90-Min', corridor: 'Dublin' },
  { id: 'dublin_outer', name: 'Outer Dublin (D15/D24/Swords)', county: 'Dublin', medianHousePrice: 445000, oneWayKm: 16, oneWayDriveMins: 42, oneWayRailBusMins: 38, returnTollEur: 4.8, annualRailBusPassGross: 960, leapSingleEur: 2.0, weeklyCapEur: 24, leapFareZone: 'Zone 1 · TFI 90-Min', corridor: 'Dublin' },
  { id: 'drogheda', name: 'Drogheda', county: 'Louth', medianHousePrice: 355000, oneWayKm: 50, oneWayDriveMins: 62, oneWayRailBusMins: 52, returnTollEur: 4.6, annualRailBusPassGross: 1750, leapSingleEur: 6.0, weeklyCapEur: 50, leapFareZone: 'Zone 3 Rail', corridor: 'North (M1)' },
  { id: 'dundalk', name: 'Dundalk', county: 'Louth', medianHousePrice: 315000, oneWayKm: 82, oneWayDriveMins: 78, oneWayRailBusMins: 66, returnTollEur: 4.6, annualRailBusPassGross: 3480, leapSingleEur: 11.5, weeklyCapEur: 0, leapFareZone: 'InterCity Rail', corridor: 'North (M1)' },
  { id: 'ashbourne', name: 'Ashbourne', county: 'Meath', medianHousePrice: 415000, oneWayKm: 25, oneWayDriveMins: 46, oneWayRailBusMins: 48, returnTollEur: 4.8, annualRailBusPassGross: 1295, leapSingleEur: 3.7, weeklyCapEur: 31, leapFareZone: 'Zone 2 Bus', corridor: 'North-West (M3)' },
  { id: 'navan', name: 'Navan', county: 'Meath', medianHousePrice: 355000, oneWayKm: 51, oneWayDriveMins: 64, oneWayRailBusMins: 65, returnTollEur: 6.8, annualRailBusPassGross: 2068.5, leapSingleEur: 6.3, weeklyCapEur: 59, leapFareZone: 'Zone 4 Bus', corridor: 'North-West (M3)' },
  { id: 'trim', name: 'Trim', county: 'Meath', medianHousePrice: 370000, oneWayKm: 47, oneWayDriveMins: 60, oneWayRailBusMins: 68, returnTollEur: 6.8, annualRailBusPassGross: 2068.5, leapSingleEur: 6.3, weeklyCapEur: 59, leapFareZone: 'Zone 4 Bus', corridor: 'North-West (M3)' },
  { id: 'maynooth', name: 'Maynooth', county: 'Kildare', medianHousePrice: 455000, oneWayKm: 26, oneWayDriveMins: 48, oneWayRailBusMins: 44, returnTollEur: 0, annualRailBusPassGross: 960, leapSingleEur: 2.0, weeklyCapEur: 24, leapFareZone: 'Zone 1 · TFI 90-Min', corridor: 'West (M4/M7)' },
  { id: 'celbridge', name: 'Celbridge / Leixlip', county: 'Kildare', medianHousePrice: 440000, oneWayKm: 22, oneWayDriveMins: 44, oneWayRailBusMins: 40, returnTollEur: 0, annualRailBusPassGross: 960, leapSingleEur: 2.0, weeklyCapEur: 24, leapFareZone: 'Zone 1 · TFI 90-Min', corridor: 'West (M4/M7)' },
  { id: 'naas', name: 'Naas / Sallins', county: 'Kildare', medianHousePrice: 425000, oneWayKm: 36, oneWayDriveMins: 54, oneWayRailBusMins: 38, returnTollEur: 4.8, annualRailBusPassGross: 1295, leapSingleEur: 3.9, weeklyCapEur: 31, leapFareZone: 'Zone 2 Rail', corridor: 'West (M4/M7)' },
  { id: 'newbridge', name: 'Newbridge', county: 'Kildare', medianHousePrice: 375000, oneWayKm: 46, oneWayDriveMins: 62, oneWayRailBusMins: 44, returnTollEur: 4.8, annualRailBusPassGross: 1750, leapSingleEur: 6.0, weeklyCapEur: 50, leapFareZone: 'Zone 3 Rail', corridor: 'West (M4/M7)' },
  { id: 'portlaoise', name: 'Portlaoise', county: 'Laois', medianHousePrice: 305000, oneWayKm: 86, oneWayDriveMins: 78, oneWayRailBusMins: 58, returnTollEur: 4.4, annualRailBusPassGross: 3420, leapSingleEur: 11.5, weeklyCapEur: 0, leapFareZone: 'InterCity Rail', corridor: 'West (M4/M7)' },
  { id: 'carlow', name: 'Carlow Town', county: 'Carlow', medianHousePrice: 295000, oneWayKm: 84, oneWayDriveMins: 76, oneWayRailBusMins: 68, returnTollEur: 0, annualRailBusPassGross: 3360, leapSingleEur: 11.5, weeklyCapEur: 0, leapFareZone: 'InterCity Rail', corridor: 'West (M4/M7)' },
  { id: 'greystones', name: 'Bray / Greystones', county: 'Wicklow', medianHousePrice: 515000, oneWayKm: 26, oneWayDriveMins: 50, oneWayRailBusMins: 50, returnTollEur: 0, annualRailBusPassGross: 1295, leapSingleEur: 3.9, weeklyCapEur: 31, leapFareZone: 'Zone 2 (Bray €2 TFI 90)', corridor: 'South (M11)' },
  { id: 'wicklow', name: 'Wicklow Town', county: 'Wicklow', medianHousePrice: 395000, oneWayKm: 52, oneWayDriveMins: 62, oneWayRailBusMins: 68, returnTollEur: 0, annualRailBusPassGross: 1750, leapSingleEur: 6.0, weeklyCapEur: 50, leapFareZone: 'Zone 3 Rail', corridor: 'South (M11)' },
  { id: 'gorey', name: 'Gorey', county: 'Wexford', medianHousePrice: 330000, oneWayKm: 88, oneWayDriveMins: 76, oneWayRailBusMins: 85, returnTollEur: 0, annualRailBusPassGross: 3480, leapSingleEur: 12.0, weeklyCapEur: 0, leapFareZone: 'InterCity Rail', corridor: 'South (M11)' }
];

export const CORK_COMMUTER_TOWNS: CommuterTown[] = [
  { id: 'city_inner', name: 'Cork Inner Suburbs', county: 'Cork', medianHousePrice: 395000, oneWayKm: 7, oneWayDriveMins: 24, oneWayRailBusMins: 22, returnTollEur: 0, annualRailBusPassGross: 900, leapSingleEur: 1.7, weeklyCapEur: 20.4, leapFareZone: 'Cork TFI 90-Min', corridor: 'Cork City' },
  { id: 'ballincollig', name: 'Ballincollig', county: 'Co. Cork', medianHousePrice: Math.round(395000 * 1.04), oneWayKm: 11, oneWayDriveMins: 22, oneWayRailBusMins: 25, returnTollEur: 0, annualRailBusPassGross: 1250, leapSingleEur: 1.7, weeklyCapEur: 20.4, leapFareZone: 'Cork TFI 90-Min', corridor: 'N22 / Future Luas Cork West' },
  { id: 'carrigaline', name: 'Carrigaline', county: 'Co. Cork', medianHousePrice: Math.round(395000 * 0.95), oneWayKm: 14, oneWayDriveMins: 26, oneWayRailBusMins: 32, returnTollEur: 0, annualRailBusPassGross: 1280, leapSingleEur: 2.4, weeklyCapEur: 0, leapFareZone: 'Cork Commuter Bus', corridor: 'N28 / Ringaskiddy Pharma Belt' },
  { id: 'cobh', name: 'Cobh', county: 'Co. Cork', medianHousePrice: Math.round(395000 * 0.82), oneWayKm: 22, oneWayDriveMins: 30, oneWayRailBusMins: 24, returnTollEur: 0, annualRailBusPassGross: 1320, leapSingleEur: 2.6, weeklyCapEur: 0, leapFareZone: 'Cork Commuter Rail', corridor: 'Cork Commuter Rail (Harbour)' },
  { id: 'midleton', name: 'Midleton', county: 'East Cork', medianHousePrice: Math.round(395000 * 0.86), oneWayKm: 23, oneWayDriveMins: 28, oneWayRailBusMins: 23, returnTollEur: 0, annualRailBusPassGross: 1320, leapSingleEur: 2.6, weeklyCapEur: 0, leapFareZone: 'Cork Commuter Rail', corridor: 'N25 / Midleton Rail Line' },
  { id: 'kinsale', name: 'Kinsale', county: 'South Cork', medianHousePrice: Math.round(395000 * 1.38), oneWayKm: 28, oneWayDriveMins: 34, oneWayRailBusMins: 45, returnTollEur: 0, annualRailBusPassGross: 1450, leapSingleEur: 3.7, weeklyCapEur: 0, leapFareZone: 'Regional TFI Bus', corridor: 'R600 Coastal Corridor' },
  { id: 'mallow', name: 'Mallow', county: 'North Cork', medianHousePrice: Math.round(395000 * 0.71), oneWayKm: 35, oneWayDriveMins: 36, oneWayRailBusMins: 24, returnTollEur: 0, annualRailBusPassGross: 1520, leapSingleEur: 4.5, weeklyCapEur: 0, leapFareZone: 'Cork–Mallow Rail', corridor: 'N20 / Cork–Dublin Mainline Rail' },
  { id: 'fermoy', name: 'Fermoy', county: 'North-East Cork', medianHousePrice: Math.round(395000 * 0.69), oneWayKm: 38, oneWayDriveMins: 34, oneWayRailBusMins: 50, returnTollEur: 4.6, annualRailBusPassGross: 1580, leapSingleEur: 4.5, weeklyCapEur: 0, leapFareZone: 'Regional TFI Bus', corridor: 'M8 Motorway' },
  { id: 'bandon', name: 'Bandon', county: 'West Cork Gateway', medianHousePrice: Math.round(395000 * 0.76), oneWayKm: 31, oneWayDriveMins: 35, oneWayRailBusMins: 45, returnTollEur: 0, annualRailBusPassGross: 1480, leapSingleEur: 4.1, weeklyCapEur: 0, leapFareZone: 'Regional TFI Bus', corridor: 'N71 Corridor' }
];

export const GALWAY_COMMUTER_TOWNS: CommuterTown[] = [
  { id: 'city_inner', name: 'Galway Inner Suburbs', county: 'Galway', medianHousePrice: 390000, oneWayKm: 7, oneWayDriveMins: 24, oneWayRailBusMins: 22, returnTollEur: 0, annualRailBusPassGross: 900, leapSingleEur: 1.55, weeklyCapEur: 0, leapFareZone: 'Galway City Leap', corridor: 'Galway City' },
  { id: 'oranmore', name: 'Oranmore', county: 'Co. Galway', medianHousePrice: Math.round(390000 * 1.06), oneWayKm: 11, oneWayDriveMins: 20, oneWayRailBusMins: 12, returnTollEur: 0, annualRailBusPassGross: 1180, leapSingleEur: 2.1, weeklyCapEur: 0, leapFareZone: 'Galway Commuter Rail', corridor: 'M6 / Oranmore Rail Station' },
  { id: 'barna', name: 'Barna (Bearna)', county: 'Connemara Gateway', medianHousePrice: Math.round(390000 * 1.28), oneWayKm: 9, oneWayDriveMins: 22, oneWayRailBusMins: 28, returnTollEur: 0, annualRailBusPassGross: 1150, leapSingleEur: 1.55, weeklyCapEur: 0, leapFareZone: 'Galway City Leap', corridor: 'R336 Coastal Road' },
  { id: 'clarinbridge', name: 'Clarinbridge & Kilcolgan', county: 'South Galway', medianHousePrice: Math.round(390000 * 1.08), oneWayKm: 16, oneWayDriveMins: 24, oneWayRailBusMins: 35, returnTollEur: 0, annualRailBusPassGross: 1250, leapSingleEur: 2.7, weeklyCapEur: 0, leapFareZone: 'Regional TFI Bus', corridor: 'M18 Corridor' },
  { id: 'athenry', name: 'Athenry', county: 'East Galway', medianHousePrice: Math.round(390000 * 0.82), oneWayKm: 23, oneWayDriveMins: 26, oneWayRailBusMins: 18, returnTollEur: 0, annualRailBusPassGross: 1340, leapSingleEur: 3.4, weeklyCapEur: 0, leapFareZone: 'Galway Commuter Rail', corridor: 'M6 / Rail Junction Hub' },
  { id: 'moycullen', name: 'Moycullen', county: 'West Galway', medianHousePrice: Math.round(390000 * 0.98), oneWayKm: 13, oneWayDriveMins: 24, oneWayRailBusMins: 30, returnTollEur: 0, annualRailBusPassGross: 1200, leapSingleEur: 2.4, weeklyCapEur: 0, leapFareZone: 'Regional TFI Bus', corridor: 'N59 Connemara Road' },
  { id: 'claregalway', name: 'Claregalway', county: 'North-East Galway', medianHousePrice: Math.round(390000 * 0.96), oneWayKm: 12, oneWayDriveMins: 22, oneWayRailBusMins: 28, returnTollEur: 0, annualRailBusPassGross: 1200, leapSingleEur: 2.4, weeklyCapEur: 0, leapFareZone: 'Regional TFI Bus', corridor: 'N83 / Parkmore Access' },
  { id: 'tuam', name: 'Tuam', county: 'North Galway', medianHousePrice: Math.round(390000 * 0.68), oneWayKm: 34, oneWayDriveMins: 32, oneWayRailBusMins: 42, returnTollEur: 0, annualRailBusPassGross: 1480, leapSingleEur: 4.5, weeklyCapEur: 0, leapFareZone: 'Regional TFI Bus', corridor: 'M17 Motorway' },
  { id: 'loughrea', name: 'Loughrea', county: 'East Galway', medianHousePrice: Math.round(390000 * 0.71), oneWayKm: 38, oneWayDriveMins: 35, oneWayRailBusMins: 45, returnTollEur: 3.8, annualRailBusPassGross: 1550, leapSingleEur: 4.8, weeklyCapEur: 0, leapFareZone: 'Regional TFI Bus', corridor: 'M6 / N65 Lakeside' }
];

function inferCityFromTownQuery(explicitCity?: DataLabCityId, focusTown?: string): DataLabCityId {
  if (explicitCity && CITY_HOUSING_CONFIG[explicitCity]) return explicitCity;
  if (!focusTown) return 'dublin';
  const q = focusTown.trim().toLowerCase();
  if (q === 'cork') return 'cork';
  if (q === 'galway') return 'galway';
  if (COMMUTER_TOWNS.some(t => t.id === q || t.name.toLowerCase().includes(q))) return 'dublin';
  if (CORK_COMMUTER_TOWNS.some(t => t.id !== 'city_inner' && (t.id === q || t.name.toLowerCase().includes(q) || t.county.toLowerCase().includes(q)))) return 'cork';
  if (GALWAY_COMMUTER_TOWNS.some(t => t.id !== 'city_inner' && (t.id === q || t.name.toLowerCase().includes(q) || t.county.toLowerCase().includes(q)))) return 'galway';
  return 'dublin';
}

export function compareDublinCommuterTowns(input: {
  city?: DataLabCityId;
  officeDaysPerWeek?: number;
  commuteMode?: 'petrol' | 'ev' | 'public_taxsaver';
  interestRatePct?: number;
  hourlyTimeValueEur?: number;
  taxSaverMarginalRate?: number;
  youngAdultLeap?: boolean;
  focusTown?: string;
} = {}) {
  const city = inferCityFromTownQuery(input.city, input.focusTown);
  const cityLabel = CITY_HOUSING_CONFIG[city].name;
  const beltLabel = city === 'cork' ? 'Cork & Munster' : city === 'galway' ? 'Galway & Connacht' : 'Leinster';
  const townsList = city === 'cork' ? CORK_COMMUTER_TOWNS : city === 'galway' ? GALWAY_COMMUTER_TOWNS : COMMUTER_TOWNS;
  const baseId = city === 'dublin' ? 'dublin_inner' : 'city_inner';

  const officeDays = Math.max(1, Math.min(5, Math.round(input.officeDaysPerWeek ?? 3)));
  const commuteMode = input.commuteMode || 'petrol';
  const interestRatePct = input.interestRatePct ?? 3.55;
  const defaultHourly = city === 'dublin' ? 20 : 18;
  const hourlyTimeValueEur = Math.max(0, input.hourlyTimeValueEur ?? defaultHourly);
  const taxSaverRate = input.taxSaverMarginalRate ?? 0.52;
  const youngAdultLeap = Boolean(input.youngAdultLeap);
  const annualOfficeDays = officeDays * 46;

  const raw = townsList.map(t => {
    const monthlyMortgage = calcMonthlyPayment(t.medianHousePrice * 0.9, interestRatePct / 100, 30);
    let annualCommuteCash = 0;
    let oneWayMins = t.oneWayDriveMins;
    let transitFareLabel = '';
    if (commuteMode === 'public_taxsaver') {
      oneWayMins = t.oneWayRailBusMins;
      const mult = youngAdultLeap ? 0.5 : 1;
      const effSingle = t.leapSingleEur * mult;
      const paygLeapAnnual = annualOfficeDays * (effSingle * 2);
      const effWeekly = t.weeklyCapEur > 0 ? t.weeklyCapEur * mult : 0;
      const weeklyAnnual = effWeekly > 0 ? 46 * effWeekly : Infinity;
      const afterTaxPass = t.annualRailBusPassGross * (1 - taxSaverRate);
      const bestAnnual = Math.min(paygLeapAnnual, weeklyAnnual, afterTaxPass);
      const yaSuffix = youngAdultLeap ? ' · 19–25' : '';
      if (bestAnnual === paygLeapAnnual) {
        annualCommuteCash = paygLeapAnnual;
        transitFareLabel = `${t.leapFareZone} (€${effSingle.toFixed(2)} Leap${yaSuffix})`;
      } else if (bestAnnual === weeklyAnnual) {
        annualCommuteCash = weeklyAnnual;
        transitFareLabel = `TFI 7-Day (€${effWeekly.toFixed(2).replace(/\.00$/, '')}/wk${yaSuffix})`;
      } else {
        annualCommuteCash = afterTaxPass;
        transitFareLabel = `TaxSaver ${Math.round(taxSaverRate * 100)}% Pass`;
      }
    } else {
      const perKm = city === 'dublin'
        ? (commuteMode === 'ev' ? 0.15 : 0.27)
        : (commuteMode === 'ev' ? 0.28 * 0.18 + 0.08 : 1.77 * 0.075 + 0.1);
      const parking = t.id === baseId ? 0 : city === 'dublin' ? 7 : 6;
      annualCommuteCash = annualOfficeDays * (t.oneWayKm * 2 * perKm + t.returnTollEur + parking);
    }
    const monthlyCommuteCash = Math.round(annualCommuteCash / 12);
    const trueMonthlyCashTotal = monthlyMortgage + monthlyCommuteCash;
    const annualCommuteHours = Math.round((annualOfficeDays * oneWayMins * 2) / 60);
    const workWeeksLostPerYear = Number((annualCommuteHours / 40).toFixed(1));
    const monthlyTimeCost = Math.round((annualCommuteHours * hourlyTimeValueEur) / 12);
    const allInMonthlyCostWithTime = trueMonthlyCashTotal + monthlyTimeCost;
    return {
      town: t,
      monthlyMortgage,
      monthlyCommuteCash,
      trueMonthlyCashTotal,
      annualCommuteHours,
      workWeeksLostPerYear,
      monthlyTimeCost,
      allInMonthlyCostWithTime,
      transitFareLabel,
      cashSavingVsDublinInner: 0,
      allInSavingVsDublinInner: 0
    };
  });

  const dublinBase = raw.find(x => x.town.id === baseId)!;
  for (const r of raw) {
    r.cashSavingVsDublinInner = dublinBase.trueMonthlyCashTotal - r.trueMonthlyCashTotal;
    r.allInSavingVsDublinInner = dublinBase.allInMonthlyCostWithTime - r.allInMonthlyCostWithTime;
  }

  const ranked = [...raw].sort((a, b) => a.allInMonthlyCostWithTime - b.allInMonthlyCostWithTime);
  const q = (input.focusTown || '').trim().toLowerCase();
  const focus = q && q !== city ? ranked.find(r => r.town.id === q || r.town.name.toLowerCase().includes(q) || r.town.county.toLowerCase().includes(q)) || null : null;
  const best = ranked[0];
  const urls = buildDataLabUrls('commuter-map', 'commutemap.datalab.broc.fi', city);

  const widget: DataLabWidgetPayload = {
    toolId: 'commuter-map',
    agent: 'clive',
    title: `Clive · ${cityLabel} Commuter Belt Reality Map (${officeDays}d/wk Office)`,
    subtitle: `${commuteMode === 'public_taxsaver' ? 'TFI 90 Leap PAYG vs TaxSaver 52%' : commuteMode === 'ev' ? 'EV Home Charging + Tolls' : 'Petrol/Diesel + Motorway Tolls'} · €${hourlyTimeValueEur}/hr time value`,
    pillText: `Top Value: ${best.town.name.split(' ')[0]} (${fmtEur(best.allInSavingVsDublinInner, true)}/mo)`,
    interactiveUrl: urls.interactiveUrl,
    canonicalUrl: urls.canonicalUrl,
    interactiveCtaLabel: `Open ${cityLabel} Commuter Map ↗`,
    kpis: [
      { label: '#1 All-In Winner', value: best.town.name, sub: `${fmtEur(best.allInMonthlyCostWithTime)}/mo all-in (${fmtEur(best.cashSavingVsDublinInner, true)} cash)`, tone: 'emerald' },
      { label: `${cityLabel} Suburbs Base`, value: `${fmtEur(dublinBase.trueMonthlyCashTotal)}/mo`, sub: `${fmtEur(dublinBase.town.medianHousePrice)} 3-bed median` },
      ...(focus
        ? [
            { label: `${focus.town.name} Cash`, value: `${fmtEur(focus.trueMonthlyCashTotal)}/mo`, sub: `Saves ${fmtEur(focus.cashSavingVsDublinInner, true)}/mo cash`, tone: (focus.cashSavingVsDublinInner >= 0 ? 'emerald' : 'danger') as 'emerald' | 'danger' },
            { label: `${focus.town.name} Commute`, value: `${focus.annualCommuteHours} hrs/yr`, sub: focus.transitFareLabel ? focus.transitFareLabel : `${focus.workWeeksLostPerYear} work weeks/yr` }
          ]
        : [
            { label: 'Transport Mode', value: commuteMode === 'public_taxsaver' ? 'TFI 90 / TaxSaver' : commuteMode === 'ev' ? 'EV Night Rate' : 'Petrol/Diesel', sub: `${officeDays} office days × 46 wks` },
            { label: 'Mortgage Basis', value: `${interestRatePct.toFixed(2)}%`, sub: '90% LTV · 30-yr term' }
          ])
    ],
    tableHeaders: ['Town (County)', '3-Bed Price', 'Mortgage', 'Commute/mo', 'Cash Total', 'Hrs/Yr', `All-In vs ${cityLabel}`],
    tableRows: ranked.map(r => ({
      highlight: Boolean(focus && r.town.id === focus.town.id),
      cells: [
        `${r.town.name} (${r.town.county})`,
        fmtEur(r.town.medianHousePrice),
        `${fmtEur(r.monthlyMortgage)}/mo`,
        r.transitFareLabel ? `${fmtEur(r.monthlyCommuteCash)}/mo (${r.transitFareLabel.split(' ')[0]})` : `${fmtEur(r.monthlyCommuteCash)}/mo`,
        `${fmtEur(r.trueMonthlyCashTotal)}/mo`,
        `${r.annualCommuteHours}h`,
        r.town.id === baseId ? 'Baseline' : `${fmtEur(r.allInSavingVsDublinInner, true)}/mo`
      ]
    })),
    agentTip: `Dropping from 5 days in the ${cityLabel} office to 2–3 days hybrid flips commuter economics dramatically—and on 1–3 office days/week, pay-as-you-go TFI 90-minute Leap (€2.00 in Dublin Zone 1 incl. Maynooth & Celbridge; €1.70 in Cork) often beats an annual TaxSaver pass.`,
    dataSources: ['CSO RPPI HPM08 3-Bed Medians', 'TII National Motorway Tolls (2026)', 'TFI 90-Min & NTA Commuter Zone Leap Fares (2026)', 'NTA TaxSaver 52% Relief']
  };

  const md = [
    `## 1. Broc Data Lab — ${beltLabel} Commuter Belt Reality Map (${officeDays} Office Days/Wk · ${commuteMode === 'public_taxsaver' ? 'TFI 90 Leap PAYG / TaxSaver' : commuteMode})`,
    `- **Interactive Map**: [${urls.interactiveUrl}](${urls.interactiveUrl}) ([${urls.canonicalUrl.replace('https://', '')}](${urls.canonicalUrl}))`,
    `- **Best All-In Value (incl. €${hourlyTimeValueEur}/hr time cost)**: **${best.town.name}** (${fmtEur(best.trueMonthlyCashTotal)}/mo cash · **${fmtEur(best.cashSavingVsDublinInner, true)}/mo cash** / **${fmtEur(best.allInSavingVsDublinInner, true)}/mo all-in** vs ${cityLabel} Suburbs)`,
    ...(focus
      ? [
          `- **Spotlight — ${focus.town.name} (${focus.town.county})**: Median 3-bed **${fmtEur(focus.town.medianHousePrice)}** → Mortgage **${fmtEur(focus.monthlyMortgage)}/mo** + Commute **${fmtEur(focus.monthlyCommuteCash)}/mo**${focus.transitFareLabel ? ` (${focus.transitFareLabel})` : ''} = **${fmtEur(focus.trueMonthlyCashTotal)}/mo cash** (${focus.annualCommuteHours} hrs/yr = ${focus.workWeeksLostPerYear} full work weeks; **${fmtEur(focus.allInSavingVsDublinInner, true)}/mo** all-in vs ${cityLabel})`
        ]
      : []),
    '',
    `### 2. All ${townsList.length} ${beltLabel} Commuter Towns Ranked by True All-In Cost`,
    `| Town (County) | Median 3-Bed | Mortgage/mo | Commute Cash/mo | True Cash/mo | Commute Hrs/Yr | All-In Saving vs ${cityLabel} |`,
    '| :--- | :--- | :--- | :--- | :--- | :--- | :--- |',
    ...ranked.map(
      r =>
        `| **${r.town.name}** (${r.town.county}) | ${fmtEur(r.town.medianHousePrice)} | ${fmtEur(r.monthlyMortgage)} | ${fmtEur(r.monthlyCommuteCash)}${r.transitFareLabel ? ` (${r.transitFareLabel})` : ''} | **${fmtEur(r.trueMonthlyCashTotal)}** | ${r.annualCommuteHours}h (${r.workWeeksLostPerYear}w) | **${r.town.id === baseId ? 'Baseline' : `${fmtEur(r.allInSavingVsDublinInner, true)}/mo`}** |`
    ),
    '',
    buildBrocPersonalizedBridgeMarkdown({ contextType: 'price-compare', categoryLabel: `${cityLabel} Mortgage, EV & Commuter Costs`, annualSavingsEur: Math.max(1200, best.cashSavingVsDublinInner * 12) }).replace(/^### /, '### 3. ')
  ].join('\n');

  return { city, ranked, focus, dublinBase, widget, markdown: md };
}

// ─── 4. “SHOULD I EMIGRATE?” SIMULATOR (7 GLOBAL CITIES × IRISH CAREERS) ────

const EMIGRATE_CAREERS: Record<string, { id: string; label: string; salariesEur: Record<string, number> }> = {
  nurse: { id: 'nurse', label: 'Staff Nurse (3–5 yrs)', salariesEur: { dublin: 46000, cork: 46000, galway: 46000, sydney: 58000, london: 44500, dubai: 54000, toronto: 57000, amsterdam: 49000 } },
  teacher: { id: 'teacher', label: 'Primary / Post-Primary Teacher', salariesEur: { dublin: 49000, cork: 49000, galway: 49000, sydney: 61000, london: 48000, dubai: 56000, toronto: 56000, amsterdam: 52000 } },
  software: { id: 'software', label: 'Software Engineer (Mid)', salariesEur: { dublin: 82000, cork: 74500, galway: 72500, sydney: 92000, london: 88000, dubai: 96000, toronto: 84000, amsterdam: 80000 } },
  accountant: { id: 'accountant', label: 'Qualified Accountant (ACA/ACCA)', salariesEur: { dublin: 72000, cork: 66000, galway: 64500, sydney: 81000, london: 78000, dubai: 88000, toronto: 73000, amsterdam: 71000 } },
  electrician: { id: 'electrician', label: 'Qualified Electrician / Trade', salariesEur: { dublin: 62000, cork: 59000, galway: 58000, sydney: 78000, london: 60000, dubai: 64000, toronto: 68000, amsterdam: 58000 } }
};

function progressiveTax(gross: number, brackets: Array<{ upTo: number; rate: number }>, flatLevy = 0, levyCap = Infinity): number {
  let rem = Math.max(0, gross);
  let prev = 0;
  let tax = 0;
  for (const b of brackets) {
    const width = b.upTo === Infinity ? rem : Math.max(0, b.upTo - prev);
    const slice = Math.min(rem, width);
    tax += slice * b.rate;
    rem -= slice;
    prev = b.upTo;
    if (rem <= 0) break;
  }
  return tax + Math.min(gross, levyCap) * flatLevy;
}

const EMIGRATE_CITIES = [
  {
    id: 'dublin', name: 'Dublin', country: 'Ireland', flag: '🇮🇪',
    rentMonthly: { roomshare: 1050, one_bed: 1850 }, livingCostsMonthly: 860,
    note: '52% marginal tax >€44k · RTB Q1 2026 Dublin rents',
    taxFn: (g: number) => { const t = calculateIrishTakeHomePay(g, 'single', 2026); return { netAnnual: t.netAnnual, effRate: t.effectiveTaxRate, pensionYr: Math.round(g * 0.04) }; }
  },
  {
    id: 'cork', name: 'Cork', country: 'Ireland', flag: '🇮🇪',
    rentMonthly: { roomshare: 880, one_bed: 1620 }, livingCostsMonthly: 810,
    note: 'Apple/Biopharma hub · ~€430/mo lower 1-bed rent than Dublin',
    taxFn: (g: number) => { const t = calculateIrishTakeHomePay(g, 'single', 2026); return { netAnnual: t.netAnnual, effRate: t.effectiveTaxRate, pensionYr: Math.round(g * 0.04) }; }
  },
  {
    id: 'galway', name: 'Galway', country: 'Ireland', flag: '🇮🇪',
    rentMonthly: { roomshare: 850, one_bed: 1580 }, livingCostsMonthly: 800,
    note: 'MedTech & University hub · ~€470/mo lower 1-bed rent than Dublin',
    taxFn: (g: number) => { const t = calculateIrishTakeHomePay(g, 'single', 2026); return { netAnnual: t.netAnnual, effRate: t.effectiveTaxRate, pensionYr: Math.round(g * 0.04) }; }
  },
  {
    id: 'sydney', name: 'Sydney', country: 'Australia', flag: '🇦🇺',
    rentMonthly: { roomshare: 1120, one_bed: 1920 }, livingCostsMonthly: 920,
    note: '12% mandatory Employer Superannuation + lower mid-band tax',
    taxFn: (g: number) => { const t = progressiveTax(g, [{ upTo: 11000, rate: 0 }, { upTo: 27300, rate: 0.16 }, { upTo: 81800, rate: 0.3 }, { upTo: 115000, rate: 0.37 }, { upTo: Infinity, rate: 0.45 }], 0.02); return { netAnnual: Math.round(g - t), effRate: g > 0 ? t / g : 0, pensionYr: Math.round(g * 0.12) }; }
  },
  {
    id: 'london', name: 'London', country: 'United Kingdom', flag: '🇬🇧',
    rentMonthly: { roomshare: 1220, one_bed: 2150 }, livingCostsMonthly: 980,
    note: '£20k/yr tax-free ISA wrapper (zero Deemed Disposal!) · High rent',
    taxFn: (g: number) => { const it = progressiveTax(g, [{ upTo: 14800, rate: 0 }, { upTo: 59100, rate: 0.2 }, { upTo: 147000, rate: 0.4 }, { upTo: Infinity, rate: 0.45 }]); const ni = Math.max(0, Math.min(g, 59100) - 14800) * 0.08 + Math.max(0, g - 59100) * 0.02; return { netAnnual: Math.round(g - it - ni), effRate: g > 0 ? (it + ni) / g : 0, pensionYr: Math.round(g * 0.05) }; }
  },
  {
    id: 'dubai', name: 'Dubai', country: 'UAE', flag: '🇦🇪',
    rentMonthly: { roomshare: 1180, one_bed: 1980 }, livingCostsMonthly: 1020,
    note: '0% income tax · High summer utilities & upfront annual rent cheques',
    taxFn: (g: number) => ({ netAnnual: Math.round(g), effRate: 0, pensionYr: Math.round(g * 0.058) })
  },
  {
    id: 'toronto', name: 'Toronto', country: 'Canada', flag: '🇨🇦',
    rentMonthly: { roomshare: 960, one_bed: 1680 }, livingCostsMonthly: 890,
    note: 'TFSA tax-free investing · Moderate Ontario income tax',
    taxFn: (g: number) => { const t = progressiveTax(g, [{ upTo: 10500, rate: 0 }, { upTo: 36000, rate: 0.2 }, { upTo: 72000, rate: 0.296 }, { upTo: 105000, rate: 0.379 }, { upTo: Infinity, rate: 0.434 }], 0.0595, 47000); return { netAnnual: Math.round(g - t), effRate: g > 0 ? t / g : 0, pensionYr: Math.round(g * 0.04) }; }
  },
  {
    id: 'amsterdam', name: 'Amsterdam', country: 'Netherlands', flag: '🇳🇱',
    rentMonthly: { roomshare: 1080, one_bed: 1940 }, livingCostsMonthly: 910,
    note: '30% Expat ruling helps skilled hires · Tight rental supply',
    taxFn: (g: number) => { const raw = progressiveTax(g * 0.78, [{ upTo: 38000, rate: 0.31 }, { upTo: 75500, rate: 0.37 }, { upTo: Infinity, rate: 0.495 }]); const tax = Math.max(0, raw - 3000); return { netAnnual: Math.round(Math.max(0, g - tax)), effRate: g > 0 ? tax / g : 0, pensionYr: Math.round(g * 0.07) }; }
  }
];

export function simulateIrelandEmigration(input: {
  city?: DataLabCityId;
  career?: 'nurse' | 'teacher' | 'software' | 'accountant' | 'electrician';
  housingStyle?: 'roomshare' | 'one_bed';
  seniorityMultiplier?: number;
  customDublinSalaryEur?: number;
} = {}) {
  const city: DataLabCityId = input.city && CITY_HOUSING_CONFIG[input.city] ? input.city : 'dublin';
  const careerObj = EMIGRATE_CAREERS[input.career || 'software'] || EMIGRATE_CAREERS.software;
  const housingStyle = input.housingStyle || 'one_bed';
  const mult = input.customDublinSalaryEur && input.customDublinSalaryEur > 0
    ? input.customDublinSalaryEur / careerObj.salariesEur[city]
    : Math.max(0.6, Math.min(2.0, input.seniorityMultiplier ?? 1.0));

  const results = EMIGRATE_CITIES.map(c => {
    const grossAnnual = Math.round((careerObj.salariesEur[c.id] ?? 55000) * mult);
    const { netAnnual, effRate, pensionYr } = c.taxFn(grossAnnual);
    const netMonthly = Math.round(netAnnual / 12);
    const rentMonthly = c.rentMonthly[housingStyle];
    const livingMonthly = c.livingCostsMonthly;
    const monthlySavings = netMonthly - rentMonthly - livingMonthly;
    const threeYearCashSaved = monthlySavings * 36;
    const monthsToSave50kDeposit = monthlySavings > 0 ? Math.ceil(50000 / monthlySavings) : null;
    return {
      id: c.id,
      name: c.name,
      country: c.country,
      flag: c.flag,
      grossAnnual,
      netMonthly,
      effectiveTaxRatePct: Number((effRate * 100).toFixed(1)),
      rentMonthly,
      livingMonthly,
      monthlySavings,
      threeYearCashSaved,
      employerPensionThreeYears: pensionYr * 3,
      monthsToSave50kDeposit,
      deltaVsDublinMonthly: 0,
      note: c.note
    };
  });

  const dublin = results.find(r => r.id === 'dublin')!;
  const homeBase = results.find(r => r.id === city) || dublin;
  for (const r of results) r.deltaVsDublinMonthly = r.monthlySavings - homeBase.monthlySavings;
  const ranked = [...results].sort((a, b) => b.monthlySavings - a.monthlySavings);
  const top = ranked[0];
  const maxSav = Math.max(500, ...ranked.map(r => r.monthlySavings));
  const urls = buildDataLabUrls('emigrate', 'emigrate.datalab.broc.fi', city);

  const widget: DataLabWidgetPayload = {
    toolId: 'emigrate',
    agent: 'clara',
    title: `Clara · “Should I Emigrate?” Simulator (${careerObj.label})`,
    subtitle: `${housingStyle === 'roomshare' ? 'Roomshare' : 'Solo 1-Bed Apt'} · 3-Year €50k Home Deposit Sprint across 8 Cities`,
    pillText: `#1 ${top.flag} ${top.name} (${fmtEur(top.monthlySavings, true)}/mo)`,
    interactiveUrl: urls.interactiveUrl,
    canonicalUrl: urls.canonicalUrl,
    interactiveCtaLabel: 'Open Emigrate Simulator ↗',
    kpis: [
      { label: '#1 Monthly Saver', value: `${top.flag} ${top.name}`, sub: `${fmtEur(top.monthlySavings, true)}/mo (${fmtEur(top.deltaVsDublinMonthly, true)} vs ${homeBase.name})`, tone: 'emerald' },
      { label: `🇮🇪 ${homeBase.name} Surplus`, value: `${fmtEur(homeBase.monthlySavings, true)}/mo`, sub: `3-yr pot: ${fmtEur(Math.max(0, homeBase.threeYearCashSaved))}`, tone: homeBase.monthlySavings > 500 ? 'default' : 'amber' },
      { label: `Top 3-Yr Deposit Pot`, value: fmtEur(Math.max(0, top.threeYearCashSaved)), sub: `+ ${fmtEur(top.employerPensionThreeYears)} employer pension/super`, tone: 'emerald' },
      { label: 'Time to €50k Deposit', value: top.monthsToSave50kDeposit ? `${(top.monthsToSave50kDeposit / 12).toFixed(1)} yrs` : 'N/A', sub: homeBase.monthsToSave50kDeposit ? `vs ${(homeBase.monthsToSave50kDeposit / 12).toFixed(1)} yrs in ${homeBase.name}` : `${homeBase.name} in monthly deficit` }
    ],
    bars: ranked.map(r => ({
      label: `${r.flag} ${r.name}`,
      valueText: `${fmtEur(r.monthlySavings, true)}/mo`,
      pct: r.monthlySavings > 0 ? Math.round((r.monthlySavings / maxSav) * 100) : 4,
      color: r.monthlySavings <= 0 ? '#ef4444' : r.country === 'Ireland' ? '#0284c7' : '#10b981',
      sub: `Gross ${fmtEur(r.grossAnnual)} · Tax ${r.effectiveTaxRatePct}% · Rent ${fmtEur(r.rentMonthly)}/mo`
    })),
    tableHeaders: ['City', 'Gross (EUR)', 'Net/mo', 'Rent/mo', 'Surplus/mo', '3-Yr Cash Pot', '€50k Deposit'],
    tableRows: ranked.map(r => ({
      highlight: r.id === top.id || r.id === homeBase.id,
      cells: [
        `${r.flag} ${r.name}`,
        fmtEur(r.grossAnnual),
        fmtEur(r.netMonthly),
        fmtEur(r.rentMonthly),
        `${fmtEur(r.monthlySavings, true)}/mo`,
        fmtEur(Math.max(0, r.threeYearCashSaved)),
        r.monthsToSave50kDeposit ? `${(r.monthsToSave50kDeposit / 12).toFixed(1)} yrs` : 'Deficit'
      ]
    })),
    agentTip: 'Emigrating mid-year? Claim Split-Year Treatment & unused Irish PAYE credits on Revenue myAccount — leaving Ireland mid-year often unlocks a €1,500–€3,500 tax refund.',
    dataSources: ['Revenue.ie 2026 PAYE/USC/PRSI', 'ATO Australia (+12% Super)', 'HMRC UK', 'CRA Canada', 'RTB Q1 2026 Rents']
  };

  const md = [
    `## 1. Broc Data Lab — “Should I Emigrate?” 8-City Deposit Sprint (${careerObj.label} · ${housingStyle === 'roomshare' ? 'Roomshare' : 'Solo 1-Bed'})`,
    `- **Interactive Simulator**: [${urls.interactiveUrl}](${urls.interactiveUrl}) ([${urls.canonicalUrl.replace('https://', '')}](${urls.canonicalUrl}))`,
    `- **#1 Savings Destination**: **${top.flag} ${top.name}** (**${fmtEur(top.monthlySavings, true)}/mo** surplus · **${fmtEur(Math.max(0, top.threeYearCashSaved))}** 3-yr cash pot + **${fmtEur(top.employerPensionThreeYears)}** employer super/pension · **${fmtEur(top.deltaVsDublinMonthly, true)}/mo** vs ${homeBase.name})`,
    `- **🇮🇪 ${homeBase.name} Baseline**: Gross ${fmtEur(homeBase.grossAnnual)} → Net ${fmtEur(homeBase.netMonthly)}/mo − Rent ${fmtEur(homeBase.rentMonthly)}/mo − Living ${fmtEur(homeBase.livingMonthly)}/mo = **${fmtEur(homeBase.monthlySavings, true)}/mo** (${homeBase.monthsToSave50kDeposit ? `${(homeBase.monthsToSave50kDeposit / 12).toFixed(1)} yrs to €50k deposit` : 'monthly deficit on solo 1-bed'})`,
    '',
    '### 2. All 8 Cities Ranked by Monthly Savings Surplus (EUR Equivalent)',
    '| City | Local Gross (EUR) | Effective Tax | Net/mo | Rent/mo | Monthly Surplus | 3-Yr Cash Pot | 3-Yr Employer Super | Time to €50k |',
    '| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |',
    ...ranked.map(
      r =>
        `| **${r.flag} ${r.name}** | ${fmtEur(r.grossAnnual)} | ${r.effectiveTaxRatePct}% | ${fmtEur(r.netMonthly)} | ${fmtEur(r.rentMonthly)} | **${fmtEur(r.monthlySavings, true)}/mo** | ${fmtEur(Math.max(0, r.threeYearCashSaved))} | +${fmtEur(r.employerPensionThreeYears)} | ${r.monthsToSave50kDeposit ? `${(r.monthsToSave50kDeposit / 12).toFixed(1)} yrs` : 'Deficit'} |`
    ),
    '',
    buildBrocPersonalizedBridgeMarkdown({ contextType: 'general', annualSavingsEur: 1800 }).replace(/^### /, '### 3. ')
  ].join('\n');

  return { city, career: careerObj.label, housingStyle, ranked, dublin, homeBase, widget, markdown: md };
}

// ─── 5. CHILDCARE & 2ND EARNER REALITY + 2026 IRISH TAX ──────────────────────

const CRECHE_REGIONS: Record<string, { label: string; monthlyFee: number }> = {
  dublin_south: { label: 'Dublin (South / City)', monthlyFee: 1380 },
  dublin_north_west: { label: 'Dublin (North / West)', monthlyFee: 1210 },
  commuter: { label: 'Commuter Belt (Kildare / Wicklow / Meath)', monthlyFee: 1090 },
  cork: { label: 'Cork City & Suburbs', monthlyFee: 1180 },
  galway: { label: 'Galway City & Suburbs', monthlyFee: 1120 },
  cork_galway: { label: 'Cork / Galway / Limerick', monthlyFee: 1120 },
  regional: { label: 'Rest of Ireland', monthlyFee: 860 }
};

export function calculateIrelandChildcareAndTax(input: {
  city?: DataLabCityId;
  partner1GrossEur?: number;
  partner2GrossEur?: number;
  partner2HoursPerWeek?: number;
  region?: 'dublin_south' | 'dublin_north_west' | 'commuter' | 'cork' | 'galway' | 'cork_galway' | 'regional';
  monthlyCrecheFeePerChildEur?: number;
  childrenInFullCreche?: number;
  childrenInEcce?: number;
  monthlyCommuteAndWorkCostsEur?: number;
  useNcsSubsidy?: boolean;
} = {}) {
  const inferredCity: DataLabCityId = input.city && CITY_HOUSING_CONFIG[input.city]
    ? input.city
    : input.region === 'cork'
      ? 'cork'
      : input.region === 'galway'
        ? 'galway'
        : 'dublin';
  const defaultRegionKey = input.region || (inferredCity === 'cork' ? 'cork' : inferredCity === 'galway' ? 'galway' : 'dublin_south');
  const p1 = input.partner1GrossEur ?? (inferredCity === 'dublin' ? 72000 : 66000);
  const p2 = input.partner2GrossEur ?? (inferredCity === 'dublin' ? 44000 : 42000);
  const hrsWk = Math.max(1, input.partner2HoursPerWeek ?? 37);
  const reg = CRECHE_REGIONS[defaultRegionKey] || CRECHE_REGIONS.dublin_south;
  const feePerChild = input.monthlyCrecheFeePerChildEur ?? reg.monthlyFee;
  const fullKids = Math.max(0, Math.round(input.childrenInFullCreche ?? 1));
  const ecceKids = Math.max(0, Math.round(input.childrenInEcce ?? 1));
  const totalKids = fullKids + ecceKids;
  const workCostsMo = Math.max(0, input.monthlyCommuteAndWorkCostsEur ?? 220);
  const useNcs = input.useNcsSubsidy ?? true;

  const oneInc = calculateJointAssessmentTax(p1, 0, totalKids > 0, 2026);
  const twoInc = calculateJointAssessmentTax(p1, p2, totalKids > 0, 2026);
  const extraHouseholdNetPay = twoInc.netAnnual - oneInc.netAnnual;
  const extraTaxAndCreditLoss = Math.max(0, p2 - extraHouseholdNetPay);
  const lostHomeCarerCredit = Math.max(0, oneInc.homeCarerCreditAmount - twoInc.homeCarerCreditAmount);

  const reckonableIncome = Math.max(0, twoInc.netAnnual - Math.max(0, totalKids - 1) * 4300);
  let ncsHourlyRate = 2.14;
  if (reckonableIncome < 60000) {
    const ratio = Math.min(1, Math.max(0, (60000 - reckonableIncome) / 34000));
    ncsHourlyRate = Number((2.14 + ratio * (5.1 - 2.14)).toFixed(2));
  }

  const grossAnnualChildcare = Math.round(totalKids * feePerChild * 12);
  const ecceAnnualSaving = Math.round(ecceKids * 2450);
  const rawNcs = useNcs ? Math.round(fullKids * ncsHourlyRate * 45 * 52 + ecceKids * ncsHourlyRate * 1770) : 0;
  const ncsAnnualSubsidy = Math.min(Math.max(0, grossAnnualChildcare - ecceAnnualSaving), rawNcs);
  const netAnnualChildcare = Math.max(0, grossAnnualChildcare - ecceAnnualSaving - ncsAnnualSubsidy);
  const annualWorkCosts = Math.round(workCostsMo * 12);
  const trueAnnualSurplus = Math.round(extraHouseholdNetPay - netAnnualChildcare - annualWorkCosts);
  const trueMonthlySurplus = Math.round(trueAnnualSurplus / 12);
  const effectiveHourlyWage = Number((trueAnnualSurplus / (hrsWk * 48)).toFixed(2));
  const effectiveRetentionPct = p2 > 0 ? Number(((trueAnnualSurplus / p2) * 100).toFixed(1)) : 0;

  const ccUrls = buildDataLabUrls('childcare', 'childcare.datalab.broc.fi', inferredCity);

  const widget: DataLabWidgetPayload = {
    toolId: 'childcare',
    agent: 'clara',
    title: `Clara · Childcare & 2nd Earner Reality (${reg.label})`,
    subtitle: `Partner 1 ${fmtEur(p1)} + Partner 2 ${fmtEur(p2)} · ${totalKids} child${totalKids === 1 ? '' : 'ren'} (${useNcs ? `NCS €${ncsHourlyRate}/hr` : 'No NCS'})`,
    pillText: `€${effectiveHourlyWage.toFixed(2)}/hr True Net (${fmtEur(trueMonthlySurplus, true)}/mo)`,
    interactiveUrl: ccUrls.interactiveUrl,
    canonicalUrl: ccUrls.canonicalUrl,
    interactiveCtaLabel: 'Open Childcare Calculator ↗',
    kpis: [
      { label: 'True Monthly Gain', value: `${fmtEur(trueMonthlySurplus, true)}/mo`, sub: `${fmtEur(trueAnnualSurplus, true)}/yr after tax & creche`, tone: trueMonthlySurplus >= 0 ? 'emerald' : 'danger' },
      { label: 'True Net Hourly Wage', value: `€${effectiveHourlyWage.toFixed(2)}/hr`, sub: `${effectiveRetentionPct}% of ${fmtEur(p2)} gross kept`, tone: effectiveHourlyWage >= 12 ? 'emerald' : 'amber' },
      { label: 'NCS + ECCE Relief', value: `${fmtEur(ncsAnnualSubsidy + ecceAnnualSaving)}/yr`, sub: `Net creche: ${fmtEur(netAnnualChildcare)}/yr` },
      { label: 'Joint Tax + Credit Hit', value: `-${fmtEur(extraTaxAndCreditLoss)}/yr`, sub: lostHomeCarerCredit > 0 ? `Incl. €${lostHomeCarerCredit} Home Carer loss` : '2026 Joint Assessment' }
    ],
    bars: [
      { label: 'Joint Tax, USC, PRSI & Home Carer Loss', valueText: `-${fmtEur(extraTaxAndCreditLoss)}/yr`, pct: Math.min(100, Math.round((extraTaxAndCreditLoss / Math.max(1, p2)) * 100)), color: '#ef4444' },
      { label: 'Net Creche Fees (After NCS & ECCE)', valueText: `-${fmtEur(netAnnualChildcare)}/yr`, pct: Math.min(100, Math.round((netAnnualChildcare / Math.max(1, p2)) * 100)), color: '#f59e0b' },
      { label: 'Commute & Work Expenses', valueText: `-${fmtEur(annualWorkCosts)}/yr`, pct: Math.min(100, Math.round((annualWorkCosts / Math.max(1, p2)) * 100)), color: '#64748b' },
      { label: 'True Net Cash Kept by Household', valueText: `${fmtEur(trueAnnualSurplus, true)}/yr`, pct: Math.max(4, Math.min(100, Math.round((Math.max(0, trueAnnualSurplus) / Math.max(1, p2)) * 100))), color: '#10b981' }
    ],
    tableHeaders: ['Household Cash Flow Line', 'Annual EUR', 'Monthly EUR', 'Notes'],
    tableRows: [
      { cells: ['1-Income Household Net Pay', fmtEur(oneInc.netAnnual), `${fmtEur(oneInc.netMonthly)}/mo`, oneInc.usedHomeCarerCredit ? `Includes €${oneInc.homeCarerCreditAmount} Home Carer Credit` : 'Single earner joint band'] },
      { cells: ['2-Income Household Net Pay', fmtEur(twoInc.netAnnual), `${fmtEur(twoInc.netMonthly)}/mo`, `+${fmtEur(extraHouseholdNetPay)}/yr net pay from ${fmtEur(p2)} gross`] },
      { cells: ['Gross Creche Fees', `-${fmtEur(grossAnnualChildcare)}`, `-${fmtEur(grossAnnualChildcare / 12)}/mo`, `${totalKids} × ${fmtEur(feePerChild)}/mo (${reg.label})`] },
      { cells: ['NCS + ECCE State Subsidies', `+${fmtEur(ncsAnnualSubsidy + ecceAnnualSaving)}`, `+${fmtEur((ncsAnnualSubsidy + ecceAnnualSaving) / 12)}/mo`, `NCS €${ncsHourlyRate}/hr + ${ecceKids} ECCE place(s)`] },
      { highlight: true, cells: ['True Net Family Surplus', fmtEur(trueAnnualSurplus, true), `${fmtEur(trueMonthlySurplus, true)}/mo`, `€${effectiveHourlyWage.toFixed(2)}/hr across ${hrsWk} hrs/wk`] }
    ],
    agentTip: 'Even when short-term creche years are tight, staying in work preserves PRSI State Pension stamps, ~5% employer pension contributions, and career progression once ECCE & primary school start.',
    dataSources: ['NCS 2026 (€2.14–€5.10/hr)', 'Pobal County Creche Fees', 'Revenue 2026 Joint Assessment & €1,950 Home Carer Credit']
  };

  const md = [
    `## 1. Broc Data Lab — Childcare & 2nd Earner Reality (${reg.label})`,
    `- **Interactive Calculator**: [${ccUrls.interactiveUrl}](${ccUrls.interactiveUrl}) ([${ccUrls.canonicalUrl.replace('https://', '')}](${ccUrls.canonicalUrl}))`,
    `- **Household Setup**: Partner 1 **${fmtEur(p1)}** + Partner 2 **${fmtEur(p2)}** (${hrsWk} hrs/wk) · ${fullKids} full-time creche + ${ecceKids} ECCE preschool child(ren)`,
    `- **True Net Household Surplus**: **${fmtEur(trueMonthlySurplus, true)}/mo** (**${fmtEur(trueAnnualSurplus, true)}/yr** — retaining **${effectiveRetentionPct}%** of Partner 2’s gross salary = **€${effectiveHourlyWage.toFixed(2)}/hr** true net wage)`,
    `- **Breakdown**: Extra Net Pay **+${fmtEur(extraHouseholdNetPay)}/yr** (Tax/PRSI/USC + lost €${lostHomeCarerCredit} Home Carer Credit = -${fmtEur(extraTaxAndCreditLoss)}/yr) − Net Creche **-${fmtEur(netAnnualChildcare)}/yr** (Gross ${fmtEur(grossAnnualChildcare)} minus NCS ${fmtEur(ncsAnnualSubsidy)} @ €${ncsHourlyRate}/hr & ECCE ${fmtEur(ecceAnnualSaving)}) − Work/Commute **-${fmtEur(annualWorkCosts)}/yr**`,
    '',
    buildBrocPersonalizedBridgeMarkdown({ contextType: 'general', annualSavingsEur: 1560 }).replace(/^### /, '### 2. ')
  ].join('\n');

  return {
    city: inferredCity,
    oneIncomeTax: oneInc,
    twoIncomeTax: twoInc,
    ncsHourlyRate,
    grossAnnualChildcare,
    ncsAnnualSubsidy,
    ecceAnnualSaving,
    netAnnualChildcare,
    trueAnnualSurplus,
    trueMonthlySurplus,
    effectiveHourlyWage,
    effectiveRetentionPct,
    widget,
    markdown: md
  };
}

// ─── 6. EVERYDAY WEALTH LEAKS: BANK INERTIA TAX + COFFEE + OFFICE LUNCH ──────

export function calculateEverydayWealthLeaks(input: {
  city?: DataLabCityId;
  focus?: 'bank_inertia' | 'coffee' | 'lunch' | 'all';
  savingsBalanceEur?: number;
  horizonYears?: number;
  currentDemandAerPct?: number;
  inflationCpiPct?: number;
  grossAnnualSalaryEur?: number;
  coffeeRegion?: 'dublin_city' | 'dublin_suburbs' | 'cork' | 'galway' | 'cork_galway' | 'regional';
  coffeePriceEur?: number;
  coffeesPerDay?: number;
  coffeeDaysPerWeek?: number;
  homeBrewCostEur?: number;
  officeDaysPerWeek?: number;
  boughtLunchCostEur?: number;
  packedLunchCostEur?: number;
  packedDaysPerWeek?: number;
} = {}) {
  const city: DataLabCityId = input.city && CITY_HOUSING_CONFIG[input.city]
    ? input.city
    : input.coffeeRegion === 'cork'
      ? 'cork'
      : input.coffeeRegion === 'galway'
        ? 'galway'
        : 'dublin';
  const cityCfg = CITY_HOUSING_CONFIG[city];
  const focus = input.focus || 'all';
  const bal = Math.max(0, input.savingsBalanceEur ?? 35000);
  const years = Math.max(1, Math.min(10, Math.round(input.horizonYears ?? 5)));
  const curAer = input.currentDemandAerPct ?? 0.15;
  const cpi = (input.inflationCpiPct ?? 2.2) / 100;
  const defaultSalary = city === 'dublin' ? 52000 : cityCfg.defaultSingleSalary;
  const salary = Math.max(20000, input.grossAnnualSalaryEur ?? defaultSalary);
  const tax = calculateIrishTakeHomePay(salary, 'single', 2026);

  // A. Bank Inertia Tax (Post-33% DIRT & CPI)
  const wrappers = [
    { id: 'irish_demand', name: 'Irish Pillar Bank Demand (AIB/BOI/PTSB)', aer: curAer, dirtExempt: false, note: 'Instant access · 33% DIRT deducted at source' },
    { id: 'irish_fixed', name: 'Irish 1–2 Yr Fixed / Regular Saver', aer: 2.25, dirtExempt: false, note: 'Fixed term or monthly cap · 33% DIRT' },
    { id: 'ntma_state', name: 'NTMA State Savings (An Post — 0% DIRT)', aer: 1.92, dirtExempt: true, note: '100% DIRT-free (= 2.87% gross pre-DIRT equivalent)' },
    { id: 'eu_digital', name: 'EU High-Yield Instant (Trade Republic/Raisin/Bunq)', aer: 2.75, dirtExempt: false, note: '€100k EU DGS · Declare 33% DIRT on myAccount' },
    { id: 'mmf', name: 'Euro Money Market Fund (ECB-linked)', aer: 2.9, dirtExempt: false, note: 'Daily liquidity · Modeled post-33% tax' }
  ].map(w => {
    const grossR = w.aer / 100;
    const netR = w.dirtExempt ? grossR : grossR * 0.67;
    const grossFinal = bal * Math.pow(1 + grossR, years);
    const netFinal = bal * Math.pow(1 + netR, years);
    const netInterest = Math.round(netFinal - bal);
    const dirtPaid = w.dirtExempt ? 0 : Math.round(Math.max(0, grossFinal - netFinal));
    const realValue = Math.round(netFinal / Math.pow(1 + cpi, years));
    return { ...w, netAerPct: Number((netR * 100).toFixed(2)), finalBalance: Math.round(netFinal), netInterest, dirtPaid, realValue, gainVsDemand: 0 };
  });
  const baseFinal = wrappers[0].finalBalance;
  for (const w of wrappers) w.gainVsDemand = w.finalBalance - baseFinal;
  const inertiaTaxLost = Math.max(...wrappers.map(w => w.gainVsDemand));
  const inflationErosion = Math.round(bal - wrappers[0].realValue);

  // B. Takeaway Coffee Calculator
  const regionDefaultPrices: Record<string, number> = {
    dublin_city: 4.3,
    dublin_suburbs: 4.0,
    cork: 4.1,
    galway: 4.1,
    cork_galway: 4.1,
    regional: 3.6
  };
  const cupPrice = input.coffeePriceEur ?? (input.coffeeRegion ? regionDefaultPrices[input.coffeeRegion] : city === 'dublin' ? 4.3 : cityCfg.coffeeFlatWhite) ?? 4.3;
  const cupsPerDay = Math.max(1, input.coffeesPerDay ?? 1);
  const coffeeDays = Math.max(1, Math.min(7, input.coffeeDaysPerWeek ?? 5));
  const homeCost = input.homeBrewCostEur ?? (city === 'dublin' ? 0.6 : cityCfg.homePodCost);
  const annualCoffeeSpend = Math.round(cupPrice * cupsPerDay * coffeeDays * 48);
  const preTaxCoffeeCost = Math.round(annualCoffeeSpend / Math.max(0.45, 1 - tax.marginalTaxRate));
  const minutesWorkedPerCup = Math.round((cupPrice / Math.max(1, tax.netAnnual / 1920)) * 60);
  const annualCoffeeSaveAllHome = Math.round(Math.max(0, cupPrice - homeCost) * cupsPerDay * coffeeDays * 48);
  const compound = (yrAmt: number, r: number, n: number) => {
    let v = 0;
    for (let i = 0; i < n; i++) v = (v + yrAmt) * (1 + r);
    return Math.round(v);
  };
  const tenYearCoffee6Pct = compound(annualCoffeeSaveAllHome, 0.06, 10);
  const tenYearCoffeePensionAvc = compound(annualCoffeeSaveAllHome / (salary > 44000 ? 0.6 : 0.8), 0.06, 10);

  // C. Office Lunch Budgeter & 0–5d Packed Ladder
  const officeDays = Math.max(1, Math.min(5, input.officeDaysPerWeek ?? 4));
  const packedDays = Math.max(0, Math.min(officeDays, input.packedDaysPerWeek ?? 2));
  const boughtLunch = input.boughtLunchCostEur ?? cityCfg.boughtLunch;
  const packedLunch = input.packedLunchCostEur ?? cityCfg.packedLunch;
  const fairMin = Number(Math.min(14, Math.max(4.5, (tax.netAnnual * 0.03) / (officeDays * 46))).toFixed(2));
  const fairMax = Number(Math.min(20, Math.max(7, (tax.netAnnual * 0.05) / (officeDays * 46))).toFixed(2));
  const annualLunchAllBought = Math.round(boughtLunch * officeDays * 46);
  const preTaxLunchAllBought = Math.round(annualLunchAllBought / Math.max(0.45, 1 - tax.marginalTaxRate));
  const annualLunchSavingAtSelected = Math.round((boughtLunch - packedLunch) * packedDays * 46);
  const annualLunchSavingAllPacked = Math.round((boughtLunch - packedLunch) * officeDays * 46);

  const combinedAnnualLeak = Math.round(inertiaTaxLost / years + annualCoffeeSaveAllHome + annualLunchSavingAtSelected);

  const savUrls = buildDataLabUrls('bank-inertia', 'savings.datalab.broc.fi', city);
  const cofUrls = buildDataLabUrls('coffee', 'coffee.datalab.broc.fi', city);
  const lunUrls = buildDataLabUrls('lunch', 'lunch.datalab.broc.fi', city);
  const hubUrls = buildDataLabUrls(null, 'datalab.broc.fi', city);

  const urlMap = {
    bank_inertia: { i: savUrls.interactiveUrl, c: savUrls.canonicalUrl, label: 'Open Bank Inertia Calculator ↗' },
    coffee: { i: cofUrls.interactiveUrl, c: cofUrls.canonicalUrl, label: `Open ${cityCfg.name} Coffee Calculator ↗` },
    lunch: { i: lunUrls.interactiveUrl, c: lunUrls.canonicalUrl, label: `Open ${cityCfg.name} Lunch Budgeter ↗` },
    all: { i: hubUrls.interactiveUrl, c: hubUrls.canonicalUrl, label: `Explore Broc Data Lab (${cityCfg.name}) ↗` }
  }[focus];

  const widget: DataLabWidgetPayload = {
    toolId: focus,
    agent: focus === 'bank_inertia' ? 'clara' : 'clive',
    title:
      focus === 'bank_inertia'
        ? `Clara · Irish Bank Inertia Tax (${fmtEur(bal)} over ${years} Yrs)`
        : focus === 'coffee'
          ? `Clive · Irish Takeaway Coffee Pre-Tax Cost (€${cupPrice.toFixed(2)}/cup)`
          : focus === 'lunch'
            ? `Clive · Office Lunch Budgeter (${fmtEur(salary)} Gross)`
            : `Clara & Clive · Everyday Irish Wealth Leaks`,
    subtitle: `2026 Revenue PAYE/USC/4.2% PRSI (${(tax.marginalTaxRate * 100).toFixed(1)}% marginal) · 33% DIRT vs 0% NTMA`,
    pillText: `Unlock ~${fmtEur(combinedAnnualLeak, true)}/yr`,
    interactiveUrl: urlMap.i,
    canonicalUrl: urlMap.c,
    interactiveCtaLabel: urlMap.label,
    kpis: [
      { label: `${years}-Yr Bank Inertia Tax`, value: `-${fmtEur(inertiaTaxLost)}`, sub: `Plus -${fmtEur(inflationErosion)} CPI erosion on ${fmtEur(bal)}`, tone: 'danger' },
      { label: 'Coffee Pre-Tax Cost', value: `${fmtEur(preTaxCoffeeCost)}/yr`, sub: `${fmtEur(annualCoffeeSpend)} net · ${minutesWorkedPerCup} min worked/cup`, tone: 'amber' },
      { label: '10-Yr Coffee in AVC', value: fmtEur(tenYearCoffeePensionAvc), sub: `${fmtEur(tenYearCoffee6Pct)} in taxable 6% pot`, tone: 'emerald' },
      { label: `Lunch (${packedDays}/${officeDays}d Packed)`, value: `+${fmtEur(annualLunchSavingAtSelected)}/yr`, sub: `Fair daily range: €${fairMin}–€${fairMax}` }
    ],
    tableHeaders: focus === 'bank_inertia'
      ? ['Savings Wrapper', 'Gross AER', 'Net AER', 'DIRT Paid', `${years}-Yr Balance`, 'Gain vs Demand']
      : ['Everyday Leak / Wrapper', 'Current Cost / Rate', 'Pre-Tax / DIRT Hit', 'Annual Saving', '5–10 Yr Compound'],
    tableRows: focus === 'bank_inertia'
      ? wrappers.map(w => ({
          highlight: w.dirtExempt || w.gainVsDemand === inertiaTaxLost,
          cells: [w.name, `${w.aer.toFixed(2)}%`, `${w.netAerPct}%`, w.dirtExempt ? '€0 (DIRT-Free)' : fmtEur(w.dirtPaid), fmtEur(w.finalBalance), w.gainVsDemand === 0 ? 'Baseline' : fmtEur(w.gainVsDemand, true)]
        }))
      : [
          { highlight: true, cells: [`Bank Inertia (${fmtEur(bal)} @ ${curAer}%)`, `${wrappers[0].netAerPct}% net AER`, `-${fmtEur(inflationErosion)} CPI loss`, `+${fmtEur(inertiaTaxLost / years)}/yr`, `+${fmtEur(inertiaTaxLost)} (${years}y)`] },
          { cells: [`Takeaway Coffee (€${cupPrice.toFixed(2)} × ${coffeeDays}d/wk)`, `${fmtEur(annualCoffeeSpend)}/yr net`, `${fmtEur(preTaxCoffeeCost)}/yr pre-tax`, `+${fmtEur(annualCoffeeSaveAllHome)}/yr`, `${fmtEur(tenYearCoffeePensionAvc)} (10y AVC)`] },
          { cells: [`Office Lunch (€${boughtLunch.toFixed(2)} × ${officeDays}d/wk)`, `${fmtEur(annualLunchAllBought)}/yr net`, `${fmtEur(preTaxLunchAllBought)}/yr pre-tax`, `+${fmtEur(annualLunchSavingAtSelected)}/yr (${packedDays}d)`, `+${fmtEur(annualLunchSavingAtSelected * 5)} (5y)`] }
        ],
    agentTip: `At a ${(tax.marginalTaxRate * 100).toFixed(1)}% marginal tax rate, every €1 saved on coffee, lunch, or bank inertia equals €${(1 / Math.max(0.45, 1 - tax.marginalTaxRate)).toFixed(2)} of pre-tax salary you didn’t have to earn.`,
    dataSources: ['CBI Retail Interest Rates', 'NTMA State Savings (0% DIRT)', 'CSO CPI Ireland', 'Revenue 2026 PAYE/USC/4.2% PRSI']
  };

  const md = [
    `## 1. Broc Data Lab — Everyday Irish Wealth Leaks (${cityCfg.name}: Bank Inertia, Coffee & Office Lunch)`,
    `- **Interactive Calculators**: [Bank Inertia Tax](${savUrls.interactiveUrl}) · [Takeaway Coffee](${cofUrls.interactiveUrl}) · [Office Lunch Budgeter](${lunUrls.interactiveUrl})`,
    `- **1. Irish Bank Inertia Tax (${fmtEur(bal)} over ${years} yrs)**: Leaving ${fmtEur(bal)} in a ${curAer}% pillar-bank demand account forfeits **${fmtEur(inertiaTaxLost)}** in net post-33% DIRT interest (and loses **${fmtEur(inflationErosion)}** in real CPI purchasing power). DIRT-free NTMA State Savings (1.92% net = 2.87% gross equivalent) yields **+${fmtEur(wrappers[2].netInterest)}** with €0 DIRT.`,
    `- **2. Takeaway Coffee (€${cupPrice.toFixed(2)} × ${cupsPerDay}/day × ${coffeeDays}d/wk)**: Costs **${fmtEur(annualCoffeeSpend)}/yr** net = **${fmtEur(preTaxCoffeeCost)}/yr** in pre-tax salary (**${minutesWorkedPerCup} mins** worked per cup). Switching to home brew (€${homeCost.toFixed(2)}) saves **+${fmtEur(annualCoffeeSaveAllHome)}/yr** → **${fmtEur(tenYearCoffee6Pct)}** over 10 yrs at 6%, or **${fmtEur(tenYearCoffeePensionAvc)}** inside a tax-relieved Pension AVC.`,
    `- **3. Office Lunch Budgeter (${officeDays} office days/wk on ${fmtEur(salary)})**: Salary-calibrated fair daily range is **€${fairMin.toFixed(2)}–€${fairMax.toFixed(2)}/day**. Buying €${boughtLunch.toFixed(2)} every day burns **${fmtEur(preTaxLunchAllBought)}/yr** pre-tax (${fmtEur(annualLunchAllBought)}/yr net); packing lunch **${packedDays} days/wk** (€${packedLunch.toFixed(2)}) saves **+${fmtEur(annualLunchSavingAtSelected)}/yr** (${fmtEur(annualLunchSavingAllPacked)}/yr if packing all ${officeDays} days).`,
    '',
    buildBrocPersonalizedBridgeMarkdown({ contextType: 'price-compare', categoryLabel: 'Savings Yield & Everyday Guardrails', annualSavingsEur: combinedAnnualLeak }).replace(/^### /, '### 2. ')
  ].join('\n');

  return {
    city,
    bankInertia: { wrappers, inertiaTaxLost, inflationErosion },
    coffee: { cupPrice, annualCoffeeSpend, preTaxCoffeeCost, minutesWorkedPerCup, annualCoffeeSaveAllHome, tenYearCoffee6Pct, tenYearCoffeePensionAvc },
    lunch: { fairMin, fairMax, annualLunchAllBought, preTaxLunchAllBought, annualLunchSavingAtSelected, annualLunchSavingAllPacked },
    combinedAnnualLeak,
    widget,
    markdown: md
  };
}

