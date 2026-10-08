# Data collectors

How the investor-dashboard data jobs collect, store and publish data. Sources: `services/data-jobs/`, `infra/terraform/variables.tf` (`var.jobs`, `var.api_keys`), `services/data-jobs/src/app/status_feed.py`, `docs/operations.md`, and issue [#41](https://github.com/ram290476/investor-dashboard/issues/41).

Credentials: see **[Data collectors API keys](Data-collectors-API-keys)**. This page lists SSM key *names* only and never their values.

## 1. Overview

- **Runtime:** every job is a container-image Lambda named `invdash-<job>`, built from `services/data-jobs`. Handlers live in `src/functions/<name>/`. Terraform `var.jobs` gives each job its handler, schedule, triggers, memory/timeout, `read_prefixes`/`write_prefixes`, `api_keys` and `reads_prefs`. The jobs module (`infra/terraform/modules/jobs`) turns these into Lambdas, IAM and EventBridge rules.
- **Schedules:** EventBridge Scheduler cron expressions in `America/New_York`. Jobs check the NYSE / US federal calendars and skip holidays.
- **Triggers:** event-driven jobs subscribe to `job:<ID>` patterns on the default bus. `ticker-added` (from prefs-api) starts the backfill.
- **`job_handler(job_id)`** (`src/app/observability.py`) wraps each handler. It:
  - sets correlation ids (`run_id = <JOB>-<UTC ts>-<hex>`), X-Ray annotations and metric flushing;
  - records one run per source through the `source_run("DS-xx")` bulkhead (a failure is recorded and the job moves on to the next source);
  - writes ingestion_runs records;
  - publishes a **`Job Finished`** event with `{job, run_id, outcome, failed_sources}`.
- **status-feed** (trigger `job:*`) merges each event into `serving/status.json` with conditional writes (If-Match ETag). `JOBS` in `status_feed.py` lists 16 job ids with display names, planned crons and calendars. A job that has never reported shows `status: never_run` and `last_run: null`.
- **Data freshness panel** (`apps/web/app.js` → `renderStatus()`) shows one row per `status.jobs[]` entry and `formatTime(job.last_run)`. A null `last_run` displays as **"not yet collected"**.

```mermaid
flowchart LR
  S[EventBridge Scheduler<br/>ET crons] --> C[Collector Lambdas<br/>invdash-*]
  P[prefs-api<br/>ticker-added] --> B[invdash-backfill]
  C -->|api_key from SSM<br/>/invdash/api-keys/*| K[(SSM SecureString)]
  C --> R[(raw/)]
  C --> CU[(curated/ Parquet)]
  B --> CU
  C -- Job Finished --> EB{{default event bus}}
  B -- Job Finished --> EB
  EB -->|job:D4, M1, RECONCILE| T[trend-metrics]
  T --> SV1[(serving/trend_metrics/)]
  T -- Job Finished --> EB
  EB -->|job:D4, TREND, Q1, SHORT,<br/>OPTIONS, BACKFILL, RECONCILE| D[dashboard-build]
  EB -->|job:*| SF[status-feed]
  SF --> ST[(serving/status.json)]
  D --> DJ[(serving/dashboard.json)]
  ST --> D
  DJ --> W[Web app / Data freshness panel]
  ST --> W
```

## 2. Storage: the data lake

Bucket **`invdash-lake-308639168050`** (us-west-1). SSE-KMS with the project data key is the bucket default. Helpers are in `src/app/lake.py`.

| Layer | Format | Contents |
|---|---|---|
| `raw/` | Untouched provider JSON | Payloads as received, so curated data can be rebuilt. |
| `curated/` | Typed **Parquet (zstd)**, Hive-style partitions | e.g. `curated/prices_daily/ticker=<T>/year=<YYYY>/prices.parquet`, `curated/short_interest/settlement_date=<D>/short_interest.parquet`, `curated/fundamentals_quarterly/`, `curated/options_daily/`, `curated/macro_daily/`. Shared yearly price partitions use **conditional read-merge-write** (`upsert_parquet` / `upsert_prices`, If-Match retries). For the same ticker and date, D4/Alpaca `DS-02` rows win over Yahoo backfill `DS-05` rows. State files such as `_backfill/state.json` and `_state.json` sit next to the data. |
| `serving/` | Compact JSON read by the site and API | `serving/dashboard.json` (snapshot from dashboard-build, `schema_version` 1), `serving/status.json` (status-feed), `serving/trend_metrics/latest/<T>.json`, `serving/fundamentals_quarterly.json`. |

- **ingestion_runs:** one row per source run (`job`, `run_id`, source, outcome, rows, duration), written to `curated/ingestion_runs/year=<Y>/month=<M>/<run_id>.parquet`.
- **Least privilege:** each job's IAM role can only write its `write_prefixes` and read its `read_prefixes`. `bucket` and `bucket/*` are granted separately.
- **Per-job folder isolation:** a job writes only under its own keys, so concurrent jobs never overwrite each other. The exceptions are the shared price partitions and `status.json`, both of which use conditional writes.
- **Legacy layouts:** `date=<D>/daily.parquet` and `batch_start=/batch_end=` price objects are still read and deduped. `scripts/compact_price_partitions.py` folds them into the yearly objects.

## 3. Existing jobs

All schedules are ET (`America/New_York`) unless noted. The SSM names are under `/invdash/api-keys/`.

| Job ID | Lambda | Schedule / trigger | Sources | SSM keys | Writes | Notes |
|---|---|---|---|---|---|---|
| BACKFILL | `invdash-backfill` | `rate(15 minutes)` + `ticker-added` | DS-05 Yahoo chart (5y daily) | — | `curated/prices_daily/` | Resumable checkpoint `curated/prices_daily/_backfill/state.json`. |
| D4 | `invdash-daily-prices` | `cron(45 16 ? * MON-FRI *)` | DS-02 Alpaca daily bars (raw/split/all adj., last 7 days) | `alpaca-key-id`, `alpaca-secret-key` | `curated/prices_daily/` | Skips NYSE holidays. |
| OPTIONS | `invdash-options-daily` | `cron(50 16 ? * MON-FRI *)` | Alpaca options snapshots, indicative feed (put/call, IV30) | `alpaca-key-id`, `alpaca-secret-key` | `curated/options_daily/` | Does nothing until `enable_options_daily = true`. |
| SHORT | `invdash-short-interest` | `cron(30 18 ? * MON-FRI *)` | DS-91 FINRA consolidated short interest | `finra-client-id`, `finra-client-secret` | `curated/short_interest/` | Writes only new settlement dates (twice a month). |
| Q1 | `invdash-q1-fundamentals` | `cron(30 8 ? * MON *)` | `manual/fundamentals/` | — | `curated/fundamentals_quarterly/`, `serving/fundamentals_quarterly.json` | Weekly safety net. |
| TREND | `invdash-trend-metrics` | `job:D4`, `job:M1`, `job:RECONCILE` | `curated/prices_daily/`, `curated/macro_daily/` | — | `serving/trend_metrics/` | Feeds the Macro drivers panel. |
| RECONCILE | `invdash-price-reconcile` | `cron(15 19 ? * MON-FRI *)` | Yahoo splits/dividends | — | `curated/prices_daily/` | Rewrites adjusted history when a corporate action appears. |
| — | `invdash-dashboard-build` | `job:D4, TREND, Q1, SHORT, OPTIONS, BACKFILL, RECONCILE` | prices, trend, fundamentals, status | — | `serving/dashboard.json` | Builds the site snapshot. |
| — | `invdash-status-feed` | `job:*` | Job Finished events | — | `serving/status.json` | Data freshness feed. |
| — | key-rotation checker (`key_rotation_check`) | `cron(0 8 * * ? *)` **America/Los_Angeles** | SSM parameter metadata and `RotationDays` tags (never values) | reads metadata of all keys | — | Emails the security topic at 14/7/3/1/0 days before due, every day when overdue, and on Mondays when a key still holds the placeholder. |

The prefs-api Lambda serves user preferences (DynamoDB) and emits `ticker-added`.

## 4. Planned collectors (issue [#41](https://github.com/ram290476/investor-dashboard/issues/41))

These ids are in `status_feed.JOBS`, but no Lambda or terraform job exists for them yet, so the panel shows "not yet collected". Full design: issue #41.

| ID | Display name | Planned cron (ET) | Sources (SSM keys) | Storage | Aggregation → serving |
|---|---|---|---|---|---|
| H1 | Market prices | `5 10-16 * * 1-5` (early close stops at 13:05) | Alpaca 1-hour bars (`alpaca-key-id`, `alpaca-secret-key`); Finnhub (`finnhub`) and Alpha Vantage (`alpha-vantage`) as backups | `raw/alpaca_bars_1h/`, `curated/prices_hourly/ticker=/year=/` | Dedupe on (ticker, ts); intraday last, change % and session high/low → `tickers[T].intraday` |
| H2 | News & sentiment | `15 * * * 1-5` | Finnhub company-news (`finnhub`), Alpha Vantage NEWS_SENTIMENT (`alpha-vantage`, ≤16 calls/day), Massive (`massive`), Google News and SNAPI RSS | `raw/news/`, `curated/news_articles/date=/`, `curated/news_daily/` | URL-hash dedupe, −1…1 sentiment score, daily and 7-day rollups → `tickers[T].news` |
| H3 | Regulatory & company feeds | `25 6-22 * * 1-5` | SEC EDGAR submissions (no key; needs `sec_user_agent`), Federal Register, Fed RSS, White House, OFAC, Launch Library 2; FCC (`api-data-gov`) optional | `raw/edgar/`, `curated/filings/ticker=/year=/`, `curated/events/date=/` | Accession dedupe; 8-K item and Form 4 classification; net insider flow over 30 days → `tickers[T].filings`, `events` |
| D5 | Government contracts | `45 17 * * 1-5` | USAspending (no key), SAM.gov awards and opportunities (`sam-gov`), DoD announcements, NASA RSS | `raw/contracts/`, `curated/contracts/fiscal_year=/`, `curated/contracts_rollup/` | Upsert on award_id with mods summed; obligated $ by ticker × agency × quarter and TTM → `tickers[T].contracts` |
| M1 | Release-day data | event-driven (08:35 on release days) | BLS (`bls`), BEA (`bea`), Census (`census`), FRED release dates (`fred`), Cleveland Fed nowcast | `raw/releases/`, `curated/releases/series=/year=/`, `curated/macro_daily/` | Surprise = actual − nowcast; revisions tracked → triggers trend-metrics, plus `releases` in serving |

Each new collector uses `@job_handler("<ID>")`, a new `var.jobs` entry, its own `write_prefixes`, and a `dashboard-build` trigger and read prefix. Suggested build order: stopgap "not set up yet" label → **H1** → H3 → D5 → H2 → M1. M1 also needs a release calendar, and D1 (Morning macro & calendars) is unbuilt too.

## 5. Operations

All commands assume `export AWS_PROFILE=invdash-admin AWS_REGION=us-west-1`. If the SSO session has expired, run `aws sso login --profile invdash-admin` first.

**Manually invoke a job**
```sh
aws lambda invoke --function-name invdash-daily-prices --payload '{}' /tmp/daily-prices.json && cat /tmp/daily-prices.json
aws logs tail /aws/lambda/invdash-daily-prices --since 1h
```
A manual run emits Job Finished just like a scheduled one, so status-feed and the downstream jobs (trend-metrics, dashboard-build) also run.

**Backfill** (base tickers plus ETF proxies from `universe.py`):
```sh
aws lambda invoke --function-name invdash-backfill --cli-binary-format raw-in-base64-out \
  --payload '{"tickers":["TSLA","SPCX","SPY","DIA","QQQ","IWM","XLY","ITA","SMH"]}' /tmp/backfill-result.json
aws s3 cp s3://invdash-lake-308639168050/curated/prices_daily/_backfill/state.json -
aws logs tail /aws/lambda/invdash-backfill --follow
```
The backfill is safe to re-run because it resumes from the checkpoint. Changing `backfill_years` while a load is active is rejected.

**Rotating a key**
```sh
AWS_PROFILE=invdash-admin infra/terraform/scripts/rotate-key.sh sam-gov
```
- The script reads the value silently and sends it on stdin, so it never appears in shell history or the process list. It writes `/invdash/api-keys/<name>` as a SecureString with the data KMS key. An unknown name lists the valid names.
- The parameter's last-modified date counts as "last rotated". The `api-key-changed` alert emails the security topic.
- **Caching:** Lambdas cache keys for about **5 minutes** (`app/api_keys.py`). Wait about 5 minutes after rotating before re-invoking, or the old value may still be used.
- Provider rules: `sam-gov` expires every 90 days, `bls` must be renewed yearly, and Alpaca keys should be rotated every 180 days. See [Data collectors API keys](Data-collectors-API-keys).

**Alerts and monitoring**
- SNS ops and security topics in the primary region, plus the CloudFront alarm topic in us-east-1.
- CloudWatch alarms and dashboards from the Terraform outputs.
- After two retries, a failed Lambda goes to its dead-letter queue.
- The key-rotation checker sends reminder emails.
- Logs are structured Powertools JSON lines. Filter on `job`, `run_id` and `event: job_run`.

## 6. Known gaps

- **Short interest isn't in serving.** `short-interest` writes `curated/short_interest/`, but `dashboard-build` doesn't read that prefix, so `dashboard.json` has no short interest. Fix: add the read prefix and a `tickers[T].short_interest` field.
- **SPCX pre-listing backfill shows partial.** Yahoo has no history for SPCX before it listed, so that ticker's backfill and reconcile sources report a failure and the run is marked `partial` (amber dot) even though nothing is broken.
- **Short-interest error masking.** `source_run` swallows exceptions as a bulkhead. If the FINRA token or query fails, `new_dates` is never assigned, and the following `if new_dates:` raises an `UnboundLocalError` that hides the real FINRA error in logs and status. Fix: initialise `new_dates = set()` before the `with` block.
- **prefs-api returns 500 when a serving file is missing.** It should treat a missing serving object as empty/unavailable. New serving fields must be optional.
- **`sec_user_agent` must be set.** It defaults to `""`, which makes `http_client` fall back to a placeholder User-Agent. SEC requires a real contact (`investor-dashboard <contact email>` in tfvars and the `TERRAFORM_TFVARS` secret) before H3 ships.
- **SAM.gov limits.** The basic `sam-gov` key allows 10 calls a day and expires every 90 days. D5 must budget about 3 calls per run and report `partial` (not crash) when the key has expired.
- **Planned jobs look broken.** H1/H2/H3/D5/M1 (and D1, D2, D3, W1) appear as "not yet collected" with a `next_run`. A stopgap "not set up yet" label is proposed in #41.

## Related plans

- [Implementation plan: trend metrics serving layer (#26)](Implementation-plan:-trend-metrics-serving-layer-(%2326)) — daily FRED macro (D1), M1 release-series fix, trend-metrics refactor, triggers and schema v3.
