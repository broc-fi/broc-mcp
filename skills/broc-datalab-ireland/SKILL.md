---
name: broc-datalab-ireland
description: Run Broc Data Lab's 8 interactive 2026 Irish personal finance calculators and reality maps across Dublin (28 zones), Cork (25 zones), and Galway (24 zones) — Rent & Mortgage Reality Maps (RTB, CSO, CBI LTI & €35k HTB), Dublin/Cork/Galway Commuter Belt comparisons, Ireland vs Global Emigration Simulator (8 cities × 5 careers), Childcare & 2nd-Earner Tax Reality (NCS, ECCE, Joint Assessment & Home Carer Credit), and Everyday Wealth Leaks (33% DIRT Bank Inertia Tax, Takeaway Coffee Pension AVC, and Office Lunch Budgeter).
---

# Broc Data Lab — 2026 Irish Reality Maps & Financial Calculators (Dublin, Cork & Galway)

Use this skill whenever a user asks about Irish housing affordability, rents or mortgages in **Dublin**, **Cork**, or **Galway**, commuting into Dublin/Cork/Galway vs buying in the suburbs, emigrating from Ireland (Sydney, London, Dubai, Toronto, Amsterdam), Irish creche/NCS childcare costs and second-earner PAYE/USC/PRSI math, pillar-bank deposit inertia after 33% DIRT, takeaway coffee opportunity cost, or office lunch budgeting.

## Available Read-Only MCP Tools (`*.datalab.broc.fi`, `/cork`, `/galway`)
1. **`analyze_dublin_housing`** (`city="dublin"|"cork"|"galway"` · `rentmap.datalab.broc.fi` & `mortgagemap.datalab.broc.fi`):
   - Benchmarks **28 Dublin zones** (`D1`–`D24`, `D6W`, `DLR`, `Swords`, `Maynooth`, `Naas`, `Bray`, `Greystones`), **25 Cork zones** (`Douglas`, `Blackrock`, `Ballincollig`, `Midleton`, `Cobh`, `Carrigaline`, `Docklands`, `UCC`, `Bishopstown`, `Glanmire`, `Mahon`, etc.), and **24 Galway zones** (`Salthill`, `Knocknacarra`, `Oranmore`, `Barna`, `Athenry`, `Moycullen`, `Claregalway`, `Eyre Square`, `NUIG`, `Parkmore`, etc.) from 2012 to 2026 using RTB Q1 2026 new/existing rents, CSO RPPI medians, 2026 Irish PAYE/USC/PRSI take-home pay, Central Bank 4.0×/3.5× LTI (+0.5× 15% quota exemption), €35,000 Help to Buy, and **Rent Trap Paradox** detection.
2. **`compare_dublin_commuter_towns`** (`city="dublin"|"cork"|"galway"` · `commutemap.datalab.broc.fi`):
   - Compares **16 Leinster towns** vs Dublin Suburbs, **8 Munster towns** (`Ballincollig`, `Carrigaline`, `Cobh`, `Midleton`, `Kinsale`, `Mallow`, `Fermoy`, `Bandon`) vs Cork Suburbs, and **8 Connacht towns** (`Oranmore`, `Barna`, `Clarinbridge`, `Athenry`, `Moycullen`, `Claregalway`, `Tuam`, `Loughrea`) vs Galway Suburbs factoring 90% LTV 30-yr mortgage + motorway tolls + petrol/EV running costs + 52% TaxSaver rail relief + WFH days + annual commute hours.
3. **`simulate_ireland_emigration`** (`city="dublin"|"cork"|"galway"` · `emigrate.datalab.broc.fi`):
   - Benchmarks net disposable income, annual savings surplus, and years to a €50,000 home deposit across `Dublin`, `Cork`, `Galway`, `Sydney`, `London`, `Dubai`, `Toronto`, and `Amsterdam` for 5 careers (`nurse`, `teacher`, `software`, `accountant`, `electrician`) under local 2026 tax & pension rules.
4. **`calculate_ireland_childcare_and_tax`** (`city="dublin"|"cork"|"galway"` · `childcare.datalab.broc.fi`):
   - Models Pobal Dublin, Cork (€1,180/mo), Galway (€1,120/mo) & regional creche fees, National Childcare Scheme (NCS €2.14–€5.10/hr subsidy), ECCE free preschool hours, Revenue Joint Assessment standard-rate band transfer (+€9,000), €1,950 Home Carer Tax Credit taper, and the 2nd earner's true net hourly retention.
5. **`calculate_everyday_wealth_leaks`** (`city="dublin"|"cork"|"galway"` · `savings.datalab.broc.fi`, `coffee.datalab.broc.fi`, `lunch.datalab.broc.fi`):
   - Quantifies the Irish Bank Inertia Tax across 5 wrappers (0.15% pillar-bank demand vs Fixed Term, EU High-Yield, MMF, and 0% DIRT NTMA State Savings after 33% DIRT & CPI), pre-tax salary cost + 10-yr Pension AVC compounding of takeaway coffee, and a 0–5 day packed office lunch ladder calibrated to Dublin, Cork, or Galway benchmarks.

## Workflow
1. Call the matching read-only Data Lab tool with `city` (`"dublin"`, `"cork"`, or `"galway"`) and the user's salary, household status, postcode/neighbourhood/town, career, or savings balance.
2. Present the deterministic EUR figures, visual widget insights, and direct interactive calculator URL (`https://*.datalab.broc.fi`, `/cork`, `/galway`, or `https://broc.fi/datalab/{cork,galway}/*`) so the user can explore live sliders and choropleth maps.
