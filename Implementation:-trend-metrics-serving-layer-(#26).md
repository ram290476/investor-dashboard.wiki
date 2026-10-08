# Implementation plan: trend metrics serving layer (#26)

**Issue:** [#26 Serving layer: trend_metrics for design calculations](https://github.com/ram290476/investor-dashboard/issues/26). Umbrella: [#27](https://github.com/ram290476/investor-dashboard/issues/27). Consumers: #17, #18, #19, #20, #21, #23, #25.

**Grounded in:** `main` at `20ce9c7` (after #39, #40, #42, #43, #47, #48, #49, #50, #54). Files:
- `services/data-jobs/src/functions/trend_metrics/trend_metrics.py`, `dashboard_build/dashboard_build.py`, `release_day/release_day.py`, `prefs_api/prefs_api.py`, `app/lake.py`, `app/status_feed.py`
- `infra/terraform/variables.tf` (`var.jobs`), `modules/jobs`, `modules/workload_boundary`, `modules/github_deploy`
- `apps/web/app.js`, `apps/web/trend-state.js`
- `design/ai-generated/ui_investor-dashboard-ui_README.md`, `docs/design-roadmap/*.png`

Related wiki pages: [Data collectors](Data-collectors), [Dashboard features](Dashboard-features).

> This is a plan only. No code or infrastructure has been changed.

---

## 1. Scope and current state

The design brief (`ui_investor-dashboard-ui_README.md`, "Trend calculations the serving layer must provide") asks for:
- a `trend_metrics` table keyed by **(series_id, date)**;
- 1W/1M/3M change and z-score, 1-year range percentile;
- trend state (**price vs 20/50-day averages**) and days in state;
- rolling 30D/90D correlation with symbol daily returns;
- **effect = ρ(90D) × z(1M)** and **net pressure = tanh(Σ effect / 3)**;
- refresh after **D4** (daily series) and **M1** (release series).

### Already delivered (do not rebuild)

| Item | Where | Notes |
|---|---|---|
| `trend-metrics` job (`TREND`) | `trend_metrics.py`, `var.jobs.trend-metrics` | Triggers on `job:D4`, `job:M1`, `job:RECONCILE`. Reads `curated/prices_daily/` and `curated/macro_daily/`. Writes `serving/trend_metrics/`. |
| Change, z, range, correlation, effect, net pressure | `driver_metrics()`, `ticker_metrics()` | Windows 5/21/63 sessions. z is computed against the trailing 252 sessions (min 126). Range uses 252 sessions (min 60). Correlation is 30 (min 20) and 90 (min 60) sessions on daily changes. `effect = corr_90d * z_1m`. `net_pressure = tanh(Σeffect/3)`, the same value on every row of a ticker-date. NaN/inf become null. |
| Pct vs level change by series | `DRIVERS` map | 23 drivers: FRED rates/vol/dollar/oil/EPU, CPI/PCE YoY ids, 7 ETF proxies. |
| Adjusted closes for the math | `analysis_prices()` | `adj_close` where present, otherwise `close`. |
| Per-ticker price trend row `PX:<T>` (20/50-DMA rule, `days_in_state`, `since`, `from_start`, `vs_ma20`, `ma20`, `ma50`) | `price_trend_row()`, from **#48** | Same rule as `apps/web/trend-state.js`. Written even when a ticker has no driver rows. |
| Serving files | `serving/trend_metrics/ticker=<T>/trend_metrics.parquet` (full history) and `serving/trend_metrics/latest/<T>.json` (last day) | Key today is **(series_id, ticker, date)**. |
| Dashboard exposure | `dashboard_build` reads `serving/trend_metrics/latest/<T>.json` into `tickers[T].trend` (`SCHEMA_VERSION = 2`) | #48 keeps only rows for that ticker. |
| UI consumers | `app.js`: `netPressure()`, `renderDrivers()` (top 5 by \|effect\|), trend pill (#39/#48 via `servingPriceTrend`) | Loading and error states exist (#40). |
| Unit tests | `tests/test_trend_metrics.py` (columns/ranges, correlation sign and effect formula, tanh net pressure, days-in-state, monthly carry-forward, empty-input tolerance, PX rows per ticker, duplicate dates), `tests/test_dashboard_build.py` | |
| M1 collector and `job:M1` trigger | `release_day.py` (#47, #50) | Writes `curated/macro_daily/date=<D>/macro.parquet`. |

### Gaps that remain for #26

1. **Almost no macro inputs reach the model.** Only the 7 ETF drivers produce rows today.
   - **G1. No daily FRED collector.** `DGS2`, `DGS10`, `DGS30`, `T10Y2Y`, `DFII10`, `T10YIE`, `DFEDTARU`, `EFFR`, `SOFR`, `VIXCLS`, `DTWEXBGS`, `DCOILWTICO` and `USEPUINDXD` are in `DRIVERS`, but no job writes them. D1 ("Morning macro & calendars") and D3 are in `status_feed.JOBS` but are unbuilt. The `fred` key exists.
   - **G2. M1 series ids don't match `DRIVERS`.** `release_day.macro_rows()` writes `CUSR0000SA0`, `CUSR0000SA0L1E`, `PCE`, `CORE_PCE`, `CENSUS_IMPG` and `CENSUS_EXPG` (index levels). `DRIVERS` expects `CPI_YOY`, `CORE_CPI_YOY` and `PCE_YOY`. `split_inputs()` keeps only ids found in `DRIVERS`, so every M1 row is dropped.
   - **G3. M1 writes only the latest observation per series per day,** so there is no history for z or range.
   - **G4. Look-ahead.** M1 sets `obs_date = <period>-01`. A CPI print for September released mid-October is joined from September 1, so correlation and z use data before it was public.
2. **G5. Driver trend rule differs from the design.** Driver `trend_state` comes from `z_1m` (±0.5). The design says price vs 20/50-day averages. Only `PX:<T>` follows the design.
3. **G6. Series metrics are computed on each ticker's calendar.** `driver_metrics()` as-of-joins each series onto the ticker's sessions, so series-level values (change, z, range, state) are duplicated per ticker. A short-history ticker (e.g. SPCX after listing) gets null z and effect even when the series has years of data. The design key is (series_id, date). Correlation is the only truly per-ticker metric.
4. **G7. No history in serving.** Only the last day is served, so the UI can't draw:
   - 1M net-pressure change ("worsening −0.26 over 1M" in `desktop-signals.png`);
   - macro panel sparklines (#20);
   - correlation drift (#23);
   - the under-chart macro-pressure lane (#17).
5. **G8. UI-ready fields are missing:** `units` (bp vs % vs index), display change in bp for rates, tailwind/headwind direction and strength bars, biggest tailwind/headwind, regime chips (#18).
6. **G9. Refresh gaps.**
   - No trigger after `BACKFILL` (#33): a newly added ticker waits for the next D4.
   - No trigger after a daily macro job.
   - `backfill` emits `Job Finished` every 15 minutes even when idle (`status: idle`), so trend-metrics can't simply listen to it. `dashboard-build` already rebuilds every 15 minutes because of it.
7. **G10. No frontend schema doc** (acceptance criterion in #26).
8. **G11. Not covered by tests:** level vs pct edge cases, zero variance, flat range, monthly-series correlation, release-date alignment, schema contract.

**Out of scope** (sibling issues): building the panels (#17–#23, #25); catalyst sensitivity UI (#19); news sentiment panel (#22); collectors beyond the macro inputs listed here (#41).

---

## 2. Design calculations to serve

Notation: `v_t` is the series value on session `t` (series' own calendar, carried forward to NYSE sessions); `r_t` is the ticker's daily return from `adj_close`; `kind` is `pct` or `level` from `DRIVERS`.

| # | Field | Formula | Window | Inputs | Status |
|---|---|---|---|---|---|
| 1 | `chg_1w`, `chg_1m`, `chg_3m` | pct: `v_t / v_{t−n} − 1`; level: `v_t − v_{t−n}` | n = 5, 21, 63 sessions | series | Exists; moves to the series table (G6) |
| 2 | `chg_1m_disp` | level series in **bp** = `chg × 100` when units are `%`; pct series in % | 21 | series, `units` | **New** |
| 3 | `z_1w`, `z_1m`, `z_3m` | `(chg_t − mean(chg)) / std(chg)` over the trailing window; null if std = 0 | 252 sessions, min 126 | series | Exists; compute on the series' own history (G6) |
| 4 | `range_pct_1y` | `100 × (v − min) / (max − min)`, clipped 0–100; null if max = min | 252, min 60 | series | Exists |
| 5 | `trend_state` | **up** if `v > MA20 > MA50`, **down** if `v < MA20 < MA50`, else **flat** (design rule, the same as `PX:<T>`) | 20/50 | series | **Change** (G5); keep the old rule as `z_state` |
| 6 | `days_in_state`, `since` | run length of `trend_state` back to the first session with MA50 | — | series | Exists (field `since` new for drivers) |
| 7 | `ma20`, `ma50`, `vs_ma20` | simple means; `v / MA20 − 1` (pct) or `v − MA20` (level) | 20/50 | series | New for drivers (exists for PX) |
| 8 | `corr_30d`, `corr_90d` | Pearson of `Δv_t` (per kind) vs `r_t` on joint sessions | 30 (min 20), 90 (min 60) | series × ticker | Exists. For monthly series use **release-day returns only** or mark `corr_basis = "release"` (open question) |
| 9 | `effect` | `corr_90d × z_1m` | — | 3, 8 | Exists |
| 10 | `direction`, `strength` | direction = `tailwind` if effect > 0, `headwind` if < 0; strength 1–3 by \|effect\| ≥ 0.25 / 0.75 / 1.5 | — | 9 | **New** (bars in `desktop-signals.png`) |
| 11 | `net_pressure` | `tanh(Σ_drivers effect / 3)` per (ticker, date), null drivers skipped | — | 9 | Exists; moves to its own pressure table |
| 12 | `net_pressure_1m_ago`, `pressure_delta_1m` | value 21 sessions back; difference | 21 | 11 | **New** (G7) |
| 13 | `biggest_tailwind`, `biggest_headwind` | argmax / argmin of effect | — | 9 | **New** |
| 14 | `corr_drift` | `corr_30d − corr_90d`; `drift_flag` if \|drift\| ≥ 0.3 | — | 8 | **New** (#23) |
| 15 | Regime chips | rule table per theme, from series metrics: Rates (DGS2 `chg_1m`), Curve (T10Y2Y sign/`chg_1m` with DGS2/DGS10: bull/bear steepening/flattening), Inflation (CPI_YOY `chg_3m`: sticky/cooling/heating), Volatility (VIXCLS state), Dollar (DTWEXBGS state), Trade tension / Geo tone (H3 `events_daily` counts vs 90-day mean) | per rule | series, events | **New, phase 4** (thresholds are an open question) |
| 16 | Sparkline history | last 252 `value` per series, last 252 `net_pressure` per ticker | 252 | 1, 11 | **New** (G7) |

`PX:<T>` rows stay as they are (#48 contract): `trend_state`, `days_in_state`, `since`, `from_start`, `vs_ma20`, `close`, `ma20`, `ma50`.

---

## 3. Data services

### 3.1 Job changes

**trend-metrics (TREND)**

Refactor `trend_metrics.py` into three pure stages, all testable without AWS:
1. `series_metrics(series_id, frame, kind)` produces rows keyed **(series_id, date)** on the series' own calendar. It computes calculations 1–7 and 16. Release series are indexed by **release date** (see M1 below).
2. `pair_metrics(ticker_px, series_metrics)` as-of-joins series onto the ticker's sessions and computes calculations 8–10 and 14 only.
3. `pressure(pair_rows)` computes calculations 11–13 per (ticker, date).

Other changes:
- Keep `ticker_metrics()` as a thin wrapper that returns the current `OUTPUT_COLUMNS` shape, so `latest/<T>.json` stays backward compatible.
- Add `UNITS` (`%`, `index`, `usd`, `level`) and `LABELS` next to `DRIVERS`. The UI `aliases` map then moves server-side as `label`.

**New daily macro collector (`macro-daily`, job id `D1`)** (fixes G1)
- FRED `series/observations` for the 13 FRED ids in `DRIVERS`. Key `fred` (already in SSM).
- Schedule `cron(0 7 ? * MON-FRI *)` ET on the federal calendar, matching `status_feed.JOBS["D1"]`.
- Incremental `observation_start = last_obs − 10d`, which also picks up revisions. First run backfills 5 years.
- Writes `curated/macro_daily/source=fred/series_id=<S>/macro.parquet`, upserted with `lake.upsert_ranked` on `(series_id, obs_date)`.
- FRED's free limit is 120 req/min. 13 calls per run.
- Columns: `series_id, obs_date, value, available_date (= obs_date + 1 business day for daily FRED), source, ingested_at`.

**release-day (M1)** (fixes G2–G4)
- Write full history (not just the latest value) to `curated/macro_daily/source=releases/series_id=<S>/macro.parquet`.
- Derive the ids trend expects: `CPI_YOY` (from `CUSR0000SA0`), `CORE_CPI_YOY` (from `CUSR0000SA0L1E`), `PCE_YOY` (`PCE`), and `CORE_PCE_YOY` (`CORE_PCE`, added to `DRIVERS`). YoY = `idx_t / idx_{t−12} − 1` in %.
- Set `available_date = release_ts` date. Trend joins on `available_date`, not `obs_date`, which removes the look-ahead.
- Backfill 5 years once from the BLS/BEA history endpoints (BLS v2 allows 20 years per request with the `bls` key).

**Triggers** (fixes G9)
- trend-metrics: add `job:D1`.
- Add `job:BACKFILL` **only for runs that wrote rows**. Two parts:
  - `backfill` adds `rows_written` / `batches` to the `Job Finished` detail through `emit_job_finished(detail=...)`.
  - The jobs module supports an optional numeric filter, e.g. trigger syntax `job:BACKFILL?batches>0`, rendered as `detail.batches = [{"numeric": [">", 0]}]`.
- Apply the same filter to dashboard-build's existing `job:BACKFILL` to stop the 15-minute idle rebuilds.

**dashboard-build:** read the new shared series file (3.3) and bump the schema.

### 3.2 Curated and serving layout

| Path | Writer | Key / partition | Schema |
|---|---|---|---|
| `curated/macro_daily/source=fred/series_id=<S>/macro.parquet` | macro-daily (D1) | (series_id, obs_date) | `series_id, obs_date, value, available_date, source, ingested_at` |
| `curated/macro_daily/source=releases/series_id=<S>/macro.parquet` | release-day (M1) | (series_id, obs_date) | same, plus `release_ts` |
| `curated/macro_daily/date=<D>/macro.parquet` (legacy) | M1 today | — | Read for one release cycle, then delete via a one-off script |
| `serving/trend_metrics/series/series_id=<S>/metrics.parquet` | TREND | (series_id, date) | `series_id, date, value, units, chg_1w, chg_1m, chg_3m, chg_1m_disp, z_1w, z_1m, z_3m, range_pct_1y, ma20, ma50, vs_ma20, trend_state, z_state, days_in_state, since` |
| `serving/trend_metrics/ticker=<T>/trend_metrics.parquet` | TREND (exists) | (series_id, ticker, date) | Current columns plus `direction, strength, corr_drift, drift_flag` |
| `serving/trend_metrics/ticker=<T>/pressure.parquet` | TREND | (ticker, date) | `ticker, date, net_pressure, sum_effect, n_drivers` |
| `serving/trend_metrics/latest/<T>.json` | TREND (exists) | one per ticker | `{ticker, date, rows:[…driver rows + PX:<T>…], pressure:{net, net_1m_ago, delta_1m, biggest_tailwind, biggest_headwind, n_drivers}, pressure_history:[{date, net}] (252)}` |
| `serving/trend_metrics/series/latest.json` | TREND | one file | `{as_of, series:{<S>:{label, units, kind, latest:{…series fields…}, history:[{date, value}] (252)}}, regimes:[…] (phase 4)}` |

Driver rows in `latest/<T>.json` keep every existing field name. Additions are only additive, so the current `renderDrivers` and the trend pill keep working.

### 3.3 dashboard_build integration and `schema_version`

- `SCHEMA_VERSION` goes from **2 to 3** (additive):
  - `tickers[T].trend` = the latest doc, including the new `pressure` and `pressure_history`;
  - new top-level `macro = serving/trend_metrics/series/latest.json` (shared, not repeated per ticker).
- `build_snapshot(..., macro=None)`: absent input means `macro: null`. Never raise. This respects the known prefs-api 500-on-missing-file issue.
- Size budget: about 23 series × 252 points ≈ 6k numbers shared, plus 252 pressure points per ticker. Round to 4 significant digits. Target under 400 KB gzipped for 25 tickers, asserted in a test.
- The web app checks `schema_version >= 3` before reading `macro`, and falls back to today's behaviour otherwise.

### 3.4 Backfill, recompute, idempotency, performance and cost

- **Recompute strategy:** full deterministic recompute on every run, as today. Inputs are small (5 years × about 35 series plus tickers), and polars does this in seconds. That avoids incremental state bugs.
- **Idempotency:** same inputs give byte-identical outputs (sorted columns, fixed rounding). Re-running after a failure is safe. Objects are overwritten whole, never appended.
- **Concurrency:** set reserved concurrency **1** for trend-metrics (per-job override in `modules/jobs`; today `reserved_concurrent_executions = var.reserved_concurrency` applies to all jobs), so overlapping D4 and D1 triggers serialize. EventBridge retries throttled async invokes.
- **One-time recompute:**
  1. after the D1 and M1 backfills, invoke `invdash-trend-metrics` once;
  2. `dashboard-build` follows automatically via `job:TREND`.
- **Performance:**
  - Read macro once.
  - Compute series metrics once (not per ticker), which removes the N × series duplication from G6.
  - Pair metrics are O(tickers × series × days).
  - Keep 2048 MB / 600 s. Expect under 60 s at 25 tickers.
  - Emit metrics `series_count`, `tickers`, `duration_ms`, `null_effect_rows`.
- **Cost:**
  - Runs per weekday: D1, D4, RECONCILE, plus about 1 M1, plus filtered BACKFILL, so roughly 4–6.
  - Each run is about 30 s × 2 GB, which is negligible.
  - S3 PUTs are about 2 × tickers + series per run.
  - The BACKFILL filter also removes about 96 idle dashboard-build runs a day.

### 3.5 Tests (`services/data-jobs/tests/`)

- **`test_trend_metrics.py` (extend):**
  - series metrics on the series' own calendar: SPCX with 80 sessions still gets non-null DGS10 z (G6);
  - 20/50 driver state equals the `PX` rule on the same data;
  - zero variance gives null z; a flat range gives null `range_pct`;
  - level vs pct changes, plus bp display for `%` units;
  - `available_date` join: a CPI value is not visible before its release date (look-ahead regression);
  - `direction`/`strength` thresholds;
  - `pressure_delta_1m`;
  - `corr_drift`;
  - byte-identical rerun;
  - empty macro still produces ETF and PX rows (keep the existing test).
- **`test_macro_daily.py` (new):** FRED payload parsing (including `"."` missing values), incremental window, upsert dedupe, revision overwrite, federal-holiday skip, emits `job="D1"`.
- **`test_release_day.py` (extend):** YoY derivation, the id map to `DRIVERS`, history retained, `available_date`.
- **`test_dashboard_build.py` (extend):** schema v3 contract (JSON-schema fixture at `services/data-jobs/tests/fixtures/dashboard.v3.schema.json`), `macro: null` when missing, size budget.
- **Jobs-module test (terraform):** `terraform validate` plus a plan check that the BACKFILL rule carries the numeric filter.
- **JS (`apps/web/*.test.js`):** v2/v3 compatibility in a small `trend-model.js` helper (pure functions: pick top drivers, direction labels, bp formatting, drift flags).

---

## 4. UI (consumers; panels are built in the sibling issues)

| Panel (issue) | Fields consumed | Notes |
|---|---|---|
| Trend pill under price (#39, #48, live) | `PX:<T>` row | No change. |
| Net macro pressure (#18) | `trend.pressure.net`, `delta_1m`, `biggest_tailwind/headwind`, `pressure_history` | Label: Tailwind > 0.15, Headwind < −0.15, else Neutral. The bar runs −1…1. |
| Top drivers (#18; replaces `renderDrivers`) | driver rows: `label`, `value`, `units`, `trend_state`, `days_in_state`, `chg_1m_disp`, `effect`, `direction`, `strength` | Sorted by \|effect\|, top 5, matching `desktop-signals.png`. |
| Regime chips (#18) | `macro.regimes[]` | Phase 4. |
| Macro & theme panels (#20) | `macro.series[S].latest` and `.history` | Sparklines, range percentile bar, trend state. |
| All driver trends drawer (#23) | all driver rows | Sortable by effect, z_1m, corr_90d, days_in_state. |
| Correlation drift drawer (#23) | `corr_30d`, `corr_90d`, `corr_drift`, `drift_flag` | |
| Under-chart pressure lane (#17) | `pressure_history` aligned to `price_history` dates | |
| Mobile glance (#25) | `pressure.net`, top 3 drivers | |

**States**
- Loading: the existing `session.dashboardState === "loading"` pattern (#40).
- Error: "could not be loaded" with **Try again**.
- Empty, split into three cases:
  - (a) `schema_version < 3` or `trend` missing: "Driver trends appear after the next market-close run";
  - (b) a driver with null `z_1m`: show "building history (n/126 sessions)";
  - (c) zero drivers but a `PX` row: show the pill only.
- Never show `NaN`. Format through `isNumericValue`.

**Accessibility**
- Tailwind/headwind must not rely on colour alone. Use the word plus arrow glyphs (▲▼) and the strength-bar count.
- `aria-label` sentences, e.g. "2-year yield, downtrend for 50 days, tailwind, strength 3 of 3".
- The pressure bar is `role="meter"` with `aria-valuemin=-1`, `aria-valuemax=1` and `aria-valuenow`.
- Sparklines get `aria-hidden` plus a text summary.

**Themes (#31):** colours come from tokens only (`--up`, `--down`, `--heat`, `--series-1…6`). Strength bars and heat chips must meet the contrast notes in `docs/design-roadmap/themes/contrast.md`.

**Mobile:** at 390 px, drivers stack as name/state on line 1 and change/direction on line 2, with no horizontal scroll. Sparklines are capped at 63 points on mobile.

---

## 5. Infrastructure

**Terraform (`infra/terraform/variables.tf` `var.jobs`, `modules/jobs`)**

- **trend-metrics:**
  - `triggers = ["job:D4", "job:M1", "job:RECONCILE", "job:D1", "job:BACKFILL?batches>0"]`;
  - `read_prefixes` unchanged (`curated/prices_daily/`, `curated/macro_daily/` already cover the new `source=` subfolders);
  - `write_prefixes = ["serving/trend_metrics/"]`, unchanged because it covers `series/`;
  - a new per-job `reserved_concurrency = 1`.
- **New `macro-daily`:**

  ```hcl
  handler        = "macro_daily.handler"
  schedule       = "cron(0 7 ? * MON-FRI *)"
  api_keys       = ["fred"]
  read_prefixes  = ["curated/macro_daily/source=fred/"]
  write_prefixes = ["raw/fred/", "curated/macro_daily/source=fred/"]
  memory         = 512
  timeout        = 300
  ```

  This gives per-job folder isolation from M1.
- **release-day:** narrow `write_prefixes` from `curated/macro_daily/` to `curated/macro_daily/source=releases/`. Keep read access to the legacy path for one cycle.
- **dashboard-build:** add the read prefix `serving/trend_metrics/series/` and change the trigger to `job:BACKFILL?batches>0`.
- **`modules/jobs`:**
  - parse the optional `?field>N` suffix into an EventBridge numeric filter in `aws_cloudwatch_event_rule.trigger`;
  - add an optional per-job `reserved_concurrency` (default `var.reserved_concurrency`).
- **`http_client.ALLOWED_HOSTS`** already contains `api.stlouisfed.org`.

**Admin vs CI apply**
- None of the above touches `modules/workload_boundary`, `modules/github_deploy`, the deploy role trust or `iam-for-this-stack`.
- The new role `invdash-job-macro-daily` is a bounded `invdash-*` role that CI may create.
- S3, Lambda and EventBridge actions are inside the boundary.
- **So CI can apply this plan.** If a later phase adds a new service (for example SQS for debouncing) or a new `iam:PassRole` target, that change to the boundary or `iam-for-this-stack` is **admin-only**: CI is explicitly denied changing the boundary and the deploy role (`docs/operations.md`, "Admin-only IAM on the deploy role"). Ship that as a separate PR, applied from an AdministratorAccess workstation first.

**Caveats**
- **`jobs_image_uri`:** `module.jobs` creates nothing when it is empty, so a full apply with an empty URI **destroys every job Lambda, schedule and trigger**. Never run a local `terraform apply` without the current image URI. Let the deploy workflow build and push the image and pass it in.
- **`sec_user_agent`:** it must stay in the `TERRAFORM_TFVARS` secret, otherwise an apply resets `SEC_USER_AGENT` to `""` and H3 falls back to the placeholder User-Agent. This doesn't affect trend directly, but every deploy for this plan touches the jobs module.
- **SSO:** operators use `AWS_PROFILE=invdash-admin`. Run `aws sso login` first.

---

## 6. Security

- **Least privilege:**
  - trend-metrics keeps no API keys and only `serving/trend_metrics/` write access;
  - macro-daily gets only `fred` and its own `source=fred/` prefix;
  - M1 is narrowed to `source=releases/`.
  - Each role carries `invdash-workload-boundary`.
- **No secrets:** the FRED key is read only through `app/api_keys.api_key("fred")` (SSM SecureString, about 5-minute cache). It is never logged, never written to raw payloads (strip `api_key` from stored request URLs), and never put in event details.
- **Data validation:**
  - FRED values may be `"."`; parse them to null.
  - Reject non-finite numbers.
  - Clamp `range_pct` to 0–100, correlation to −1…1 and `net_pressure` to −1…1. Values outside the bounds are logged and nulled.
  - Validate `series_id` against `DRIVERS` (an allow-list).
  - dashboard-build validates against the v3 JSON schema in tests.
- **CSP and XSS:**
  - Site CSP (`modules/site`) is `script-src 'self'; style-src 'self'; object-src 'none'; frame-ancestors 'none'`. Don't loosen it. No inline styles or scripts for sparklines (use SVG elements created with DOM APIs).
  - Render every served string (labels, series ids, regime text) with `textContent` / `document.createTextNode` via the existing `node()` helper. Never use `innerHTML`.
  - Numbers go through formatters.
- **Threat notes:**
  - A poisoned upstream value (FRED or BLS outage returning garbage) can swing net pressure. Mitigations: bounds checks, a per-series max daily jump check that flags rather than drops, and `n_drivers` exposed so the UI can show "based on N drivers".
  - Look-ahead (G4) is a correctness risk, not a security one, but it would mislead investors. It is covered by a regression test.
  - Broad CI PowerUser rights remain the main residual risk (see `docs/operations.md`). Branch protection and required reviewers apply.
  - Metrics are informational, not advice. The UI keeps the "design-demo vs live" distinction (#21).

---

## 7. Documentation

**Wiki**
- [Data collectors](Data-collectors):
  - add `macro-daily` (D1) to the job table;
  - note the M1 id/YoY change;
  - update trend-metrics triggers;
  - remove "D1 unbuilt" from known gaps;
  - add the BACKFILL filter.
- [Dashboard features](Dashboard-features): update "Trend metrics the design expects from the backend" to "delivered" with a link to the schema.
- New section on this page, or a new page **Trend metrics schema**: the field dictionary from §2 and §3.2 for frontend issues #17–#23 (#26 acceptance criterion).

**Repo**
- `docs/operations.md`: the jobs table (macro-daily, trend triggers), recompute and backfill commands, the BACKFILL filter.
- `docs/architecture-infrastructure.md`: the data-flow diagram.
- Module docstrings in `trend_metrics.py`, `macro_daily.py` and `release_day.py`.
- `services/data-jobs/tests/fixtures/dashboard.v3.schema.json` is the contract.
- `status_feed.JOBS["D1"]` display name stays "Morning macro & calendars".

---

## 8. Data flow

```mermaid
flowchart LR
  subgraph Sources
    FRED[FRED API<br/>key: fred]
    BLS[BLS / BEA / Census<br/>keys: bls, bea, census]
    ALP[Alpaca daily bars]
    YF[Yahoo backfill]
  end
  FRED --> D1[macro-daily D1<br/>07:00 ET]
  BLS --> M1[release-day M1<br/>release days 08:35 ET]
  ALP --> D4[daily-prices D4<br/>16:45 ET]
  YF --> BF[backfill]
  D1 --> MF[(curated/macro_daily/<br/>source=fred/)]
  M1 --> MR[(curated/macro_daily/<br/>source=releases/<br/>YoY + available_date)]
  D4 --> PX[(curated/prices_daily/)]
  BF --> PX
  RC[price-reconcile] --> PX
  D1 -. job:D1 .-> TM
  M1 -. job:M1 .-> TM
  D4 -. job:D4 .-> TM
  RC -. job:RECONCILE .-> TM
  BF -. "job:BACKFILL (batches>0)" .-> TM
  MF --> TM[trend-metrics TREND<br/>series → pair → pressure]
  MR --> TM
  PX --> TM
  TM --> S1[(serving/trend_metrics/series/)]
  TM --> S2[(serving/trend_metrics/ticker=T/)]
  TM --> S3[(serving/trend_metrics/latest/T.json)]
  TM -. job:TREND .-> DB[dashboard-build<br/>schema_version 3]
  S1 --> DB
  S3 --> DB
  DB --> DJ[(serving/dashboard.json)]
  DJ --> API[prefs-api GET /dashboard]
  API --> UI[apps/web: pill, pressure, drivers,<br/>macro panels, drawers, mobile]
```

---

## 9. Rollout: phased PRs

| Phase | PR | Contents | Acceptance criteria |
|---|---|---|---|
| 1 | **PR-A: Daily macro inputs (D1)** | `functions/macro_daily/`, `var.jobs.macro-daily`, tests, trend trigger `job:D1` | After the 5-year backfill, `curated/macro_daily/source=fred/` has 13 series. The D1 row in Data freshness is `ok`. `latest/TSLA.json` contains DGS10/VIXCLS rows with non-null z and effect. |
| 1 | **PR-B: M1 release series fix** | YoY ids, full history, `available_date`, `source=releases/` path, narrowed write prefix, legacy read for one cycle | `CPI_YOY` / `CORE_CPI_YOY` / `PCE_YOY` / `CORE_PCE_YOY` appear in trend rows. The look-ahead regression test passes. |
| 2 | **PR-C: trend_metrics refactor to (series_id, date)** | series → pair → pressure stages; driver 20/50 `trend_state` (+`z_state`); `units`, `label`, `chg_1m_disp`, `direction`, `strength`, `corr_drift`; pressure block and history; `series/latest.json`; byte-identical rerun | All §3.5 tests pass. SPCX gets non-null series z. Existing `latest/<T>.json` fields are unchanged. |
| 2 | **PR-D: Triggers and concurrency** | `modules/jobs` numeric-filter trigger syntax and per-job reserved concurrency; `backfill` emits `batches`; trend `job:BACKFILL?batches>0`; same filter on dashboard-build | Idle backfill no longer starts dashboard-build. Adding a ticker produces its `latest/<T>.json` within about 20 minutes of the backfill batches landing. |
| 3 | **PR-E: dashboard_build schema v3** | `macro` block, `trend.pressure`, size budget, JSON-schema fixture, read prefix `serving/trend_metrics/series/` | `schema_version: 3`. v2 clients are unaffected. Under 400 KB gzipped at 25 tickers. Missing input gives `null`, not a 500. |
| 3 | **PR-F: Schema docs** | Trend metrics schema wiki section; `operations.md`; Data collectors and Dashboard features updates | #26 "Document schema" box checked. |
| 4 | **PR-G: Regimes (optional)** | Rule table and `macro.regimes[]`, using H3 `events_daily` for trade/geo | Chips reproducible from fixtures. Thresholds signed off. |
| 4 | **PR-H: Minimal UI hookup** | `trend-model.js` helpers; upgrade `renderDrivers` to the design row (state, days, bp change, direction bars); net pressure header | Matches `desktop-signals.png` structure with live data. Passes the accessibility checks in §4. The full panels remain in #17–#23. |

Order: A and B can run in parallel, then C, then D, then E and F, then G and H. Close #26 when **A–F** are merged and the one-time recompute has run.

### Risks
- **FRED/BLS rate limits or outages** delay D1/M1. Mitigation: incremental windows, retry with backoff, and `partial` status in status-feed.
- **Changing the driver `trend_state` rule** alters current UI semantics. Mitigation: keep `z_state`, announce it in the PR, and update the UI copy.
- **Monthly-series correlation** on daily diffs is mostly zeros, so it is unstable. Mitigation: release-day basis or a minimum count of non-zero samples.
- **Payload growth** in `dashboard.json`. Mitigation: shared `macro` block, rounding, a size test.
- **A deploy without `jobs_image_uri`** would destroy the jobs. The workflow guard already exists; never run a local full apply.
- **SPCX's short price history** keeps correlation null for about 90 sessions. The UI shows "building history".

### Open questions
1. **Driver trend rule:** switch `trend_state` for drivers to the design's 20/50-DMA rule (keeping `z_state`), or keep z-based for drivers and only use 20/50 for prices?
2. **Correlation basis for monthly release series:** daily as-of diffs, release-day returns only, or exclude monthly series from `corr`/`effect`?
3. **Which job id for daily FRED macro:** reuse `D1` (Morning macro & calendars, 07:00) as proposed, or split rates into `D3` (09:15, overnight rates EFFR/SOFR) and FRED into `D1`?
4. **Correlation targets:** the design says "with TSLA and SPCX". Is per-watchlist-ticker correlation (current behaviour) acceptable, or should TSLA/SPCX columns also be served for every series?
5. **Regime chip thresholds** (rates easing, curve bull steepening, inflation sticky, trade tension elevated): who signs off, and should they live in config instead of code?
6. **Direction/strength thresholds** for the tailwind/headwind bars (0.25 / 0.75 / 1.5 proposed).
7. **Retention:** keep the full history Parquet per ticker forever, or cap at 5 years like `MAX_PRICE_ROWS = 1260`?
8. **Debounce:** if more triggers are added later (H1 intraday?), is an SQS debounce worth the admin-only boundary change?
