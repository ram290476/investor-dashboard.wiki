Design for [#242](https://github.com/ram290476/investor-dashboard/issues/242). Static mockups, **EXAMPLE DATA only**: no real Tesla figures, site locations or forecasts. Design only, with no code changes or data wiring.

*Oct 18, 2026 (PT).*

The Research tab (formerly Deep dive) shipped after this design. Pattern detection on every catalog series is [PR #280](https://github.com/ram290476/investor-dashboard/pull/280). The Oct 26, 2026 weekly pattern cycle is [issue #318](https://github.com/ram290476/investor-dashboard/issues/318), shipped in [PR #319](https://github.com/ram290476/investor-dashboard/pull/319). The Nov 3 and Nov 10, 2026 cycle is [issue #331](https://github.com/ram290476/investor-dashboard/issues/331), shipped in [PR #332](https://github.com/ram290476/investor-dashboard/pull/332). The week of 8 Dec 2026 adds a config-driven margin-rate section in [issue #343](https://github.com/ram290476/investor-dashboard/issues/343), shipped in [PR #344](https://github.com/ram290476/investor-dashboard/pull/344). Repo write-up: `docs/deep-dive.md`.

Deploy [48116545963](https://github.com/ram290476/investor-dashboard/actions/runs/48116545963) (8 Dec 2026) applied `Plan: 0 to add, 23 to change, 0 to destroy` and finished `Apply complete! Resources: 0 added, 23 changed, 0 destroyed.` No resource was replaced. The live site serves `styles.css?v=edf22a0`, `app.js?v=edf22a0`, and `deep-dive.js?v=edf22a0`. The post-apply backfill returned StatusCode 200 for company-IR collect, extract, deep-dive collect, and serve. Deep-dive collect included MRVL, AAPL, and TSLA. No signed-in screenshot of the new margin-rate cards was added: `#stock/MRVL/research` stays on the Cognito sign-in wall without an invited account.

Deploy [40542395958](https://github.com/ram290476/investor-dashboard/actions/runs/40542395958) (Oct 27, 2026) applied `0 to add, 22 to change, 0 to destroy`. The live site serves `styles.css?v=94df604` and `app.js?v=94df604`, and `/deep-dive.js?v=94df604` includes the empty-panel hide and the "Pattern detection / Not a forecast" label. A signed-in screenshot of the new operating-income card is not in this wiki: `#stock/TSLA/research` stays on the Cognito sign-in wall without an invited account, so `images/issue-318-after.png` was not added.

Deploy [43370371297](https://github.com/ram290476/investor-dashboard/actions/runs/43370371297) (Nov 13, 2026) applied `Plan: 0 to add, 22 to change, 0 to destroy` and finished `Apply complete! Resources: 0 added, 22 changed, 0 destroyed.` The destroy gate passed with 0 delete/replace actions. The live site serves `styles.css?v=6e20ad7` and `app.js?v=6e20ad7`. The post-apply backfill returned StatusCode 200 for company-IR collect, extract, deep-dive collect, and serve. Deep-dive collect included GOOG and did not include EVGO, same as the Oct 24 collect list. No signed-in screenshot of the new Alphabet or EVgo cards was added, for the same sign-in reason.

## Screenshots

**Desktop 1280px, Industrial Dark (full page)**

![Full page, Industrial Dark (EXAMPLE DATA)](https://raw.githubusercontent.com/wiki/ram290476/investor-dashboard/images/issue-242/tesla-desktop-dark.png)

**Desktop 1280px, Clean Light (full page)**

![Full page, Clean Light (EXAMPLE DATA)](https://raw.githubusercontent.com/wiki/ram290476/investor-dashboard/images/issue-242/tesla-desktop-light.png)

**Phone 390px, Industrial Dark (full page)**

<img src="https://raw.githubusercontent.com/wiki/ram290476/investor-dashboard/images/issue-242/tesla-phone-dark.png" width="390" alt="Phone full page, Industrial Dark (EXAMPLE DATA)">

### Section close-ups

**Revenue & earnings forecast (in-house model, planned)**

![Revenue & earnings forecast (in-house model, planned) (EXAMPLE DATA)](https://raw.githubusercontent.com/wiki/ram290476/investor-dashboard/images/issue-242/closeup-forecast-dark.png)

**Robotaxi fleet & markets with US bubble map**

![Robotaxi fleet & markets with US bubble map (EXAMPLE DATA)](https://raw.githubusercontent.com/wiki/ram290476/investor-dashboard/images/issue-242/closeup-robotaxi-dark.png)

**Robotaxi fleet & markets, Clean Light**

![Robotaxi fleet & markets, Clean Light (EXAMPLE DATA)](https://raw.githubusercontent.com/wiki/ram290476/investor-dashboard/images/issue-242/closeup-robotaxi-light.png)

**Cybercab production vs Robotaxi fleet**

![Cybercab production vs Robotaxi fleet (EXAMPLE DATA)](https://raw.githubusercontent.com/wiki/ram290476/investor-dashboard/images/issue-242/closeup-cybercab-dark.png)

**NHTSA SGO crash reports by kind of issue**

![NHTSA SGO crash reports by kind of issue (EXAMPLE DATA)](https://raw.githubusercontent.com/wiki/ram290476/investor-dashboard/images/issue-242/closeup-nhtsa-dark.png)

**Commercial energy production by Megafactory**

![Commercial energy production by Megafactory (EXAMPLE DATA)](https://raw.githubusercontent.com/wiki/ram290476/investor-dashboard/images/issue-242/closeup-energy-prod-dark.png)

**Storage deployments with world map**

![Storage deployments with world map (EXAMPLE DATA)](https://raw.githubusercontent.com/wiki/ram290476/investor-dashboard/images/issue-242/closeup-energy-deploy-dark.png)

**Tesla Semi: contracts, orders, production + timeline**

![Tesla Semi: contracts, orders, production + timeline (EXAMPLE DATA)](https://raw.githubusercontent.com/wiki/ram290476/investor-dashboard/images/issue-242/closeup-semi-dark.png)

**Chargers: site map + growth by region**

![Chargers: site map + growth by region (EXAMPLE DATA)](https://raw.githubusercontent.com/wiki/ram290476/investor-dashboard/images/issue-242/closeup-chargers-dark.png)

**FSD adoption: regional small multiples + inset map**

![FSD adoption: regional small multiples + inset map (EXAMPLE DATA)](https://raw.githubusercontent.com/wiki/ram290476/investor-dashboard/images/issue-242/closeup-fsd-dark.png)

**New factory milestone timeline, Clean Light**

![New factory milestone timeline, Clean Light (EXAMPLE DATA)](https://raw.githubusercontent.com/wiki/ram290476/investor-dashboard/images/issue-242/closeup-factories-light.png)

**Energy news volume & sentiment trend, Clean Light**

![Energy news volume & sentiment trend, Clean Light (EXAMPLE DATA)](https://raw.githubusercontent.com/wiki/ram290476/investor-dashboard/images/issue-242/closeup-energy-news-light.png)

**Phone close-up: Robotaxi**

<img src="https://raw.githubusercontent.com/wiki/ram290476/investor-dashboard/images/issue-242/closeup-phone-robotaxi-dark.png" width="390" alt="Phone Robotaxi panel (EXAMPLE DATA)">

### Map close-ups

**US Robotaxi fleets by metro, dark**

![US Robotaxi fleets by metro, dark (EXAMPLE DATA)](https://raw.githubusercontent.com/wiki/ram290476/investor-dashboard/images/issue-242/map-us-robotaxi-dark.png)

**US Robotaxi fleets by metro, light**

![US Robotaxi fleets by metro, light (EXAMPLE DATA)](https://raw.githubusercontent.com/wiki/ram290476/investor-dashboard/images/issue-242/map-us-robotaxi-light.png)

**World energy deployments, dark**

![World energy deployments, dark (EXAMPLE DATA)](https://raw.githubusercontent.com/wiki/ram290476/investor-dashboard/images/issue-242/map-world-energy-dark.png)

**World energy deployments, light**

![World energy deployments, light (EXAMPLE DATA)](https://raw.githubusercontent.com/wiki/ram290476/investor-dashboard/images/issue-242/map-world-energy-light.png)

**FSD region inset map**

![FSD region inset map (EXAMPLE DATA)](https://raw.githubusercontent.com/wiki/ram290476/investor-dashboard/images/issue-242/map-world-fsd-regions-dark.png)

**US Superchargers + Semi Megachargers, dark**

![US Superchargers + Semi Megachargers, dark (EXAMPLE DATA)](https://raw.githubusercontent.com/wiki/ram290476/investor-dashboard/images/issue-242/map-us-chargers-dark.png)

**US Superchargers + Semi Megachargers, light**

![US Superchargers + Semi Megachargers, light (EXAMPLE DATA)](https://raw.githubusercontent.com/wiki/ram290476/investor-dashboard/images/issue-242/map-us-chargers-light.png)


> **Every number, map marker and trend in these mocks is EXAMPLE DATA.** Nothing here is a real Tesla figure, a real site location or a real forecast. Each panel carries an `EXAMPLE DATA` badge, every map has an `EXAMPLE DATA` label, and the page has a banner. Design only: no code changes, no data wiring.

Mock source: [`images/issue-242/mock/`](https://github.com/ram290476/investor-dashboard/wiki/images/issue-242/mock) (static HTML + ES modules; serve the folder together with `apps/web/styles.css` and `theme.js`). It uses the dashboard's own `apps/web/styles.css` and `apps/web/theme.js` from `origin/main` (`0a271aa`) unchanged, plus a small mock-only `tesla.css`. `applyTheme()` sets the tokens, so the same markup renders in all six themes. Rendered with headless Chrome (Playwright) at 2x: desktop 1280px in Industrial Dark and Clean Light, and phone 390px in Industrial Dark. Maps are inline SVG generated once from `us-atlas` / `world-atlas` (Natural Earth, public domain) with `d3-geo` (pre-generated into `mock/maps.js`). No map service, tiles or API key.

## 1. Page layout and section order

Order follows the primary/secondary split in #242. Desktop uses a 2-column grid (`stock-metric-grid` rhythm, 12px gaps). Wide panels span both columns. Phone is one column.

| # | Block | Panels | Width |
|---|---|---|---|
| 0 | Heading | `stock-heading` (TSLA · Tesla, Inc., price, Updated, Back to dashboard), then the tab row **Overview · KPIs · Fundamentals · Calls · Deep dive · Tesla**, then the EXAMPLE DATA banner | full |
| 1 | **Trend scoreboard** | 12 tiles: latest value, 11-quarter sparkline, QoQ/YoY direction marks | wide |
| 2 | **Revenue & earnings forecast** (in-house model, planned) | next-quarter revenue/EPS with 80% bands vs consensus, segment table, actuals vs forecast chart, prior projection vs actual | wide |
| 3 | **Robotaxi & autonomy** | Robotaxi fleet & markets (chart + **US bubble map** + market table) · Cybercab production vs fleet · Robotaxi utilization · NHTSA SGO crash reports | wide, half, half, wide |
| 4 | **Commercial energy** | Energy production (Megafactory output vs deployed) · Storage deployments (GWh/quarter + **world map**) | wide, wide |
| 5 | **Tesla Semi** | contracts, orders, production (three trend charts) + milestone timeline | wide |
| 6 | **Chargers** | **US site map** (Superchargers dots + Semi Megacharger diamonds, toggles) + sites by region + stalls/site + Megacharger count | wide |
| 7 | **FSD** | paid users (stacked by region) + take rate, regional small multiples, region inset map | wide |
| — | *Secondary* (dashed divider) | | |
| 8 | Vehicles | Production & deliveries · Inventory & days of supply | half, half |
| 9 | Optimus | units built / in use / tasks + milestone timeline | wide |
| 10 | Manufacturing footprint | new-factory milestone timeline + installed capacity table | wide |
| 11 | Energy projects & news | Projects pipeline · Energy news trend | half, half |

**Phone (390px).** The company-page tabs stay at the top. Below them is a row of jump chips (Forecast, Robotaxi, Energy, Semi, Chargers, FSD, Secondary). KPI tiles go 2-up. Splits stack as chart, then map, then table. The market table drops the "Since" column and shows the top 6 markets plus "+6 more". Map labels drop markets under 100 vehicles. Chart widths are re-laid-out for 360px so the axis text doesn't shrink. Suggestion: start the Secondary block collapsed on phone.

**Shared panel anatomy** (one pattern everywhere):
- `panel` chrome, with `panel-header` h2 + `panel-subtitle`, the EXAMPLE DATA badge, and Quarterly/3Y chips on the right.
- A KPI row (`stock-metric`-style raised tiles: value in IBM Plex Mono, then the company page's `direction-mark` QoQ/YoY with ▲/▼ and the colored word).
- The chart, then a legend, then an optional dense table.
- A footer naming the planned source.

Inverse metrics (SGO reports, days of supply, wait time) color a decline green. Colors come only from tokens: `--series-1..6`, `--green/--red/--amber/--blue`, `--muted`, `--line`, `--grid`, and `--surface/--surface-raised`. Land on the maps is `color-mix(--muted 16%, --surface)`. That's why both themes, and the up/down palette preference, work without per-theme code.

## 2. Per section: chart type, why, data source, cadence, feasibility

Feasibility key: **High** = an official structured or regular disclosure we can parse. **Med** = a regular disclosure in prose/PDF that needs extraction plus Ram's approval. **Low** = rare or no disclosure, so a manual or third-party estimate.

| Section | Chart type and why | Likely real source | Cadence | Feasibility |
|---|---|---|---|---|
| Trend scoreboard | Sparkline tiles + QoQ/YoY. One glance across every section; same `direction-mark` as the company page | Derived from the series below | per source | High (derived) |
| Forecast (model) | Actual bars + hatched forecast bars + 80% band; dotted line = the projection made one quarter earlier (projection vs actual). Segment table with band and vs consensus. Bands keep the forecast honest | Our model over this page's series; actuals from SEC XBRL (already collected by `company_ir`); consensus needs a **licensed estimates feed** | quarterly, re-run when inputs change | Med (model to build); consensus Low without a license |
| Robotaxi fleet & markets | Stacked quarterly bars (driverless vs with monitor) + step line for active metros. **US bubble map** (area = fleet; color = supervision status; dashed = validation/planned; label = fleet + QoQ delta). Market table with a 6-quarter sparkline per market. Shows both growth and *quality* of growth (driverless share) | Quarterly deck + earnings call (fleet, metros, paid miles); Robotaxi app service-area announcements; CPUC/CA DMV permits; Tesla/X posts | quarterly (deck), ad hoc (launches) | **Low–Med**: fleet counts are sporadic and per-metro counts mostly aren't disclosed. Metro *status* and launch dates are feasible; per-metro fleet size likely estimated |
| Cybercab vs fleet | Bars (built/quarter) + lines (Cybercabs in fleet, total fleet), with an SOP marker. The gap between them shows built-but-not-deployed | Deck production/status table, call commentary | quarterly | Low–Med (units may only be given qualitatively) |
| Robotaxi utilization | Paid-miles bars + miles/vehicle/day line; wait time and rides as tiles | Deck/call (cumulative paid miles, rides); optional third-party ride sampling | quarterly | Low; tiles show "not reported" when missing |
| NHTSA SGO reports | Monthly **stacked bars by kind of issue** + dashed rate line (reports per M driverless miles). **Small multiples** per kind (count, last 3 months vs prior 3, share). ADS/L2 toggle; Count / Per M miles / Severity toggle. Trend and mix, not a list of crashes | **NHTSA Standing General Order 2021-01** incident report CSVs (ADS and Level 2 files), filtered to Reporting Entity = Tesla | monthly releases, ~1–2 month lag | **High** for counts. Caveats: (1) Tesla **redacts the narrative** as confidential business information, so "kind of issue" must come from structured fields (crash partner, pre-crash movement, contact area, roadway, severity, airbag). (2) Reports are not fault determinations. (3) One crash can have several report versions, so dedupe on Report ID and keep the latest version. (4) The SGO amendments (including 2025) changed reporting thresholds, so mark a series break. (5) The miles denominator depends on Tesla's own mileage disclosures (Low) |
| Energy production | Stacked bars by Megafactory (GWh produced/quarter) + deployed line. The produced − deployed gap = inventory build | Deck capacity table and call commentary; deployed GWh from the IR release | quarterly | Low per site (not disclosed); total output Low–Med |
| Storage deployments | Stacked quarterly bars (Megapack/Powerwall) + trailing-4Q line (right axis). **World bubble map** (area = trailing-4Q GWh, label = GWh + YoY) | **Tesla IR quarterly production & deliveries release** (total storage GWh deployed). The Megapack/Powerwall split and country split are **not disclosed**; the map comes from a curated project list (announcements, utility/PUC filings) | quarterly (~2nd day after quarter end) | Total: **High**. Product split: Low. Country map: **Low** (estimate, label as such) |
| Tesla Semi | Three side-by-side trend charts: **contracts** (cumulative fleet customers, step + hatched adds), **orders** (cumulative units, area + hatched adds), **production** (bars per quarter + cumulative line, SOP marker, backlog tile). Then a milestone timeline (pilot fleet, Nevada factory, ramp, Megacharger network) | Deck "Semi" status line; customer/fleet press releases; 8-Ks if material; Megacharger announcements | ad hoc / quarterly | **Low**: Tesla rarely gives orders or contracts. Manual, approval-gated entries with a source URL each; production may only be "pilot" or "ramping" text |
| Chargers | **US site map**: one dot per Supercharger site, amber diamonds for Semi Megachargers. Toggles: marker type, under construction, region (US/Europe/China/World). Stacked bars of sites by region + Megacharger line. Per-region small multiples (sites, stalls sparkline, YoY). KPIs: connectors, stalls/site, non-Tesla share | Global stations and connectors: **quarterly deck (High)**. Locations and regional split: **NREL AFDC** station API (US/Canada, network = Tesla, needs a free API key, under the existing keys policy), **supercharge.info** (community, worldwide incl. construction status; check terms/licence), **OpenChargeMap** (CC BY-SA). Megacharger sites: AFDC if listed, otherwise manual | deck quarterly; location feeds daily/weekly | Totals High; map Med (licence + key); regional split Med; non-Tesla share Low (only when Tesla states it) |
| FSD | Stacked quarterly bars by region + take-rate line. **Regional small multiples** (value, sparkline, QoQ/YoY, launch date) as the primary view, with a **small inset choropleth** for region membership shaded by share. **Choice:** small multiples win because (a) only ~4 regions would ever be reported, (b) a choropleth's area bias makes North America and Australia look dominant and makes Europe and China hard to compare, (c) the question is the trend per region, which a map can't show. The inset keeps the "map" ask as orientation only | Quarterly deck (active FSD subscriptions/users; already a "Reviewed manual" metric `fsd_subscribers` in `stock-page.js`). Regional launches from release notes and press | quarterly | Total: Med–High. **Regional split: Low** (not disclosed; launch dates feasible) |
| Production & deliveries | Stacked bars by model + deliveries line; 5-quarter QoQ/YoY table | **Tesla IR production & deliveries release** (Model 3/Y vs Other models); `deliveries` is already a reviewed-manual metric | quarterly | **High** |
| Inventory | Diverging bars (build vs draw = production − deliveries) + days-of-supply line | Deck "global vehicle inventory (days of supply)"; build derived from the IR release; optional licensed US listings feed for weekly/regional | quarterly (weekly with a feed) | High (derived) / Med (DOS from deck) |
| Optimus | Cumulative built bars + in-use line + tasks step. Milestone timeline (Gen 2/3, pilot line, volume line, external sales) with slip colouring | Earnings call/deck commentary, shareholder meeting | quarterly, ad hoc | **Low** for counts (mostly qualitative). Milestone status is the reliable signal |
| New factories | Gantt-style milestone timeline per site (◆ done, ○ planned, amber = slipped vs first guidance, today line) + installed capacity table with utilization proxy | Deck "vehicle capacity" and "core technology" tables (EX-99.1); permits and local filings for construction milestones | quarterly | Capacity: Med–High (structured table in deck). Milestones: Med (manual) |
| Energy projects pipeline | Stacked bars by stage (commissioning / under construction / announced hatched) + Megafactory capacity/utilization table | Tesla doesn't report projects. Curate from developer and utility press releases, interconnection queues (ERCOT, CAISO), state PUC filings. EIA-860M lists battery plants but not the vendor, so it can't attribute to Tesla on its own | monthly curation | **Low** (manual, judgement calls) |
| Energy news | Weekly volume bars + net sentiment line (−1…+1). Topic table: 26-week volume sparkline, 4-week change, net sentiment, mix bar. No article list | Existing dashboard news collector + sentiment scoring, tagged to energy topics (keywords/classifier) | daily collect, weekly aggregate | **High** (reuses existing pipeline; needs topic tagging) |

**Map data specifics.** The outlines are static Natural Earth geometry, about 300 KB of generated SVG paths. In production, ship TopoJSON (about 100 KB) and project in the browser, or pre-render paths at build time. Markers are plain `<circle>`/`<path>` elements so they theme and print. Projection: Albers USA for the US (Alaska/Hawaii insets) and Natural Earth for the world. Each map needs a keyboard/screen-reader fallback: the adjacent table (markets, countries, regions) is the accessible equivalent.
- **Robotaxi map:** needs per-metro fleet counts. Usually only metro status is known, so default bubble size to "not reported" (hollow) when a count isn't disclosed.
- **Energy map:** country GWh is estimated from projects. The map should show a confidence state (e.g. a dashed outline for estimates) and should never sum to more than the reported total.
- **Charger map:** about 3.9K US sites and about 8–9K worldwide are fine as SVG dots at this size. World view: use per-region clustering, or canvas if the dot count goes past about 10K.

## 3. How this fits the existing company page (and the no-hard-coded-tickers rule)

Today `/#stock/<T>` renders generic sections (Operating KPIs, Fundamentals/IR, Quarterly call notes) from `serving/stock/<T>.json` and the per-ticker **metric catalog** (`catalog/TSLA.json`, 47 metrics, approval-gated). The planned PR #143 work already adds chart/KPI/table/text panel kinds from the catalog.

**Proposal: a data-driven "Deep dive" tab.**
- Add a fifth tab, **Deep dive**, to `STOCK_TABS`. It appears only when the ticker's catalog has a `deep_dive` block, so no `if (ticker === "TSLA")` anywhere in the code.
- The catalog declares sections and panels by **generic kind**: `trend-bars` (stacked/grouped + line overlay), `scoreboard`, `small-multiples`, `milestone-timeline`, `diverging-bars`, `map-us-bubbles`, `map-world-bubbles`, `map-sites`, `forecast-band`, plus the metric IDs and primary/secondary placement. The renderers in `apps/web` are ticker-agnostic, and the TSLA tab title comes from the company name.
- Source collectors are keyed by **source**, not ticker. Examples:
  - The NHTSA SGO collector filters by reporting entity, so the same collector serves GOOG (Waymo).
  - The AFDC/charger-site collector filters by network, so it serves **EVGO** on the watchlist.
  - Milestone timelines and small multiples are reused by **SPCX (#243)** (launch cadence, Starship milestones) and NVDA.
- Every value stays approval-gated with source URL, hash and confidence, the same as company metrics. Missing quarters show "not reported", never zero.

**Tension to flag.**
- Several panels are inherently company-specific in content: Robotaxi metros, Semi, Optimus, Megafactories. Some sources only exist for Tesla.
- The catalog approach keeps the *code* ticker-agnostic, but the *catalog content and some collectors* are Tesla-only, and the dense layout is designed around Tesla's story. That's a soft hard-code in configuration rather than code.
- Ram should decide whether that's acceptable: a per-ticker deep dive is opt-in config. Or should every deep-dive kind be proven on at least two tickers before it ships?
- Second tension: the forecast model is per company by nature (segment mix), even if the framework is shared.
- Alternative if the rule is strict: no Deep dive tab, just enrich the generic KPIs tab with the new panel kinds. The trade-off is losing the curated section order and density.

## 4. Open questions

1. Deep dive as a tab on `/#stock/TSLA` (proposed), a separate route (`/#stock/TSLA/deep-dive`), or a merged KPIs tab? Is a config-only Tesla catalog OK under the no-hard-coded-tickers rule?
2. Low-confidence sources (per-metro fleet, Semi orders, country energy split, project pipeline): show them with a confidence marker, or keep them off the page until disclosed? Who curates the manual entries, and how often?
3. NHTSA: does "kind of issue" from structured fields (narratives are redacted) satisfy the need? Show ADS only, or ADS and L2 (FSD Supervised) by default? Use a per-mile rate, given that the denominator is Tesla-reported?
4. Charger and site data: OK to add an NREL AFDC API key and to use supercharge.info / OpenChargeMap data (licence/attribution)? US-only map first, or world from day one?
5. FSD by region: confirm small multiples + inset over a full choropleth.
6. Forecast model: confirm segments, band width (80%?), a consensus source (licensed feed?), and where the method and backtest live (wiki page?).
7. Time window default: 3Y quarterly (as mocked) or 5Y? Should NHTSA stay monthly while everything else is quarterly?
8. Phone: collapse the Secondary block by default? Keep the full-width maps or replace them with the tables on phone?
9. Does the news collector already tag energy topics, or does that need a classifier step?
10. Scoreboard: are the 12 tiles the right set, and should tiles link-scroll to their panel?

