# Company-specific ticker page

The company page is the per-stock view of the dashboard. It lives at `/#stock/<TICKER>` (for example [investor.vellamsetti.com/#stock/TSLA](https://investor.vellamsetti.com/#stock/TSLA)). Ongoing work on it is tracked in [#137](https://github.com/ram290476/investor-dashboard/issues/137), which stays open as a living work item.

Sources: issues [#87](https://github.com/ram290476/investor-dashboard/issues/87), [#125](https://github.com/ram290476/investor-dashboard/issues/125), [#126](https://github.com/ram290476/investor-dashboard/issues/126), [#133](https://github.com/ram290476/investor-dashboard/issues/133), [#137](https://github.com/ram290476/investor-dashboard/issues/137), [#140](https://github.com/ram290476/investor-dashboard/issues/140) and [#141](https://github.com/ram290476/investor-dashboard/issues/141); PRs [#131](https://github.com/ram290476/investor-dashboard/pull/131), [#134](https://github.com/ram290476/investor-dashboard/pull/134), [#139](https://github.com/ram290476/investor-dashboard/pull/139), [#142](https://github.com/ram290476/investor-dashboard/pull/142) and [#143](https://github.com/ram290476/investor-dashboard/pull/143); and the code on `main` at `d084b67` (Oct 10, 2026, 2:10 PM PT): `apps/web/stock-page.js`, `apps/web/app.js` (`renderStockPage`), `apps/web/routes.js`.

> **Status, Oct 10, 2026 (about 2:15 PM PT):** the page is live, but it shows **no company-collector metrics yet**. Every catalog metric is still `proposed`, and `main` hides proposed metrics. [PR #143](https://github.com/ram290476/investor-dashboard/pull/143), which would show them with a **Pending review** label, is **open and not merged**.

## 1. Purpose

From the per-stock vision in [#87](https://github.com/ram290476/investor-dashboard/issues/87): give each watchlist stock its own page with the metrics investors actually watch for that company. Many of those aren't in standardized XBRL financials. For Tesla, that means FSD subscriptions, Semi, Robotaxi, Superchargers, energy storage and Optimus. The page also shows IR fundamentals and quarterly-call material. Every value must be source-backed (source URL, document hash, confidence and approval state). Missing quarters show "not reported", never zero, and nothing is shown until Ram approves it.

The company page (`/#stock/<T>`, any watchlist ticker) is separate from the older **research page** (`/ticker/TSLA`, `/ticker/SPCX` only), which still exists and has the Government contracts and About this data panels.

## 2. How to open the page

| Way in | Status on `main` |
|---|---|
| **Enter** on a focused ticker in the ticker bar | Works (`navigateToStock`) |
| **Long-press** a ticker in the ticker bar (550 ms, `LONG_PRESS_MS`) | Works on touch and mouse |
| URL `/#stock/TICKER` | Works (`parseStockHash`) |
| URL `/stock/TICKER` | Works. `routeFromPath` accepts it, and CloudFront serves `index.html` for unknown paths |
| Ticker-bar arrow `Open TICKER page →` | **Removed** by [PR #134](https://github.com/ram290476/investor-dashboard/pull/134) ([#133](https://github.com/ram290476/investor-dashboard/issues/133) item 4) |
| `Open company page` link above the period selector | Added by PR #134 (#133 item 5), then **removed** by [PR #139](https://github.com/ram290476/investor-dashboard/pull/139) |

So there's **no visible button** on the main dashboard that opens the company page now. PR #139 left it to the owner to decide whether Enter, long-press and the URLs are enough. The `↗` arrow next to a ticker still exists, but it opens the research page (`/ticker/<T>`), not the company page.

Note: the #137 body still says the page opens from "Open company page" at the top right of the chart panel, and it lists the ticker-bar arrow as an owner observation. Both were overtaken by PR #134 and PR #139.

Signing in is required. The API (`GET /stock/{ticker}`) returns 401 without a token and 403 for a ticker that isn't in your watchlist.

## 3. Layout

![Company page heading at 1440px, Industrial Dark: name and price on the left, Back to dashboard at the top right (before | after, #133 item 1)](https://raw.githubusercontent.com/ram290476/investor-dashboard/main/docs/design-roadmap/issue-133/01-back-industrial-dark-1440.png)

*Heading at 1440px, Industrial Dark, before and after #133 item 1 (PR #134 capture, fixture data, from `docs/design-roadmap/issue-133/`).*

- **Heading** (`stock-heading`): `TICKER · Company name` on the left, then the last price and day change, `Updated <Mon D>`, and a freshness line (see section 4). Company names come from the payload, or a built-in map (TSLA, SPCX), or else the ticker itself. Based on [#125](https://github.com/ram290476/investor-dashboard/issues/125) and [PR #131](https://github.com/ram290476/investor-dashboard/pull/131).
- **Back to dashboard**: a native `<a href="/">`, keyboard-focusable, with a 44px target. It's pinned in the heading's top-right cell on desktop and at 390px ([#133](https://github.com/ram290476/investor-dashboard/issues/133) item 1, PR #134). Back restores the dashboard's previously selected ticker.
- **Compact price chart** (`price-panel-compact`) under the heading, using the same price panel as the dashboard.
- **Section panels**: Operating KPIs, Fundamentals (titled "SEC filings" or "IR fundamentals"), and Quarterly call notes. Inside each section, metric cards sit **two per row from 1024px** and one per row below that. An odd last card stays on the left (#125, PR #131).
- **Phone tabs**: below 640px the page shows tabs (Overview, KPIs, Fundamentals, Calls). They use arrow, Home and End keys and the compact `--control-height` button (PR #139).
- **Axes** ([#133](https://github.com/ram290476/investor-dashboard/issues/133) item 2, PR #134): the x-axis has one `Q1`–`Q4` label per quarter, with the year on its own line below. Narrow widths thin the quarter labels. The y-axis has rounded amount ticks with units (`$1.2B`, `45%`, `400K vehicles`).
- **No DS-11 line**: the provenance/XBRL source line under each chart was removed from the UI (#133 item 3). The serving data is unchanged.
- **Theme** (PR #139): the company-page panels use the Filings & events panel theme in all six themes: shared panel chrome, IBM Plex Sans, month-and-day dates (`Oct 8`), and QoQ/YoY shown as a colored dot plus Uptrend / Downtrend / Flat with the ▲/▼ move. PR #139 also themed **Government contracts** and **About this data**, but those panels are on the dashboard and research page, not the company page.

![Company metric card at 1440px, Industrial Dark: DS-11 line removed, Q1–Q4 axis with years and y-axis units (before | after)](https://raw.githubusercontent.com/ram290476/investor-dashboard/main/docs/design-roadmap/issue-133/03-metric-industrial-dark-1440.png)

*Metric card at 1440px, before and after #133 items 2 and 3. Fixture data: the 465,000 deliveries value is not a real figure.*

![Company page heading at 390px, Clean Light: Back to dashboard stays at the top right (before | after)](https://raw.githubusercontent.com/ram290476/investor-dashboard/main/docs/design-roadmap/issue-133/01-back-clean-light-390.png)

*Heading at 390px, Clean Light. These captures are from before the PR #139 panel theming, so fonts and the freshness date format look slightly different now.*

## 4. Panels

### Today (on `main`)

| Section | What renders |
|---|---|
| Heading + price | Price, day change, Updated date, freshness line |
| **Operating KPIs** | Approved `operating` metrics from `serving/stock/<T>.json`, plus approved "unavailable" entries. **Today: empty.** It shows *"No company-specific metrics discovered. Proposed metrics stay off this page until they are approved."* |
| **SEC filings** (fallback for Fundamentals) | With no approved IR fundamentals, the page falls back to the Q1 fundamentals series in the chart data: Revenue, Gross profit, Gross margin (SEC XBRL), Shares outstanding, Public float (SEC DEI), and Deliveries / FSD subscribers (reviewed manual CSV, DS-12, if any rows exist). Each series gets a card with QoQ. Once IR fundamentals are approved, the title changes to **IR fundamentals** |
| **Quarterly call notes** | Approved `guidance` metrics (none yet), plus two notes: guidance appears after Ram approves it, and transcripts are collected only where the company hosts them or the license allows it |

Each metric card shows the series (gaps filled as "not reported"), the latest value and period, QoQ/YoY, and, for collector metrics, the source link, published date, confidence and an XBRL reconciled or mismatch mark.

Freshness line states (`freshnessBadge`):
- Loading company metrics
- Add `<T>` to your watchlist to see company metrics (403)
- No company-specific metrics discovered (404 or no payload)
- Company metrics could not be loaded. Retry (5xx or network)
- Partial run · previous approved values kept (stale, partial or failed run)
- No approved company metrics (payload but nothing approved; **the current state for TSLA**)
- IR data approved (when at least one metric is approved)

### Planned

From [#140](https://github.com/ram290476/investor-dashboard/issues/140) items 4–5, implemented in **open** [PR #143](https://github.com/ram290476/investor-dashboard/pull/143), and [#137](https://github.com/ram290476/investor-dashboard/issues/137) / [#87](https://github.com/ram290476/investor-dashboard/issues/87):

- **GAAP chart panels**, one per collected metric with a time series (revenue, net income, operating income, R&D, SG&A, EPS, deferred revenue, operating cash flow, cash and investments, and more), with the #125/PR #139 layout and Q1–Q4 axes. Panels come from each ticker's **metric registry (catalog)**, not a hard-coded Tesla list. PR #143 adds chart, KPI, table and text panel kinds.
- **CapEx panel** (#140 item 5): a quarterly chart for any company with a `capex` metric, with the latest QoQ and YoY marks, operating cash flow and free cash flow for context, and a revised-period mark where the definition changed (Tesla from 2025Q1). The #140 context gives TSLA 16 quarters through 2026Q1, at $2,493M.
- **Unique quarterly-report panels** as KPI tiles, tables, status lists or short text cards, with quarter and source. For **Tesla**:
  - deliveries and production by model
  - active FSD subscriptions (1.48M in the Q2 2026 deck)
  - energy storage deployed (13.7 GWh in Q3 2026)
  - Supercharger stations and connectors
  - Robotaxi metros and status
  - Optimus production lines and milestones
  - Tesla Semi commissioning and production status
  - every factory being deployed, with its products, installed capacity (for example California Model 3/Y >550,000, Shanghai >950,000, Berlin Model Y >375,000, Texas Model Y >250,000) and status
  - AI compute (Cortex 1 >90 MW, Cortex 2 >115 MW)
  - 4680 and LFP cell capacity
  - outlook and product milestones
- **SpaceX (SPCX)** (#141): segment revenue (Space, Connectivity, AI), segment and total Adjusted EBITDA, total capex, launches, mass to orbit, Starlink subscribers and ARPU, AI nameplate compute, backlog and Starship flights.
- **Nvidia (NVDA)** (#141): Data Center revenue (Hyperscale vs AI Clouds, Industrial & Enterprise), Edge Computing, Compute & Networking vs Graphics, gross margin, next-quarter revenue and margin outlook, DSO, buybacks and dividends, and the China/export-control note. Nvidia's fiscal year ends in late January.
- **Other watchlist tickers**: the #141 comment proposes lists for AAPL, AMZN, BYND, EVGO, GOOG, META, MRVL, PLTR and QS (for example AWS, Search/YouTube/Cloud, daily active people, EVgo stalls, Palantir US commercial and government revenue).
- **Sustainability (Impact) report and other company reports** (#140): sustainability metrics, energy deployment trends and Supercharger network growth. The Impact Report is annual and on tesla.com, which returns 403 to automated requests. It needs an allowed source (a PDF link, SEC exhibit or manual upload), and the collector must not work around the block.
- **Fundamentals overlay** on the main dashboard fed by the same collected data (#140 item 4).
- From #87 (later phases): Guidance & Outlook, Quarterly Call Notes from licensed transcripts, and XBRL reconciliation flags in the IR fundamentals panel.

## 5. Data flow

```mermaid
flowchart LR
  E[SEC EDGAR<br/>submissions, 8-K EX-99.1 / EX-99.2,<br/>10-Q / 10-K, XBRL companyfacts] --> C[Q2C collect<br/>invdash-q2-company-ir-collect]
  C --> R[(raw/company_ir/&lt;T&gt;/&lt;period&gt;/<br/>docs + manifest, SHA-256)]
  C -- Job Finished --> X[Q2X extract]
  R --> X
  K[catalog/&lt;T&gt;.json<br/>metric registry] --> X
  X --> CU[(curated/company_metrics/ticker=&lt;T&gt;/<br/>Parquet)]
  X -- Job Finished --> S[Q2S serve]
  CU --> S
  K --> S
  S --> SV[(serving/stock/&lt;T&gt;.json)]
  SV --> API[prefs-api GET /stock/&lt;T&gt;<br/>Cognito, watchlist-scoped]
  API --> P[Company page<br/>stock-page.js / renderStockPage]
```

1. **Collect (Q2C)**. Runs weekdays on `cron(15 7 ? * MON-FRI *)`, but `plan_collection` only collects on Mondays (UTC) or inside an earnings window (T-3 to T+5), and on `ticker-added`. EDGAR is the primary source and uses the `InvestorDashboardIR/1.0 (<SEC_USER_AGENT>)` identity under 10 requests/second. `www.tesla.com` and the `ir.tesla.com` HTML pages aren't fetched (403). Since [PR #142](https://github.com/ram290476/investor-dashboard/pull/142), exhibits are found by SEC document type from the filing `-index.html` or the `<TYPE>` in the full submission, and both EX-99.1 and EX-99.2 are kept.
2. **Extract (Q2X)**. Parses EX-99.1 tables and, since PR #142, flowing-text KPI rows (Tesla deck, SpaceX release). It reconciles GAAP overlaps against XBRL (0.5% tolerance), differences year-to-date cash-flow items into quarters, and derives the fiscal period from the release text and the fiscal-year end (Nvidia `0131`). Rows land in `curated/company_metrics/` keyed by `(ticker, metric_id, fiscal_period)`. LLM extraction is off (`COMPANY_IR_LLM_SECRET_ID` unset).
3. **Serve (Q2S)**. Builds `serving/stock/<T>.json`. On `main` it includes **approved metrics only**. A partial or failed run keeps the previous approved values. Scale-warning flags are now scoped per ticker (PR #142).
4. **API and page**. `GET /stock/<T>` reads the serving file. A missing file returns "No company-specific metrics discovered". The page renders what it gets.

More detail: [Company Metrics Collector](Company-Metrics-Collector) and [Data collectors](Data-collectors) §7.10–7.12.

### Proposed vs approved, and Pending review

- **Metric registry**: `services/data-jobs/src/functions/company_ir/catalog/<T>.json`. Each entry has `metric_id`, display name, unit, definition, category, aliases, `status` (`proposed` / `approved` / `rejected`), `approved_by` and `approved_at`. `load_catalog` merges a generic GAAP catalog into every ticker, so tickers without a file still keep their XBRL rows (PR #142).
- **Current state on `main`**: TSLA has 47 entries, SPCX 15 and NVDA 11. **All are `proposed`.** Nothing is auto-approved. LLM-only values can never be approved.
- **What `main` shows**: `approvedMetrics()` drops anything proposed or rejected, so the page shows "No approved company metrics", and the Fundamentals section falls back to the Q1 "SEC filings" series.
- **Pending review ([#140](https://github.com/ram290476/investor-dashboard/issues/140) / [PR #143](https://github.com/ram290476/investor-dashboard/pull/143), open)**: serve and the API would pass proposed metrics through with their status, confidence and source. Approved values come first. Proposed values get a **Pending review** badge, and an **Approved only** switch hides them. LLM and rejected rows stay out.

## 6. Current limitations and open items

| Item | Status | Links |
|---|---|---|
| No company-collector metrics on the page, because every catalog entry is `proposed` | Waiting on Ram's approvals or PR #143 | [#126](https://github.com/ram290476/investor-dashboard/issues/126), [#141](https://github.com/ram290476/investor-dashboard/issues/141) |
| Pending review panels, CapEx panel, unique report panels, Fundamentals feed, Data refresh pop-up, chart toolbar | **PR #143 open, not merged.** CI `validate` passed, but GitHub reports **merge conflicts** with `main` and there are no reviews. Screenshots are "being added" | [#140](https://github.com/ram290476/investor-dashboard/issues/140), [PR #143](https://github.com/ram290476/investor-dashboard/pull/143) |
| Exhibit matching, release classification, fiscal quarters, flowing-text parsing, per-ticker scale flags, SPCX/NVDA catalogs, YTD differencing | **PR #142 merged** Oct 10, 2:10 PM PT, with no recorded GitHub review. Its own body said "Does not merge". The production deploy of `d084b67` started at 2:14 PM PT | [PR #142](https://github.com/ram290476/investor-dashboard/pull/142), [#141](https://github.com/ram290476/investor-dashboard/issues/141) |
| Tesla operating KPIs (deliveries, FSD, storage, Superchargers) not collected yet | Expected from the first weekly collect after PR #142 (**Mon Oct 12, 4:15 AM PT**). Not confirmed | #141 |
| Narrative items (Optimus, Semi, guidance, SpaceX backlog, Starship) | Catalogued as proposed, not extracted as numbers. Tesla capacity lower bounds in the real deck are prose | PR #142 "Limits" |
| Chart-only items (FSD miles, Robotaxi miles) and the Impact report | No source path. tesla.com returns 403 | #140, #141 |
| 9 other watchlist tickers have no company-specific catalog | Proposed lists in the #141 comment. Generic GAAP rows only | [#141 comment](https://github.com/ram290476/investor-dashboard/issues/141) |
| No visible dashboard entry point | Owner decision pending | [PR #139](https://github.com/ram290476/investor-dashboard/pull/139) |
| Empty, loading and freshness states; theme parity in six themes; 1440/390 checks | Open in #137 | [#137](https://github.com/ram290476/investor-dashboard/issues/137) |
| Approval UI (owner-only Approve/Reject on the page, S3 catalog override) | Follow-up; CLI and PR edits only today | [#126](https://github.com/ram290476/investor-dashboard/issues/126), #137 |
| SPCX IPO date: the owner said July 12, but EDGAR shows June 12 (424B4) and the IPO closed June 15 | Needs owner confirmation | #141 |
| `/ticker/<T>` research page still separate (TSLA and SPCX only) | Not consolidated | #87 |

## 7. How to approve a metric

`services/data-jobs/scripts/approve_metric.py` **exists on `main`**. It wraps `set_catalog_status` and `validate_catalog`. See `services/data-jobs/src/functions/company_ir/README.md`.

1. Pick the metric from `catalog/<T>.json`. TSLA ids include `total_deliveries`, `fsd_subscriptions`, `energy_storage_deployed`, `supercharger_stations`, `capex`, `revenue_gaap` and `operating_income`. Approve only metrics you've checked against the source. No metric may be approved without Ram's explicit decision.
2. On a branch, from the repo root:
   ```bash
   python services/data-jobs/scripts/approve_metric.py TSLA total_deliveries --by ram
   # reject instead:
   python services/data-jobs/scripts/approve_metric.py TSLA total_deliveries --by ram --status rejected
   # back to proposed:
   python services/data-jobs/scripts/approve_metric.py TSLA total_deliveries --status proposed
   ```
   `--by` is required to approve. `approved_at` defaults to now (UTC), or pass `--at <ISO timestamp>`. Rejecting clears the reviewer fields. The script fails if the ticker has no catalog file.
3. Or edit the JSON by hand: set `status` to `approved` and fill `approved_by` and `approved_at`.
4. Open a PR. CI fails if an approved entry has no `approved_by`. **Merging to `main` deploys** the catalog with the job image.
5. The next Q2S serve writes the metric into `serving/stock/<T>.json`, and it appears on `/#stock/<T>`. Serve runs after extract, after collect.
6. For a ticker without a catalog, run `python services/data-jobs/scripts/propose_catalog.py <T> --fixtures <exhibit.html> --write`, review the proposed file, and open a PR. That script never approves and doesn't open the PR itself.

## Related

- [Company Metrics Collector](Company-Metrics-Collector): Q2C/Q2X/Q2S jobs, schedule, run history
- [Data collectors](Data-collectors): lake layout, §7.10–7.12 company-metrics history, open items
- [Dashboard features](Dashboard-features), [Themes](Themes)
