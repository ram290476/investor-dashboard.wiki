# Design: Fund Data Collector (#223)

Design for [#223](https://github.com/ram290476/investor-dashboard/issues/223). It covers a data-driven collector for fund tickers already on watchlists (today ARKK, ARKF, ARKVX and XOVR) and a **Fund holdings** panel on the company page. **The screenshots are static mockups.** Their data comes from the real ARKK NPORT-P for the period ending 2026-07-31. The watchlist stars are EXAMPLE. Mockup sources: [`images/issue-223/html/`](https://raw.githubusercontent.com/wiki/ram290476/investor-dashboard/images/issue-223/html/01-panel-industrial-dark-top10.html), rendered with headless Chrome at 2x by [`gen.py`](https://raw.githubusercontent.com/wiki/ram290476/investor-dashboard/images/issue-223/gen.py).

## Purpose
For a fund ticker, show what the fund holds: top positions, % of net assets, overlap with the user's watchlist, and changes between filings. Also fill the fund facts that company pages lack (expense ratio, category, net assets). Every value is labeled with its source and as-of date.

## Architecture and data flow
![Data flow](https://raw.githubusercontent.com/wiki/ram290476/investor-dashboard/images/issue-223/08-data-flow.png)

### Fund universe: no hard-coded tickers
- **Fund tickers come ONLY from the existing ticker table**: the watchlist union in `app/universe.py` (`user_ticker_union()` over DynamoDB `invdash-user-prefs`). There is no static fund list and no per-fund override in config or code.
- **Detection and CIK/series mapping come from data:**
  1. Look the ticker up in SEC `company_tickers_mf.json` (ticker → CIK, series, class). This covers ARKK and ARKF (ARK ETF Trust, CIK 1579982) and XOVR (EntrepreneurShares Series Trust, CIK 1495922; XOVR is **not ARK**).
  2. For funds missing from that file, use a **data-driven fallback**: EDGAR full-text search for the ticker (`efts.sec.gov/LATEST/search-index?q="<T>"`), confirmed by fund forms in the filer's submissions and by the name in its latest NPORT-P. A second fallback is EDGAR company search by name. ARKVX (ARK Venture Fund, an interval fund) is missing from the mf file. Its full-text search returns 32 hits, all co-filed by CIK 1905088.
  3. The resolved mapping is **cached in the S3 lake** (`curated/fund_universe/fund_map.json`: ticker, kind, cik, series_id, class_id, method, confidence, resolved_at), not in config. Ambiguous tickers are marked `unresolved` and show the empty state.
- **13F managers are derived**, not hard-coded: take the adviser from each fund's latest N-CEN and resolve it to a CIK that files 13F-HR. For ARK that is ARK Investment Management LLC, 1697748. Which derived managers to include is an open question.

### is_fund flag (set once)
The is_fund flag on a ticker/company record is stamped once, during the first data collection when the ticker is originally added, based on whether 13F data is present. It never resets or flips off later, even if a subsequent quarter's 13F comes back empty. Implemented in draft PR #224; consumed by the Fund summary panel in draft PR #225. An admin can reset it with `POST /admin/fund-flag/{ticker}/reset` (admin group only, never the demo account), which deletes `curated/fund_universe/is_fund/<T>.json` and logs who, when and the old value, so the next collection re-stamps it.

#### Resolved: a wrong first stamp is not permanent
A bad first stamp can be fixed:
1. An admin opens the admin-only **Admin** tab in Account settings (draft PR [#225](https://github.com/ram290476/investor-dashboard/pull/225)). Its **Type** column shows **Fund**, **Stock** or **Not stamped**.
2. The admin resets the ticker's fund flag. This calls `POST /admin/fund-flag/{ticker}/reset` (draft PR [#224](https://github.com/ram290476/investor-dashboard/pull/224)).
3. The next collection re-stamps the ticker.

The demo account never sees the Admin tab.

![Admin tab: Fund flag reset (draft PR #225)](https://raw.githubusercontent.com/wiki/ram290476/investor-dashboard/images/issue-223/13-reset-button.png)

Panels that read the flag (rendered from the current draft PR #225 code, branch `feat/223-fund-holdings-panel`):

![Fund summary panel, Industrial Dark (draft PR #225)](https://raw.githubusercontent.com/wiki/ram290476/investor-dashboard/images/issue-223/14-fund-summary-industrial-dark.png)
![Fund holdings panel, Industrial Dark (draft PR #225)](https://raw.githubusercontent.com/wiki/ram290476/investor-dashboard/images/issue-223/15-fund-holdings-pr225-industrial-dark.png)

### Sources and precedence
| Source | Use | Status |
|---|---|---|
| **SEC N-PORT** (NPORT-P XML) | Full holdings: name, CUSIP, ISIN, ticker (if any), shares, valUSD, pctVal, plus netAssets and the period | Baseline, compliance-safe |
| **SEC 13F-HR** infotable | Manager-wide positions (CUSIP, value, shares, put/call; no ticker) | Derived managers |
| **Yahoo quoteSummary** (fundProfile, topHoldings, summaryDetail, defaultKeyStatistics, fundPerformance) | Expense ratio, category, family, net assets, yield, sector weights, top listed holdings | Best effort: needs a cookie and crumb; returned 429 from the box. Weekly, cached |
| **ARK daily CSVs** (`assets.ark-funds.com/.../*_HOLDINGS.csv`) | Daily holdings for ARK ETFs; month-end weights for ARKVX | **Disabled.** ARK's Terms of Use forbid "'scrape,' data mine" and "systematically, or by any automated means, extracting Content … to populate databases" |

**Source order (the workaround):** for holdings, ARK daily (only if ARK grants written permission) → **SEC N-PORT** → Yahoo top holdings as a labeled last resort. For fund facts, Yahoo first. Every served field carries `source` and `as_of`.

### SEC timing caveat
Public NPORT-P is available **only for each fund's fiscal-quarter-end month**, about 50–60 days later. ARK ETF Trust and ARK Venture show Jan/Apr/Jul (ARKK 2026-07-31 was filed 2026-09-22); XOVR shows Mar/Jun. The months in between are confidential. 13F-HR is quarterly, 45 days after quarter end. So without the ARK daily source, the holdings shown are up to about 4–5 months old. The as-of label makes that visible.

### Jobs and storage
- **Jobs:**
  - `fund-filings` (SEC, weekdays plus `ticker-added`; reuses `fetch_sec` pacing, under 10 req/s)
  - `fund-profile` (Yahoo, weekly)
  - `fund-daily-holdings` (ARK; `enabled=false`)
- **Lake:**
  - Raw: `raw/fund_filings/{nport,13f}/`, `raw/fund_profile/yahoo/`
  - Curated: `curated/fund_universe/fund_map.json`, `curated/fund_holdings/series=/period=/`, `curated/manager_holdings/cik=/period=/`, `curated/fund_profile/`
- **Serving:** `serving/funds/<T>.json`, plus `instrument_kind` on `serving/stock/<T>.json`.

## Page field mapping and gaps (fund tickers)
| Page field | ETFs (ARKK, ARKF, XOVR) | ARKVX | Source |
|---|---|---|---|
| Name | N-PORT seriesName | N-PORT | SEC (fallback: Yahoo) |
| Description | Yahoo summary | gap | Yahoo |
| Expense ratio, category, family, yield | Yahoo (ARKK 0.75%, Mid-Cap Growth) | gap | Yahoo |
| Net assets, holdings count | Yahoo / N-PORT | N-PORT | Yahoo / SEC |
| Holdings, top 10, % NAV, changes between filings | N-PORT (ARK daily if permitted) | N-PORT | SEC |
| Watchlist overlap | holdings ∩ watchlist | mostly private names | SEC + universe |
| Price chart, trend, market comparison | Yahoo | NAV only | Yahoo |
| Technical Summary | works | degraded (NAV only, no OHLCV) | Yahoo |
| Flows | **gap** | N-23C3A repurchase notices | — |
| Operating KPIs, Fundamentals, Company metrics, call notes, fundamentals overlays | **gap: hide for funds** | hide | — |
| Earnings / catalysts | no earnings; dividend events only | — | Yahoo events |
| Filings (8-K) | trust files no 8-K; show fund forms | NPORT, N-23C3A | sec_filings |
| Insider trades | gap (none for ETFs) | Forms 3/4 exist | sec_filings |
| Short interest, options | works for listed ETFs | gap | FINRA / options job |
| Contracts | n/a, hide | n/a | — |

## Fund holdings panel
### Placement
Company page: header → chart panel → Technical Summary → **Fund holdings**. Operating KPIs, Fundamentals, Company metrics and Quarterly call notes are hidden for funds. The panel is **hidden entirely** for non-fund tickers: no DOM node, no fetch.

**Fund summary panel:** a separate Fund summary panel is in progress in draft PR [#225](https://github.com/ram290476/investor-dashboard/pull/225). Its data, including the set-once `is_fund` flag, comes from draft PR [#224](https://github.com/ram290476/investor-dashboard/pull/224).

![Top 10, Industrial Dark](https://raw.githubusercontent.com/wiki/ram290476/investor-dashboard/images/issue-223/01-panel-industrial-dark-top10.png)

### Layout
- **Header:** "Fund holdings", plus the **as-of label naming the source**:
  - "As of Jul 31, 2026 · SEC N-PORT, filed Sep 22, 2026 · EDGAR"
  - "As of Oct 14, 2026 · ARK daily holdings" (if permitted)
  - "Top holdings via Yahoo Finance · <date>"
- **Fund facts line:** net assets (with its source) · holdings count · expense ratio · category · family (Yahoo Finance).
- **Fallback note:** shown whenever a fresher source is unavailable.
- **Controls:** a search box (name, ticker or CUSIP) and an "Only my watchlist" toggle.
- **Table:** Ticker (or "--" with the CUSIP shown under the name) · Name · Market value · % of net assets with an inline bar. Headers are sortable; the default is % NAV descending.
- **Top 10 by % of net assets by default.** "Show all N holdings" expands the list and "Show top 10" collapses it again. The button uses `aria-expanded` and keeps focus. A search covers all holdings and suspends the collapse.
- Watchlist holdings get a ★ and an accent left border.

![Expanded (all 47), Industrial Dark](https://raw.githubusercontent.com/wiki/ram290476/investor-dashboard/images/issue-223/02-panel-industrial-dark-expanded.png)

### Themes
Theme tokens only (`surface`, `border`, `text`, `text-muted`, `accent`, `warning`).

![Top 10, Clean Light](https://raw.githubusercontent.com/wiki/ram290476/investor-dashboard/images/issue-223/03-panel-clean-light-top10.png)
![Expanded, Clean Light](https://raw.githubusercontent.com/wiki/ram290476/investor-dashboard/images/issue-223/04-panel-clean-light-expanded.png)

### Phone (390px)
The Value column folds under the %, names wrap, the search goes full width and tap targets are at least 36–44px.

![Phone, Industrial Dark](https://raw.githubusercontent.com/wiki/ram290476/investor-dashboard/images/issue-223/05-phone-industrial-dark-top10.png)

### States
- **No data yet** (fund resolved, no parsed filing): "Holdings not published yet. N-PORT filings are public quarterly, about 60 days after the period ends." The panel stays visible.
- **Unresolved fund mapping:** the same empty state, and the problem is logged.
- **Load failure:** "Holdings could not be loaded."

![Empty state, Industrial Dark](https://raw.githubusercontent.com/wiki/ram290476/investor-dashboard/images/issue-223/06-empty-state-industrial-dark.png)
![Empty state, Clean Light](https://raw.githubusercontent.com/wiki/ram290476/investor-dashboard/images/issue-223/07-empty-state-clean-light.png)

### Data contract
`GET /fund/<T>` on prefs-api reads `serving/funds/<T>.json`, the same pattern as `_read_chart_document`. A missing document returns 404 `FUND_NOT_READY`.

Fields:
- `ticker, fund_name, series_id, filer_cik, accession, form, period_end, filed_at, net_assets_usd, holdings_count, holdings_source, holdings_as_of`
- `profile{source, fetched_at, expense_ratio, category, family, total_assets_usd, yield, summary}`
- `holdings[{ticker, name, cusip, isin, shares, units, value_usd, pct_nav, asset_cat, payoff, prev_pct_nav}]`

The full list is sent; the top 10 is computed on the client.

## Effort
About **8.75 days** without the ARK daily source (about 9.75 with it). That includes about 1.25 days for data-driven detection (mf map, full-text fallback, N-CEN → 13F manager, S3 cache), about 1.5–2 days for the panel and about 1 day for Yahoo profiles.

## Open questions
1. Is quarterly N-PORT freshness OK? Will we ask ARK for written permission to use the daily CSVs?
2. Is the data-driven fallback for funds missing from the mf file (EDGAR full-text search) acceptable, with unresolved tickers shown in the empty state?
3. Which derived 13F managers should be included (ARK, and ERShares for XOVR)?
4. Is Yahoo quoteSummary acceptable as weekly best-effort enrichment, given the crumb and 429 risk?
5. For ARKVX, which is NAV-only, should the Technical Summary be hidden or shown degraded?
6. Should v1 show changes between filings?
7. For funds, should the filings and insider rows be hidden, or show filings filtered to the series?
8. ~~What if a ticker is stamped wrong on its first collection?~~ **Resolved:** an admin resets it from the Admin tab (`POST /admin/fund-flag/{ticker}/reset`), and the next collection re-stamps it. See [Resolved: a wrong first stamp is not permanent](#resolved-a-wrong-first-stamp-is-not-permanent).

Full scope: issue [#223](https://github.com/ram290476/investor-dashboard/issues/223).
