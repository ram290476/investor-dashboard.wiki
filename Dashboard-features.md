# Dashboard features

What the Investor Dashboard is designed to do, based on the mockups and notes under `design/ai-generated/` (especially `ui_investor-dashboard-ui_README.md`, `Main.dc.html`, and `Mobile.dc.html`). Those files are **design references**; the live site is the zero-build app in `apps/web/`. Sample numbers in the mockups are not live market data.

Screenshots below are the design-roadmap captures on `main` ([`docs/design-roadmap/`](https://github.com/ram290476/investor-dashboard/tree/main/docs/design-roadmap)) — the same images used on the [Dashboard roadmap](https://github.com/users/ram290476/projects/4) issues. They show **design sample data**, not the live lake.

| Source | Role |
|--------|------|
| `design/ai-generated/ui_investor-dashboard-ui_README.md` | Desktop / mobile layout summary |
| `design/ai-generated/Main.dc.html` | Hi-fi desktop stock view (fluid ~1440 wide) |
| `design/ai-generated/Mobile.dc.html` | Phone glance view (390×844), earlier two-stock layout |
| `apps/web/` | Deployable Cognito-gated UI (subset of the full design) |
| `docs/design-roadmap/*.png` | Annotated screenshots for roadmap issues |

Related: [Data collectors API keys](Data-collectors-API-keys), [Continuous deployment](Continuous-deployment), [Deployment issues](Deployment-issues), [Dashboard roadmap](https://github.com/users/ram290476/projects/4).

## Purpose

A **private, data-driven market dashboard** for watching focus names (design centers on **TSLA** and **SPCX**, with a personal watchlist beyond that), reading **price and macro context on one time axis**, and seeing **company-specific and news signals** without leaving a single dark desktop shell. Sign-in is required; preferences are per account.

![Full desktop stock view (design sample data)](https://raw.githubusercontent.com/ram290476/investor-dashboard/main/docs/design-roadmap/desktop-full.png)

*Full desktop artboard — header, watchlist, chart + signals, and macro/theme panels ([#27](https://github.com/ram290476/investor-dashboard/issues/27)).*

## Desktop stock view (design)

Layout from the Main artboard / README, top to bottom:

### 1. Header and account

- Brand title **Investor Dashboard**
- Market / session context and a path into **data freshness** (batch job schedule)
- Account menu: **My tickers** (add · pin · reorder), **Display** (time zone · colors), and related settings

*(Visible at the top of the [full desktop shot](https://raw.githubusercontent.com/ram290476/investor-dashboard/main/docs/design-roadmap/desktop-full.png).)*

### 2. My tickers (watchlist strip)

- Horizontal strip of tickers; selecting one drives **everything below** for that symbol only
- **Pinned** symbols (gold star, design cap **6**) stay at the front of the bar
- **Add / pin** opens settings to search tickers, pin, reorder, or remove
- Each chip shows symbol, short name, and price / change styling

Roadmap: [#24 Watchlist pin, reorder, and My tickers settings UX](https://github.com/ram290476/investor-dashboard/issues/24).

### 3. Selected-stock overview

- Last price, day change, and period returns
- **Period chips** (e.g. 1D / 1W / 1M / …): pick the return window used for the chart focus
- Overview is always scoped to the **selected** ticker

### 4. Unified chart area

One chart stack, shared time axis:

| Piece | What it does |
|-------|----------------|
| **Price chart** | Daily closes with optional **moving averages** |
| **Macro overlays** | Toggle series (rates, indices, etc.) onto the same axis via **overlay group tabs** |
| **Catalyst markers** | Event dots on the chart (filterable categories) |
| **Lanes under the chart** | Optional secondary bands (e.g. volume, short interest, options, **macro pressure**) |

Overlay groups in the design include tabs such as Market, averages, rates, inflation, vol, FX/oil, tariffs/geo, company-specific, and news — each with detail cards below.

![Chart overlays, period chips, and under-chart lanes](https://raw.githubusercontent.com/ram290476/investor-dashboard/main/docs/design-roadmap/desktop-chart-overlays.png)

*Price chart with overlay tabs, catalyst markers, and lanes ([#17](https://github.com/ram290476/investor-dashboard/issues/17), [#19](https://github.com/ram290476/investor-dashboard/issues/19)).*

### 5. Signals column (beside the chart)

| Block | What it does |
|-------|----------------|
| **Net macro pressure** | Single score / word (−1 headwind … +1 tailwind) summarizing macro effect on the selected name |
| **Regime pills** | Compact regime labels (rates, inflation, geo tone, etc.) |
| **Top drivers** | Ranked macro / factor drivers for the selected symbol |
| **Catalyst sensitivity** | Typical \|1-day\| move around catalyst types |
| **Recent catalysts** | Latest events tagged to the selected symbol |

![Signals column: pressure, regimes, drivers, catalysts](https://raw.githubusercontent.com/ram290476/investor-dashboard/main/docs/design-roadmap/desktop-signals.png)

*Signals column for the selected symbol ([#18](https://github.com/ram290476/investor-dashboard/issues/18)).*

### 6. Macro and theme panels (detail cards)

Collapsible / dismissible cards that deepen an overlay group:

| Panel | Intent |
|-------|--------|
| **Market comparison** | Index ETFs vs the name (jobs H1/D4 in the design labels) |
| **Moving averages** | MA state from daily closes |
| **Rates & yields** | Curve, cut odds, related series |
| **Inflation surprise** | CPI / nowcast-style surprise context |
| **Volatility** | VIX-style and related sparklines |
| **Dollar & oil** | DXY / WTI-style context |
| **Tariffs & geopolitics** | Trade / geo tone and trackers |
| **Tesla · robotaxi** (when TSLA) | Fleet / permit / FSD-style ops trends |
| **Tesla · fundamentals** | Quarterly company metrics |
| **SpaceX · ops & contracts** (when SPCX) | Launch / contract / ops trends |
| **News sentiment** | Rolling sentiment for the selected symbol |

Company panels switch with the selected stock (robotaxi / fundamentals for TSLA; ops and contracts for SPCX).

![Macro and theme detail panels](https://raw.githubusercontent.com/ram290476/investor-dashboard/main/docs/design-roadmap/desktop-macro-panels.png)

*Detail cards under the chart — market, rates, inflation, company themes, news ([#20](https://github.com/ram290476/investor-dashboard/issues/20), [#21](https://github.com/ram290476/investor-dashboard/issues/21), [#22](https://github.com/ram290476/investor-dashboard/issues/22)).*

### 7. Drawers (collapsed by default)

| Drawer | What it does |
|--------|----------------|
| **Catalyst calendar** | Upcoming / recent catalysts in calendar form |
| **All driver trends** | Full driver list with **sort** (e.g. by impact) |
| **Correlation drift** | How correlations with the names have been moving |
| **About this data** | Provenance / methodology notes |
| **Schedule / data refresh** | Batch job list (H1, D4, …) with last/next run and status |

Roadmap: [#19](https://github.com/ram290476/investor-dashboard/issues/19) (calendar), [#23](https://github.com/ram290476/investor-dashboard/issues/23) (other drawers). Layout context is in the [full desktop shot](https://raw.githubusercontent.com/ram290476/investor-dashboard/main/docs/design-roadmap/desktop-full.png).

### 8. Display preferences

- **Time zone** (design: PT / ET; live prefs also support IANA zones via the API)
- **Up/down palette** — green/red, blue/orange, or similar accessible pairs (avoids relying on hue alone)

## Mobile glance view (design)

`Mobile.dc.html` is a **phone** artboard (~390×844) with a **four-tab** glance layout. It still reflects an earlier **two-stock** (TSLA / SPCX) focus rather than the full desktop watchlist. Treat it as the mobile direction: quick status, not a full parity port of every desktop panel.

![Mobile four-tab glance view](https://raw.githubusercontent.com/ram290476/investor-dashboard/main/docs/design-roadmap/mobile-glance.png)

*Phone glance mockup ([#25](https://github.com/ram290476/investor-dashboard/issues/25)).*

## Trend metrics the design expects from the backend

The mock computes demo series in the browser; production is meant to read a serving **`trend_metrics`** (or equivalent) keyed by `(series_id, date)`, including roughly:

- 1W / 1M / 3M **change** and **z-score**
- **1-year range percentile**
- **Trend state** (price vs 20/50-day averages) and **days in state**
- Rolling **30D / 90D correlation** with TSLA and SPCX daily returns
- **Effect** ≈ ρ(90D) × 1M z; **net pressure** ≈ tanh(Σ effect / 3)

Design note: refresh after daily price jobs (**D4**) and macro release jobs (**M1**). Not every catalog job is wired in the live stack yet — see `docs/operations.md`.

Roadmap: [#26 Serving layer: trend_metrics](https://github.com/ram290476/investor-dashboard/issues/26). The [signals screenshot](https://raw.githubusercontent.com/ram290476/investor-dashboard/main/docs/design-roadmap/desktop-signals.png) shows how those metrics surface in the UI.

## What the live `apps/web` app ships today

The production static app is Cognito-signed-in and reads `/dashboard`, `/status`, and `/prefs`. It implements a **focused subset** of the design:

| Live today | Notes |
|------------|--------|
| Sign-in gate | Cognito PKCE; password-only MFA for the app at present |
| Watchlist | User `tickers` from prefs; select one to focus the page |
| Price history chart | Daily closes (incl. multi-year backfill when lake is filled) |
| Summary stats | Period returns / range-style cards from published history |
| Macro drivers panel | From dashboard snapshot when trend rows exist |
| Company fundamentals table | Quarterly rows when collectors have published them |
| Data freshness | Job last-run status from `/status` |
| Display prefs | Up/down palette + time zone saved via `/prefs` |
| Add ticker | Prefs update (capped list server-side) |

**Not fully built in `apps/web` yet** (still design-forward): rich overlay tabs, catalyst markers/calendar, regime pills, correlation drawer, robotaxi/SpaceX theme cards, mobile tab shell, and the full Schedule drawer UX. Tracked on [Dashboard roadmap](https://github.com/users/ram290476/projects/4) / [#27](https://github.com/ram290476/investor-dashboard/issues/27). Empty charts usually mean the lake has no `serving/dashboard.json` yet (backfill / keys) — see [Deployment issues](Deployment-issues).

## Design vs data honesty

- Mockup figures and these screenshots are **samples** except a few dated facts called out in the UI README.
- Do not publish `design/` as the site; Deploy publishes `apps/web/` only ([Continuous deployment](Continuous-deployment)).
- Dark industrial chrome, monospace stats, and accessible up/down colors are intentional product vocabulary from the canvas.

## Related wiki

- [Data collectors API keys](Data-collectors-API-keys) — credentials that feed collectors behind these panels  
- [Continuous integration](Continuous-integration) / [Continuous deployment](Continuous-deployment) — how the live UI is tested and shipped  
- [Build issues](Build-issues) / [Deployment issues](Deployment-issues) — rollout lessons
