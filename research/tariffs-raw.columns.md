# research/tariffs-raw.csv columns

One row per household 2.0TD tariff (and one extra row per bundle variant whose electricity prices change, e.g. electricity + gas).
CSV: UTF-8, comma-separated, RFC 4180 quoting. Header is the first line. Column set is stable; any change is logged at the end of this file.

General encoding rules:
- `not_published`: the value was looked for on the retailer's own pages and is not published there. Never inferred.
- empty: not applicable (e.g. `margin` for a fixed tariff, P2/P3 for a single-price tariff).
- Numbers use a dot as decimal separator, copied as published (no rounding, no unit conversion). The unit is in its own column.
- Periods: `energy_periods` says how energy is split. P1/P2/P3 are the regulated 2.0TD periods (P1 punta, P2 llano, P3 valle). Power has two periods (P1 punta, P2 valle). Retailer-defined hours use `own_bands` with the hours in `energy_price_notes`.
- Power price unit is kept as published (`EUR/kW/day` or `EUR/kW/year`, sometimes `EUR/kW/month`) in `power_price_unit`.
- `taxes_included` refers to the numbers in the row.

| column | meaning | allowed values | unit |
|---|---|---|---|
| retailer_id | Retailer slug, same as retailers/<id>.json. | slug |  |
| retailer_name | Legal name from the census file. | text |  |
| sells_gas | Whether the retailer's own site offers household gas supply (retailer-level; repeated on each row). | true / false / unknown |  |
| sells_gas_evidence_url | Page of the retailer's own site that shows it (or the page checked when false/unknown). | URL |  |
| tariff_name | Household 2.0TD tariff name exactly as published (Spanish/Catalan/etc. as written). | text |  |
| tariff_url | Page where the tariff is published. | URL |  |
| status | Whether the tariff is offered today, based only on the pages read. When the site was not read or there is doubt, the status is unknown and the reason goes in notes. | active (appears on the retailer's site today) / discontinued (site says it is no longer sold) / unknown (doubt, the page does not show the tariff is current, new contracts not accepted, or site not read: robots.txt disallows it, robots.txt could not be read, robots.txt returned HTTP 403, or the connection failed) | |
| tariff_type | Price model of the energy term. | fixed (one price all hours) / time_of_use (different price by period or own bands) / indexed (formula over a market price) / flat_fee (fixed monthly amount for an energy allowance) / not_published |  |
| pack | Whether this row is a bundle variant of a tariff. | none / electricity_gas / electricity_service / electricity_ev / other |  |
| pack_base_tariff | For pack rows: tariff_name of the standalone tariff this bundle modifies; empty otherwise. | text |  |
| energy_periods | How energy prices are split. single = one price; P1P2P3 = 2.0TD regulated periods punta/llano/valle; own_bands = retailer-defined hours (described in energy_price_notes); hourly = changes each hour. | single / P1P2P3 / own_bands / hourly / not_published |  |
| energy_price_single | Energy price when energy_periods=single. | number / not_published / empty | see energy_price_unit |
| energy_price_p1 | Energy price P1 (punta) or first own band. | number / not_published / empty | see energy_price_unit |
| energy_price_p2 | Energy price P2 (llano) or second own band. | number / not_published / empty | see energy_price_unit |
| energy_price_p3 | Energy price P3 (valle) or third own band. | number / not_published / empty | see energy_price_unit |
| energy_price_unit | Unit of the energy prices as published. | EUR/kWh (default) / EUR/MWh / other text |  |
| energy_price_notes | Indexed formula, own band hours, consumption-dependent prices, ranges. Verbatim fragments in quotes. | text |  |
| power_price_p1 | Power term P1 (punta) as published. | number / regulated_passthrough (power billed at the regulated price, e.g. 'según BOE', 'Potencia BOE') / not_published | see power_price_unit |
| power_price_p2 | Power term P2 (valle) as published. | number / regulated_passthrough / not_published | see power_price_unit |
| power_price_unit | Unit of the power term exactly as published; no conversion. | exactly as published: EUR/kW/day / EUR/kW/year / EUR/kW/month / EUR/kW (no period shown) / not_published. A power figure published in EUR/kW with no time unit, recorded in notes, is marked eur_kw_no_period |  |
| power_price_period | Time period of the power price as published. Never assumed: when the site shows only EUR/kW, this is not_published. | day / month / year / not_published / empty (no power price) | |
| taxes_included | Whether the published prices include taxes (IVA and/or electricity tax). | true / false / both (both shown; the numbers in this row are without taxes) / selectable (the page has a tax toggle, e.g. 'Con impuestos' / 'Sin impuestos'; the numbers in this row are the ones shown by default) / not_published |  |
| fixed_fee | Any fixed fee, monthly quota or management fee on top of energy and power (or the flat_fee amount). Never empty: use not_published when no fee is published, or none when the page says there is no fee. Numeric only: when the fee depends on consumption or is personalised, the value is not_published and the published wording goes in notes. | number / none / not_published | see fixed_fee_unit |
| fixed_fee_unit | Unit of fixed_fee. | EUR/month / EUR/day / EUR/year / not_published (a fee is published but its period is not stated) / empty |  |
| margin | Retailer margin or fee for indexed tariffs as published. | text with unit (e.g. '0.012 EUR/kWh') / not_published / empty (not indexed) |  |
| lock_in | Permanence. | none (page says no permanence) / '<N> months' / not_published |  |
| lock_in_penalty | Early termination penalty as published. | text / not_published / empty |  |
| surplus_offered | Surplus compensation (compensación de excedentes) for self-consumers on this tariff. | yes / no (page says no) / not_published |  |
| surplus_price | Price paid per kWh of surplus. | number in EUR/kWh / 'indexed: <text>' / not_published / empty |  |
| surplus_price_type | Type of surplus price. | fixed / indexed / not_published / empty |  |
| surplus_cap | Limit of the compensation. | energy_term (up to the energy cost of the period; regulated simplified compensation) / bill (whole bill) / other:<text> / not_published / empty |  |
| surplus_availability | How surplus compensation comes with this tariff. | included / addon:<cost> / only_certain_tariffs:<names> / not_published / empty |  |
| virtual_battery | Virtual battery or wallet (batería virtual, monedero, hucha) that stores value above the cap. | yes / no / not_published |  |
| virtual_battery_name | Name as published. | text |  |
| virtual_battery_cost | Cost (monthly fee, signup). | text with unit / free / not_published / empty |  |
| virtual_battery_expiry | Expiry of the stored balance. | text / not_published / empty |  |
| virtual_battery_conditions | Other conditions (what it offsets, other supply points, on switching away, requirements). | text / not_published / empty |  |
| virtual_battery_availability | How it comes. | included / addon:<cost> / only_certain_tariffs:<names> / not_published / empty |  |
| extras | Discounts, services, EV offers and other add-ons. Semicolon-separated items, each 'kind:name\|availability\|cost'. kind = discount / service / ev / bundle / other. availability = included / addon / only_certain_tariffs:<names> / conditional:<condition>. The condition is the published wording, verbatim; when the page shows a discount but publishes no condition, write conditional:not_published. Never leave the condition empty (bare 'conditional' is not allowed). cost = number with unit, free, or not_published. | encoded list / none / not_published |  |
| valid_from | Start of price validity as published. | YYYY-MM-DD / not_published |  |
| valid_until | End of price validity as published. | YYYY-MM-DD / not_published |  |
| validity_text | Validity wording as published (short quote). | text |  |
| evidence_url | Main evidence URL (the page with the prices). | URL |  |
| field_evidence | Evidence URLs for values not on evidence_url: 'field=URL' pairs separated by semicolons. Each field is exactly one column name; no commas, no trailing notes in parentheses (put those in notes). | text |  |
| checked_at | When the evidence page was read. | ISO 8601 datetime with offset |  |
| tls_note | Set only when a page was read deliberately without TLS verification after a certificate error. | text / empty |  |
| unusual | Flag for manual review. true only when at least one of these holds: (1) the price structure is not a plain EUR/kWh tariff (flat or personalised monthly fee, energy allowance or bundle, free days or free hours); (2) the energy price depends on something other than time (annual consumption, contracted power, a consumption cap, household size); (3) the time bands are not the regulated 2.0TD periods (own bands, two periods); (4) it is not a standalone tariff (add-on that needs a base tariff, or a price personalised after a study); (5) surplus or virtual battery terms are not standard (e.g. paid in points, price depends on buying the installation, kWh-for-kWh compensation with a fee); (6) the data itself looks doubtful (value out of range, conflicting figures, power in EUR/kW with no period, base price excluding regulated tolls). Not unusual merely because the tariff is indexed or hourly, has a management fee or margin, has a conditional discount, bonus or referral reward, has lock-in, is a pack, charges adjustment services on top, requires cooperative membership, revises prices quarterly, or is sold as a second-home or EV tariff. | true / false |  |
| unusual_reason | Short reason in English when unusual=true. | text / empty |  |
| notes | Neutral notes (scope, what was not visible). | text |  |

## Changes
- 2026-12-16: initial column set.
- 2026-12-16: power_price_unit also allows 'EUR/kW (no time unit published)' when a site shows €/kW without day/month/year. No columns added or removed.
- 2026-12-16 15:15 CET: added 'status' (after tariff_url) and 'power_price_period' (after power_price_unit). Earlier rows backfilled from pages already fetched (no new requests). The unit value 'EUR/kW (no time unit published)' was replaced by unit 'EUR/kW' plus power_price_period=not_published.
- 2026-12-16 16:00 CET: review fixes for block 1. No columns added or removed.
  - Price rule: the price columns always hold the price WITHOUT discounts; any discount is recorded in extras. When the page only shows a discounted price and does not publish the price without the discount, the price is not_published and the discounted figure is quoted in energy_price_notes.
  - Indexed tariffs: indicative prices or averages for a reference period are not contracted prices; they go in energy_price_notes with the period, and the energy price columns are not_published. The published formula goes in energy_price_notes.
  - unusual: definition tightened (see the unusual row).
  - power_price_p1/p2 accept regulated_passthrough when power is billed at the regulated price.
  - taxes_included accepts selectable when the page has a tax toggle.
  - status accepts blocked_by_robots and pending. Retailers whose site was not read carry not_published in the tariff columns, and no URL pointing to a host whose robots.txt disallows it or could not be read.
  - extras: conditional always carries a condition, or conditional:not_published.
  - field_evidence: only 'column=URL' pairs.
  - fixed_fee and surplus_price: numeric only (surplus_price may also be 'indexed: <text>').
- 2026-12-16 16:20 CET: review fixes after the three parallel groups. No columns added or removed.
  - status: only active / discontinued / unknown. blocked_by_robots and pending are no longer used; a site blocked by robots.txt, whose robots.txt could not be read or returned HTTP 403, or whose connection failed, is status unknown with the reason in notes.
  - robots.txt: a redirect chain of robots.txt that ends at a login page, or that takes more than 5 hops, means the site is disallowed.
  - eur_kw_no_period: marker, in notes, for a power figure published in EUR/kW with no time unit (no period inferred).
  - fixed_fee: never empty (not_published, or none when the page says there is no fee). A fee published without its billing period is not stored as a number: fixed_fee not_published, fixed_fee_unit not_published, and the literal figure in notes.
  - Conditional variants of a numeric value (for example a margin that depends on membership or contracted power): the numeric column holds the base value, the one without the condition, or not_published if no base value is published; each variant goes in extras as a conditional item with its condition verbatim.
