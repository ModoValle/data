# Household 2.0TD offers survey — batch 1 (40 retailers)

Source: each retailer's own website only, read on 2026-12-16 with an honest User-Agent, robots.txt (RFC 9309) respected, no browser, no retries after 403/429. Main data: the tariff JSON files in `tariffs/` (`tariffs/<retailer_id>/<tariff_id>.json`, one file per tariff), which are now the source. The original CSV lives in git history at commit [d95b149](https://github.com/ModoValle/data/commit/d95b149): [research/tariffs-raw.csv](https://github.com/ModoValle/data/blob/d95b149/research/tariffs-raw.csv) (one row per tariff; columns in [research/tariffs-raw.columns.md](https://github.com/ModoValle/data/blob/d95b149/research/tariffs-raw.columns.md)). Values not shown on the page are `not_published`; nothing is inferred.

## Counts (batch 1, after review fixes)
- Retailers: 40; tariff rows: 118; rows flagged `unusual`: 26 (was 77 before the tighter definition).
- Tariff type: time_of_use 38, fixed 36, indexed 31, flat_fee 4, not_published 9.
- Retailers offering surplus compensation on their site: 24. Retailers with a virtual battery / wallet: 14.
- Power price unit as published: EUR/kW/day 62 rows, EUR/kW/year 10, EUR/kW 10 (no time unit, or month stated in the text; see power_price_period), EUR/kW/month 8, EUR/kWh/day 2 (unit printed that way on the page), not_published 26.
- Taxes: without taxes 45, both shown 44, not stated 15, tax toggle (selectable) 13, with taxes only 1.
- Lock-in: none stated 64 rows, not_published 52, 12 months 2.
- Status: active 109, unknown 6, pending 2, blocked_by_robots 1.
- Retailers selling household gas on their own site: 21 (19 unknown).
- The TotalEnergies row "Plan Trimestral 4 Estaciones" was replaced by the two tariffs named on its subpages, "4 Estaciones Luz Siempre" and "4 Estaciones Luz Programa tu Ahorro".

## Review fixes applied to batch 1
- Prices are stored without discounts; discounts are in extras. Endesa Conecta Luz 0.144433, Luz 24h Online 0.188878, Conecta Luz 3 Periodos 0.224900/0.148900/0.122900, Recarga en Casa 0.188878, Segunda Residencia 0.280000; Hanwha Sin Horas 0.162, Noche y Findes 0.244/0.168/0.138; Eléctrica de Cádiz Tranquilidad 0.1537. Factor Energía (Respira, Única) and Energy Strom show only prices "con descuentos aplicados" / "30 % de descuento incluido"; the price without discount is not published, so the price columns are not_published and the discounted figures are quoted in energy_price_notes. The second figures on the Factor page (0,3598/0,3079/0,2329 and 0,1908) are the discounted prices with taxes, not prices without discount.
- Conditional extras now carry the published condition, or conditional:not_published.
- Eni Plenitude "Segundo Hogar" is an indexed tariff: the page says "Tu energía a precio de mercado", labels energy "Según Precio de Mercado", publishes the formula "Precio Energía = [(PPC + CM) x (1+Cperd)] x 1,015 + Fee + ATRe" and a fee of 3,5 €/mes. tariff_type is indexed, the energy columns are not_published, and the displayed 0,348343/0,270843/0,240047 EUR/kWh (no reference period stated) are quoted in energy_price_notes. fixed_fee 3.5 EUR/month.
- Guissona "Variable": the page calls the figures "Precios orientativos según el precio de mercado del último mes"; moved to energy_price_notes as last-month reference values.
- Podo "Luz Mercado": per-period energy values are reference values, moved to notes; the power figures match the particular conditions after converting EUR/kW/year to EUR/kW/day.
- Visalia: the toggle is labelled "Precios con impuestos" and the footnote describes "Los precios sin impuestos", so the default figures are without taxes; taxes_included is selectable because of the toggle. Same for the retailers that share visalia.es.
- Galapago (papernest): the power columns are labelled "sin imp." and "con imp."; the values without taxes (57,305 and 54,54195 EUR/kW/year) are recorded.
- Nordy "Tarifa 3 Periodos": 0,259/0,239/0,209 EUR/kWh sin IVA as published, all above the 24h price.
- Goiener fixed tariff: P1 0,344871 EUR/kWh matches the published breakdown (free price + tolls + charges); "Válido desde: 01/10/2026".
- Octopus Intelligent Go: EV band prices 0.07 (solar hours) and 0.13 (non-solar hours) moved into the energy columns.
- Power billed at the regulated price ("según BOE", "Potencia BOE") is recorded as regulated_passthrough; text removed from fixed_fee; enum and field_evidence format fixes; checked_at added for molaluz; placeholder rows use not_published consistently.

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
- https://www.totalenergies.es/es/hogares/tarifas-luz/trimestrales-4-estaciones — overview without prices; its two subpages were read with plain HTTP.
- Retailers whose prices are rendered by JavaScript, listed per retailer in the notes of the original CSV.

