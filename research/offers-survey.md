# Household 2.0TD offers survey — batch 1 (40 retailers)

Source: each retailer's own website only, read on 2026-12-16 with an honest User-Agent, robots.txt (RFC 9309) respected, no browser, no retries after 403/429. Main data: `research/tariffs-raw.csv` (one row per tariff; columns in `research/tariffs-raw.columns.md`). Values not shown on the page are `not_published`; nothing is inferred.

## Counts (batch 1)
- Retailers: 40; tariff rows: 115; rows flagged `unusual`: 77.
- Tariff type: time_of_use 37, fixed 34, indexed 29, flat_fee 4, not_published 11.
- Retailers offering surplus compensation on their site: 23. Retailers with a virtual battery / wallet: 14.
- Power price unit as published: EUR/kW/day 58 rows, EUR/kW/year 10, EUR/kW/month 8, EUR/kW with month in the text 5, EUR/kW with no time unit 5, not_published 20.
- Taxes: both shown 42, without taxes 36, not stated 36, with taxes only 1.
- Lock-in: none stated 62 rows, not_published 50, 12 months 2.
- Retailers selling household gas on their own site: 21 (19 unknown).

## Patterns relevant to the schema
1. **Power unit varies** (day/month/year, and sometimes EUR/kW with no period). Keep the unit as published plus an explicit period field; never normalise silently.
2. **Two price sets per tariff** are common (without/with taxes, or base/discounted). A `taxes_included` enum (true/false/both/not_published) plus a note is needed.
3. **Conditional discounts** (first year, online contracting, new customers only) change the headline price. Model discounts as extras with kind/availability/cost rather than overwriting the price.
4. **Consumption-dependent prices** (e.g. different price above/below 5,000 kWh/year).
5. **Flat monthly fees / energy allowances** (personalised fee, fixed daily fee up to N kWh for EV charging).
6. **Indexed tariffs** usually publish only the formula (market price + margin, sometimes the margin value); hourly prices are not tariff data.
7. **Surplus compensation** is often a fixed EUR/kWh, sometimes indexed; caps are rarely published. Virtual batteries differ in expiry, cost and payout (bill credit vs loyalty points).
8. **Shared sites**: several census entities share one website or brand (e.g. Lucera/Molaluz/Energia Colectiva, Nexus/The Yellow Energy, Naturgy group). Rows are attributed to the entity the site names as seller; others carry a pointer note.

## Proposed schema fields / enums
- tariff_type: fixed | time_of_use | indexed | flat_fee
- energy_periods: single | P1P2P3 | hourly | custom bands
- power_price_unit + power_price_period: day | month | year | not_published
- taxes_included: true | false | both | not_published
- lock_in (duration) + lock_in_penalty
- surplus: offered, price, price_type (fixed | indexed), cap, availability
- virtual_battery: offered, name, cost, expiry, conditions, availability
- extras[]: kind (discount | service | ev | pack), availability (included | conditional | addon), cost
- pack (electricity + gas) with base tariff reference
- status: active | discontinued | unknown

## URLs that need a browser (not read)
- https://www.iberdrola.es/luz — robots.txt returned HTTP 403
- https://ganaenergia.com/tarifas-luz/tramos-horarios — HTTP 403
- https://lumisa.es/es/tarifa-fija — robots.txt returned HTTP 403
- https://www.totalenergies.es/es/hogares/tarifas-luz/trimestrales-4-estaciones — prices rendered by JavaScript
- https://www.esferaluz.es/ — content rendered by JavaScript
- https://www.corenergetico.es/ — disallowed by robots.txt (not a browser case; listed for completeness)

## Notes
- Pages fetched earlier that a stricter robots.txt reading (RFC 9309, all matching groups) disallows were discarded and not used.
- `work/prices-urls.json` (outside this PR) lists, per retailer, the household price pages read, with HTTP status, date, and whether the URL is already in the retailer file's evidence.
