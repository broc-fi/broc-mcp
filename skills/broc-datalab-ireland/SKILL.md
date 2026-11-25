---
name: broc-datalab-ireland
description: Run Broc Data Lab's 8 interactive 2026 Irish personal finance calculators and reality maps — Dublin Rent & Mortgage Reality Maps (28 postcodes, RTB, CSO, CBI LTI & €35k HTB), Leinster Commuter Belt total-cost comparison (16 towns), Ireland vs Global Emigration Simulator (7 cities × 5 careers), Childcare & 2nd-Earner Tax Reality (NCS, ECCE, Joint Assessment & Home Carer Credit), and Everyday Wealth Leaks (33% DIRT Bank Inertia Tax, Takeaway Coffee Pension AVC, and Office Lunch Budgeter).
---

# Broc Data Lab — 2026 Irish Reality Maps & Financial Calculators

Use this skill whenever a user asks about Irish housing affordability, Dublin rents or mortgages by postcode, commuting into Dublin vs buying in the suburbs, emigrating from Ireland (Sydney, London, Dubai, Toronto, Amsterdam, Cork/Galway), Irish creche/NCS childcare costs and second-earner PAYE/USC/PRSI math, pillar-bank deposit inertia after 33% DIRT, takeaway coffee opportunity cost, or office lunch budgeting.

## Available Read-Only MCP Tools (`*.datalab.broc.fi`)
1. **`analyze_dublin_housing`** (`rentmap.datalab.broc.fi` & `mortgagemap.datalab.broc.fi`):
   - Benchmarks all 28 Dublin & commuter postcodes (`D1`–`D24`, `D6W`, `DLR`, `Swords`, `Maynooth`, `Naas`, `Bray`, `Greystones`) from 2012 to 2026 using RTB Q1 2026 new/existing tenancy rents, CSO RPPI house/apartment medians, 2026 Irish PAYE/USC/PRSI take-home pay, Central Bank 4.0×/3.5× LTI (+0.5× 15% quota exemption), €35,000 Help to Buy, and Stamp Duty. Highlights the **Rent Trap Paradox** where monthly mortgage repayments are cheaper than rent despite failing the LTI cap.
2. **`compare_dublin_commuter_towns`** (`commutemap.datalab.broc.fi`):
   - Compares 16 Leinster commuter towns (`Drogheda`, `Dundalk`, `Navan`, `Trim`, `Maynooth`, `Celbridge`, `Naas`, `Newbridge`, `Kildare Town`, `Portlaoise`, `Bray`, `Greystones`, `Wicklow Town`, `Arklow`, `ashbourne`, `gorey`) against Dublin Suburbs (`€495k` baseline) factoring 90% LTV 30-yr mortgage + M50/M1/M3/M4 tolls + petrol/EV running costs + 52% TaxSaver rail relief + WFH days + annual commute hours.
3. **`simulate_ireland_emigration`** (`emigrate.datalab.broc.fi`):
   - Benchmarks net disposable income, annual savings surplus, and years to a €50,000 home deposit across `Dublin`, `Cork / Galway`, `Sydney`, `London`, `Dubai`, `Toronto`, and `Amsterdam` for 5 careers (`nurse`, `teacher`, `software`, `accountant`, `electrician`) under local 2026 tax & pension rules.
4. **`calculate_ireland_childcare_and_tax`** (`childcare.datalab.broc.fi`):
   - Models Pobal regional creche fees, National Childcare Scheme (NCS €2.14–€5.10/hr subsidy), ECCE free preschool hours, Revenue Joint Assessment standard-rate band transfer (+€9,000), €1,950 Home Carer Tax Credit taper, and the 2nd earner's true net hourly retention.
5. **`calculate_everyday_wealth_leaks`** (`savings.datalab.broc.fi`, `coffee.datalab.broc.fi`, `lunch.datalab.broc.fi`):
   - Quantifies the Irish Bank Inertia Tax across 5 wrappers (0.10% pillar-bank demand vs Fixed Term, EU High-Yield, MMF, and 0% DIRT NTMA State Savings after 33% DIRT & CPI), pre-tax salary cost + 10-yr Pension AVC compounding of takeaway coffee, and a 0–5 day packed office lunch ladder.

## Workflow
1. Call the matching read-only Data Lab tool with the user's salary, household status, postcode/town, career, or savings balance.
2. Present the deterministic EUR figures, visual widget insights, and direct interactive calculator URL (`https://*.datalab.broc.fi`) so the user can explore live sliders and choropleth maps.