## Blocked or pending (not read)
- Iberdrola (iberdrola.es) and Lumisa (lumisa.es): pending for another day. robots.txt returned HTTP 403 on 2026-12-16; no retry and no browser visit that day. URLs omitted from the original CSV.
- Corenergético (corenergetico.es): blocked by robots.txt (Disallow: / for all agents). URLs omitted.
- Esfera Luz (esferaluz.es, retailer the-yellow-energy): blocked, the connection was closed and the site never loaded; no further requests that day.
- Gana Energía (gaolania-servicios): the site returned HTTP 403 to plain HTTP; its values come from the retailer file evidence, read with a browser on 2026-12-16.

## Notes
- Pages fetched earlier that a stricter robots.txt reading (RFC 9309, all matching groups) disallows were discarded and not used.
- `work/prices-urls.json` (outside this PR) lists, per retailer, the household price pages read, with HTTP status, date, and whether the URL is already in the retailer file's evidence.

## Batch 2, partial (19 of retailers 41-80)
Collection of batch 2 stopped early so the remaining retailers can be split across parallel passes. Rows below follow the same rules as the corrected batch 1.

- Retailers with rows: 19; tariff rows: 59; rows flagged `unusual`: 11.
- Tariff type: fixed 18, time_of_use 17, indexed 16, not_published 5, flat_fee 3.
- Retailer status: active 16, blocked_by_robots 2 (Alcanzia, CHC Energía: robots.txt disallows all pages), unknown 1 (Alió Energía: connection closed when requesting robots.txt; nothing read).
- Shared sites: Doméstica Gas y Electricidad and Servigas S XXI (census sites redirect to visalia.es), MET Energía España (es.met.com, shared with MET Energía), Endesa Generación (endesa.com, shared with Endesa). Their rows repeat the tariffs of the shared site, with a note.
- Activa Comercializadora de Energía: activaenergia.es redirects to activaenergia.com; the legal notice at https://www.activaenergia.com/terminos-legales names ACTIVA COMERCIALIZADORA DE ENERGÍA SL, NIF B40620742. Its fixed tariff publishes a base energy price that excludes regulated tolls and charges, so it is flagged unusual.
- Gana Energía values in batch 1 come from the retailer file evidence, read with a browser on 2026-12-16.
- Barcelona Energia (tractament i selecció de residus): prices are rendered by JavaScript ('...'); tariff names recorded, prices not_published, needs a browser visit.
- Retailers 41-80 without rows yet, and retailers 81-139, are listed for the next passes in work/batches/plan.json (outside this PR).

## Group 3
Parallel pass over 26 retailers of the remaining list (group 3 of work/batches/plan.json, outside this PR). Same rules as the corrected batch 1, plus: status only active / discontinued / unknown (a site blocked by robots.txt is recorded as unknown, with the reason in notes).

- Retailers with rows: 26; rows: 51; rows flagged unusual: 13.
- Tariff type: indexed 21, fixed 17, not_published 9, time_of_use 4.
- Cooperativa Eléctrica de Castellar: status unknown, blocked by robots.txt (coopcastellar.com disallows all pages for automated agents other than named search engines); nothing read, URL omitted.
- Numinarion: status unknown; https://numinarion.com/ returns only the page title, the content is rendered by JavaScript. Needs a browser visit.
- Personalised tariffs without published prices recorded as rows flagged unusual: Arsus Energía "Tarifas a medida", Enersa "Tarifa Personalizada".
- Indexed tariffs whose pages show only reference averages (last month, last 6 or 12 months, or estimates) have the energy price columns as not_published and the averages quoted in energy_price_notes: Aire Limpio, Aldea, Arsus Energía, Catgas 2.0 TD, Daimuz (Eres Flexible, Eres Donde Estés), Oppidum Energía, Next Energy Plus, Quasar Energía.
- Veleta Energía: the page shows a base price 0,199469 and a final price 0,159575 with "Descuento 20 %"; the base price is stored and the discount is in extras (condition not published).
- Doubtful figures flagged unusual: Aldea "Diocesanos 2.0TD 2026" (labelled 2.0TD, six power periods), Arsus "Tarifa directa" (power figure with taxes inconsistent), Sudanell (monthly heading, pricing model not stated), Meliana (fixed 2026 prices but a discount to match monthly costs is mentioned), AS Energy (power 0,99 EUR/kW/day), Plena Energía (home page shows different DENIM prices).
- Prices depending on consumption or contracted power, flagged unusual: Movier "Tarifa Pepino" / "Tarifa Pepino Max" (annual consumption up to or above 5000 kWh), Quasar "2.0 TD Fija" (power between 4 and 6 kW, annual consumption below 5,000 kWh).
- Elected Energy: the "Más información" links of its four tariffs return HTTP 404; only the energy price is published on the tariffs page.
- Gas + electricity: Catgas shows the same electricity prices on its combo pages, so no pack row was added.

## Group 2
Parallel pass over 27 retailers of the remaining list (group 2 of work/batches/plan.json, outside this PR). Same rules as the corrected batch 1, plus: status only active / discontinued / unknown (a site blocked by robots.txt or left pending is recorded as unknown, with the reason in notes).

- Retailers with rows: 27; rows: 64; rows flagged unusual: 20.
- Tariff type: indexed 24, fixed 18, time_of_use 17, not_published 5.
- Status unknown, nothing read: Eléctrica de Guadassuar (robots.txt returned HTTP 403; pending for another day, no browser visit), Quantum Lux 6.4 (robots.txt disallows all pages for automated agents other than named search engines), La Vall Comercializadora Eléctrica (robots.txt redirects repeatedly with HTTP 302 to a login page, so it could not be read; treated as disallowed). URLs omitted for these three.
- Electracomercial Centelles: values from the copy of its tariffs page saved earlier on 2026-12-16 (12:35 CET); a later request at 15:58 CET failed because the TLS connection was closed by the server (unexpected EOF), not retried. URLs omitted until the page can be read again. Energy prices are printed with the unit "€ / kW".
- Shared site: electricadealginet.com is the census website of both Comercializadora Suministros Especiales Alginetenses, S.L and Suministros Especiales Alginetenses S.Coop V.; the same three tariffs are recorded for both.
- Needs a browser visit: CYE Energía (tariff pages Tarifa Confianza, Tarifa 2.0 TD, Tarifa 2.0 TD solar/indexed returned HTTP 202 with no content; names recorded from the home page), Energía Nufri (Universal con horarios, Universal sin horarios, Solar: detailed prices behind a "Ver precios" control), Serosense (tariff prices shown as 0 in the static HTML and loaded by JavaScript).
- Indexed tariffs whose pages show only reference averages have the energy price columns as not_published and the averages quoted in energy_price_notes: Xenera "A vaquiña contigo" and "A vaquiña contigo única" (last month, month not named), Voltiva "TARIFA DINÁMICA" and "TARIFA VALOR" (November 2026), Enérgya-VM "Fórmula Variable Cristal Luz" (Nov'26).
- Base price stored with the discount in extras: Enérgya-VM "Fórmula Fija 24h Asistencia Luz" (0,147000 base, 0,124950 with the 15% promotion).
- Prices depending on consumption, consumption profile or contracted power, flagged unusual: Axeo Calma and Ritmo (annual consumption caps), Church Energy fixed 2.0TD (up to 3,000 kWh/year), Energía Nufri "Con horarios" and "Sin horarios" (800 kWh per kW), Enérgya-VM fixed formulas (up to 5,000 kWh/year), Helia Online (below 4,000 kWh/year), Serosense "Tarifa Indexada + 10" (10-15 kW).

## Group 1
Parallel pass over 27 retailers of the remaining list (group 1 of work/batches/plan.json, outside this PR). Same rules as the corrected batch 1, plus: status only active / discontinued / unknown (a site blocked by robots.txt or left pending is recorded as unknown, with the reason in notes).

- Retailers with rows: 27; rows: 51; rows flagged unusual: 15.
- Tariff type: fixed 18, indexed 16, time_of_use 9, not_published 8.
- La Corriente Sdad Coop: status unknown; robots.txt returned HTTP 202 (challenge page) on 2026-12-16, no retry, nothing read. URLs omitted because robots.txt could not be read.
- Needs a browser visit: INER Energía, INER Energía Castilla-La Mancha and INER Euskadi (shared site inerenergia.es; the HTML returned to plain HTTP contains no tariff data), and Cebin Energy "Crypto 24h", "Tarifa Variable" and "Hogar Noche" (named on the tariffs page, prices not in the static HTML; prices not_published). Crea Energía Eco power prices are behind a "Potencia" tab that is not in the static HTML.
- FEDA (Andorra): the household tariffs page publishes regulated Andorran tariffs; no Spanish 2.0TD tariff. Status unknown, placeholder row.
- Reazziona Renovables: values from the copy of https://reazziona.es/luz/ saved earlier on 2026-12-16 (13:26 CET); a later request at 15:59 CET returned HTTP 403 and was not retried.
- Asten Energías: the price is still published, but the contracting page says "Actualmente no tenemos posibilidad de firmar nuevos contratos."
- URUS Energía: "URUS 24h" and "URUS 3P" are marked "Agotado temporalmente"; status unknown.
- Base price stored with the discount in extras: Crea Energía Eco "Tarifa clara \"en calma\"" (0,3601 base without taxes and discount; 0,2683 displayed with discount).
- Eléctrica de Callosa de Segura: monthly fixed fee differs for members (4,00 EUR) and non-members (5,00 EUR); fixed_fee not_published, both variants in extras.
- Doubtful figures flagged unusual: Mediterráneo (power figures and 1-year vs 5-year wording differ between pages), Desma (power values labelled P1 and P3), Elega (surplus up to 0,14 EUR/kWh vs 0,07 EUR/kWh), bualá market tariff (two sets of reference prices), Solabria (power unit printed EUR/kWh), URUS 24h (P2 power above P1), URUS FLEX (power-like figures under "Energía"), Vimco fixed tariffs (surplus printed "0.02 €/Wh").

## Browser visits for JavaScript-rendered pages (2026-12-16)
Browser visits on 2026-12-16 between 15:38 and 16:17 CET, used only where plain HTTP did not return the prices. No new HTTP requests were made for this update. Rows filled from these visits say "read with a browser" with the visit time, and checked_at is the visit time.

| time (CET) | URL | result |
|---|---|---|
| 15:38 | https://www.totalenergies.es/es/hogares/tarifas-luz/trimestrales-4-estaciones | loaded; overview without prices |
| 15:38 | https://www.esferaluz.es/ | blocked: connection closed (net::ERR_CONNECTION_CLOSED), page never loaded |
| 16:10 | https://inerenergia.es/luz/hogar | loaded; 3 household tariffs in the Estándar segment |
| 16:10 | https://www.cebinenergy.es/tarifas/ | loaded; tariff names only, no prices |
| 16:11 | https://cye-energia.com/tarifa-electricidad-20td/ | loaded; Modalidad fija and Modalidad indexada |
| 16:11 | https://numinarion.com/ | loaded; 5 household tariffs in the FAQ |
| 16:11 | https://www.totalenergies.es/es/hogares/tarifas-luz/trimestrales-4-estaciones-siempre | loaded; same prices as recorded |
| 16:11 | https://www.totalenergies.es/es/hogares/tarifas-luz/trimestrales-4-estaciones-programa-tu-ahorro | loaded; same prices as recorded |
| 16:13 | https://www.cebinenergy.es/tarifas/hogar/ | loaded; only Hogar 24h offered |
| 16:13 | https://www.crea-energia.com/es/tarifas-luz/fija | loaded; no prices (phone-only page) |
| 16:14 | https://www.crea-energia.com/es/tarifas-luz/en-calma | loaded; power prices read |
| 16:14 | https://www.crea-energia.com/es/tarifas-luz/variable | loaded; power prices read |
| 16:14 | https://www.energianufri.com/es/tarifas-luz | loaded; price modals read |
| 16:15 | https://serosense.cat/llar-llum-preu-fix-24-hores/ | loaded |
| 16:16 | https://serosense.cat/llar-llum-tarifa-indexada-2-0td/ | loaded; 12-month averages |
| 16:16 | https://serosense.cat/llar-llum-tarifa-indexada-10/ | loaded; 12-month averages |
| 16:16 | https://serosense.cat/hogar-pack-ahorro-catala/ | loaded; no electricity prices |
| 16:17 | https://www.barcelonaenergia.cat/es/tarifas-ciudadanas | loaded; only Tarifa Variable shown |
| 16:17 | https://www.barcelonaenergia.cat/es/tarifa-variable | loaded; only Tarifa Variable shown |

Blocked: only Esferaluz (connection closed). No bot challenges on the other visits.

Notes on the browser-read values:
- INER: the same three tariffs are recorded for the three census retailers that share inerenergia.es (INER Energía, INER Energía Castilla-La Mancha, INER Euskadi), each with its own evidence.
- Crea Energía Eco "en calma": 0,3601 EUR/kWh is the price "sin impuestos y sin descuento"; the displayed 0,2683 is 0,3601 after the 25,5% discount.
- CYE Energía: the browser opened the 2.0TD page, which shows "Modalidad fija" and "Modalidad indexada". Tarifa Confianza and Tarifa Solar 2.0 TD Residencial were not visited with the browser.
- Serosense "Llum Fix 24h": the tariff page shows 0,144757 EUR/kWh, the home page 0,119995 EUR/kWh. The label says "Preus amb impostos" but the footnote excludes electricity tax and VAT; taxes_included follows the footnote and the row is flagged unusual.
- Cebin Energy "Hogar 24h": the tax basis of the displayed figures is not stated in the browser record; taxes_included not_published.
- Barcelona Energia "Tarifa Variable": power prices recorded; the energy figures shown have no reference period and are quoted in notes.
- Not visited with the browser: CYE Tarifa Confianza and Tarifa Solar pages.
