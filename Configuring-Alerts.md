# Configuring Alerts

How alert notifications are configured in `ram290476/investor-dashboard`: the per-issue hourly caps on email and SMS, and every other alert setting in the repo (recipients, SNS topics, CloudWatch alarms, metric filters, EventBridge rules, structured log events) with steps to add a new alert.

> **Update (Sun Oct 11 2026, 11:05 AM PT).** PR #153 merged and was deployed by Deploy production #200 (10:43–10:46 PT) with the fix from [PR #157](https://github.com/ram290476/investor-dashboard/pull/157). After #157, inboxes stay subscribed to `invdash-ops-alerts` / `invdash-security-alerts`, which are now the capped **delivery** topics. Alarms and rules publish to the new **intake** topics `invdash-ops-alarms` / `invdash-security-alarms`, which feed only the notifier. No re-confirmation was needed. **[PR #158](https://github.com/ram290476/investor-dashboard/pull/158) (open, not merged)** merges the Inspector and Security Hub reports of the same CVE into one issue with a 24-hour window (see [How the issue key is derived](#how-the-issue-key-is-derived)). The older status note below is kept for history.
>
> **Status (Sun Oct 11 2026, about 5:40 AM PT).** The email and SMS caps are **introduced in [PR #153](https://github.com/ram290476/investor-dashboard/pull/153)** ("Cap email and SMS to one message per issue per Pacific hour", branch `cursor/sms-daily-cap-f410`, head commit `d1555dc`). That PR is **open and not merged**, and nothing has been applied to AWS. Until it merges and is applied, `main` has **no SMS path and no cap**: every alarm or event emails each subscriber directly, every time. Section 3 describes `main` as it is today, with notes where PR #153 changes it.

**Contents**
1. [Per-issue hourly caps: email and SMS](#1-per-issue-hourly-caps-email-and-sms)
2. [What happens to repeats](#2-what-happens-to-repeats)
3. [All other alert configuration](#3-all-other-alert-configuration-as-on-main)

## 1. Per-issue hourly caps: email and SMS

Each alert **issue** sends at most **1 email per hour** and at most **1 SMS per hour**. The two channels are counted separately, each with its own window length and maximum, so changing one does not affect the other.

### Settings

Set these in `infra/terraform/terraform.tfvars` (git-ignored; commented examples are in `infra/terraform/terraform.tfvars.example`). They are declared in `infra/terraform/variables.tf`, passed through `module "alerting"` in `infra/terraform/main.tf`, and declared again in `infra/terraform/modules/alerting/sms.tf`.

| Terraform variable | Default | Allowed | Lambda environment variable | What it limits |
|---|---|---|---|---|
| `email_window_minutes` | `60` | 1–1440 | `EMAIL_WINDOW_MINUTES` | Length of the email window (minutes) |
| `email_max_per_window` | `1` | 1–100 | `EMAIL_MAX_PER_WINDOW` | Emails per issue per email window |
| `sms_window_minutes` | `60` | 1–1440 | `SMS_WINDOW_MINUTES` | Length of the SMS window (minutes) |
| `sms_max_per_window` | `1` | 1–100 | `SMS_MAX_PER_WINDOW` | Texts per issue per SMS window |
| `vuln_window_minutes` (PR #158) | `1440` | 1–1440 | `VULN_WINDOW_MINUTES` | Window for vulnerability (`vuln:`) keys on **both** channels. Replaces the email and SMS windows for CVE/GHSA findings only. 1440 = one Pacific calendar day. |
| `alert_sms_e164` | `""` (SMS off) | E.164, for example `+14155552671` | `SMS_TOPIC_ARN` is set only when this is set | The handset number. Empty leaves SMS off; **email is capped either way**. |

Example `terraform.tfvars`:

```hcl
alert_emails         = ["ram.Vellamsetti@gmail.com"]
email_window_minutes = 60 # fixed Pacific clock buckets from local midnight; 60 = one clock hour
email_max_per_window = 1  # emails per issue per window
alert_sms_e164       = "+1XXXXXXXXXX" # optional
sms_window_minutes   = 60 # independent of email_window_minutes
sms_max_per_window   = 1  # texts per issue per SMS window
vuln_window_minutes  = 1440 # PR #158: one mail per CVE (Inspector + Security Hub merged) per Pacific day
```

Apply with `terraform plan` and `terraform apply` in `infra/terraform`. The Lambda reads the values at cold start; a missing, non-numeric or < 1 value falls back to 60 and 1 (`_positive()` in `sms_notifier.py`).

### How the window works

Windows are **fixed clock buckets in America/Los_Angeles, aligned to local midnight**, not a rolling hour from the first message (`window_bounds()` in `sms_cap.py`).

- With the default 60 minutes, 14:00–14:59 PT is one window and 15:00 starts the next. An alert at 14:50 PT and another at 15:05 PT are in **different** windows, so both can be sent.
- If the window length does not divide 1440, the last bucket of the day is shorter.
- The window id is the start time with its UTC offset (for example `2026-10-11T14:00-0700`), so the repeated 1 AM hour on a fall-back day counts as two windows.

### Where it lives (PR #153)

| Piece | Name / path |
|---|---|
| Notifier Lambda (Terraform) | `infra/terraform/modules/alerting/sms.tf`, `aws_lambda_function.notifier`, function name **`invdash-alert-notifier`** (`local.sms_fn = "${var.name}-alert-notifier"`), Python 3.12, arm64, handler `sms_notifier.handler`, 15 s timeout, 128 MB |
| Notifier code | `services/data-jobs/src/functions/sms_notifier/sms_notifier.py` (handler, `DynamoCapStore`, topic routing) and `services/data-jobs/src/functions/sms_notifier/sms_cap.py` (`issue_key()`, `window_bounds()`, `plan()`, `deliver()`, `format_email()`, `format_sms()`) |
| Tests | `services/data-jobs/tests/test_sms_cap.py` |
| Notifier log group | `/aws/lambda/invdash-alert-notifier` (audit KMS key, `log_retention_days`) |
| Dedupe store | DynamoDB table **`invdash-alert-cap`** (`aws_dynamodb_table.cap`): on-demand, hash key `issue_key`, range key `channel` (`email` or `sms`), so there is **one item per issue per channel**. Attributes `window`, `sent`, `suppressed`, `expires_at`. Data-key encryption, point-in-time recovery, deletion protection. |
| TTL | Attribute **`expires_at`** = the **end of the following window** for that channel (window start + 2 × window length). The item outlives its own window by one window, so the next window's first message can report how many repeats were held back. |
| Inputs (alarm topics) | The notifier subscribes (`protocol = "lambda"`) to `invdash-ops-alerts` and `invdash-security-alerts` (`aws_sns_topic_subscription.notifier`) and to `invdash-ops-alerts-us-east-1` for the CloudFront alarm (`aws_sns_topic_subscription.sms_notifier` in `modules/us_east_1/main.tf`, variable `sms_notifier_arn`; permission `aws_lambda_permission.cloudfront_topic`). |
| Outputs (capped topics) | `invdash-ops-email` and `invdash-security-email` (`aws_sns_topic.outbound_email`), and `invdash-sms` (`aws_sns_topic.sms`, only when `alert_sms_e164` is set, with subscription `aws_sns_topic_subscription.handset`, `protocol = "sms"`, sent as Transactional). The notifier is the only application publisher to these topics. |
| Lambda environment | `CAP_TABLE_NAME`, `OPS_EMAIL_TOPIC_ARN`, `SECURITY_EMAIL_TOPIC_ARN`, `EMAIL_WINDOW_MINUTES`, `EMAIL_MAX_PER_WINDOW`, `SMS_WINDOW_MINUTES`, `SMS_MAX_PER_WINDOW`, `SMS_TOPIC_ARN` (SMS only) |
| IAM | Role `invdash-alert-notifier`, inline policy `alert-notifier`: `dynamodb:GetItem` and `dynamodb:UpdateItem` on the cap table only, `sns:Publish` only on the outbound topics, KMS via DynamoDB/SNS/Lambda, logs to its own group |
| Terraform output | `sms_notifier_arn` (root `outputs.tf`); `sms_topic_arn` in the alerting module |

Routing: messages from the security alarm topic are emailed through `invdash-security-email` (`security_alert_emails`, or `alert_emails` when that list is empty). Everything else, including the us-east-1 CloudFront alarm, goes through `invdash-ops-email` (`alert_emails`) (`email_topic_arn()` in `sms_notifier.py`).

> **Important:** inboxes must subscribe to the `*-email` topics and the handset to `invdash-sms`, **not** to the alarm topics. A direct email or SMS subscription on `invdash-ops-alerts`, `invdash-security-alerts` or `invdash-ops-alerts-us-east-1` bypasses the cap. PR #153 moves `aws_sns_topic_subscription.email` to the `outbound_email` topics and removes the direct email subscription on the CloudFront topic. After applying it, every recipient must confirm the new `invdash-ops-email` / `invdash-security-email` subscription emails (and the handset its SMS opt-in), or they receive nothing. AWS Budgets emails are sent by AWS Budgets directly and are **not** capped.

### How the issue key is derived

`issue_key(subject, message)` in `sms_cap.py` returns a stable id for one problem. Alarm state is **not** part of the key, so ALARM and OK notifications for the same alarm share one budget. Checked in this order:

| Source | Key | Example |
|---|---|---|
| CloudWatch alarm subject (`ALARM: "<name>"`, `OK: …`, `INSUFFICIENT_DATA: …`) | `alarm:<AlarmName>` | `alarm:invdash-site-api-5xx` |
| JSON message with `AlarmName` | `alarm:<AlarmName>` | |
| JSON with `job` and `code` / `error_code` / `error` (top level or in `detail`) | `job:<job>:<code>` | |
| GuardDuty finding | `guardduty:<detail.type>` | |
| **Vulnerability finding (CVE or GHSA), from Inspector or Security Hub** (PR #158) | `vuln:<ID>:<resource>`. The ID is Inspector's `packageVulnerabilityDetails.vulnerabilityId` or Security Hub's `Vulnerabilities[0].Id`; if those are missing, the CVE/GHSA id in the title. The resource is `ecr:<repositoryName>` or `lambda:<functionName>`; any other resource uses its id without the image digest. **The source product is not part of the key**, so the Inspector finding and its Security Hub copy share one counter. Uses `vuln_window_minutes` (default one Pacific day). | `vuln:CVE-2026-56857:ecr:invdash/jobs` |
| Security Hub finding without a vulnerability id (for example a control such as IAM.6) | `securityhub:<first finding Title>` (unchanged) | `securityhub:IAM.6 Hardware MFA should be enabled for the root user` |
| Inspector finding without a vulnerability id (for example network reachability) | `inspector:<detail.title or findingArn>` (unchanged) | |
| CloudTrail API event (IAM, S3, audit tampering, API key change) | `event:<eventName>:<requestParameters.name or userName>` | `event:PutParameter:/invdash/api-keys/…` |
| AWS Health event | `health:<eventTypeCode>` | |
| Plain-text alarm body (`- Name: <alarm>`) | `alarm:<name>` | |
| API key rotation reminder (subject contains "API key rotation") | `key-rotation` | |
| Anything else | `msg:<first 16 hex of SHA-256(subject + first 180 chars of body)>` | |

Keys are whitespace-normalized and clipped to 240 characters.

**Why vulnerability findings are merged (PR #158).** When Deploy production #200 pushed a new jobs image at 10:45 PT on Oct 11 2026, the scan reported 16 CVEs. Each one came twice: as an `Inspector2 Finding` event and as its `Security Hub Findings - Imported` copy. Under the old keys (`inspector:<title>` and `securityhub:<title>`) that was **32 security emails** in two minutes. With PR #158 each CVE in a repository is one issue:
- 16 emails for that scan, one per CVE.
- Within the same Pacific day, rescans and new image pushes with the same CVE send nothing more. Every new image gets a new Inspector finding, which is why the digest is not part of the key.
- The next day's first email for that CVE shows how many repeats were held back.
- Because the window starts at midnight, a CVE seen at 23:50 PT and again at 00:10 PT sends 2 emails.
- A different CVE, or the same CVE in a different repository or function, is a separate issue.

Tests: `services/data-jobs/tests/test_sms_cap.py` with fixtures `tests/fixtures/notifier/inspector2_finding_cve.json` and `securityhub_imported_cve.json`. These are the 10:46 PT events for CVE-2026-56857 with the account id redacted.

## 2. What happens to repeats

Within one window, after an issue has used its `*_max_per_window` messages on a channel:

- **Repeats are suppressed on that channel**: no email and/or no text. Email and SMS are decided independently, and email is attempted before SMS. With the defaults, a flapping alarm sends one email and one text per clock hour instead of one per ALARM/OK transition.
- **They are still logged.** Each suppressed repeat increments `suppressed` on the DynamoDB item and writes a JSON line to `/aws/lambda/invdash-alert-notifier`. The original alarm/event is also unchanged: CloudWatch alarm history, EventBridge, and the source Lambda logs (for example the `prefs_api_error` lines in section 3.6) still record every occurrence.
- **The next allowed message carries the suppressed count.** The first message for that issue in a later window includes the count from the previous window:
  - Email: the subject gets ` (suppressed N repeats)` (or `1 repeat`), kept within SNS's 100-character subject limit, and the body ends with `Suppressed N repeats in the previous window.`
  - SMS: the text (up to 140 characters of subject/summary) gets ` (suppressed N repeats)`, capped at 300 characters.
  The count only carries over from the window immediately before (the item expires after that), and only if the issue recurs.
- **Fail open.** If the cap table cannot be read or updated, that channel is sent anyway and `alert_cap_failed_open` is logged. A failed SNS publish does **not** use up the slot; the invocation raises so SNS retries it.

Notifier log events (one JSON object per line, from `_log()` in `sms_cap.py`):

| `event` | Fields | Meaning |
|---|---|---|
| `alert_sent` | `issue_key`, `channel`, `window`, `suppressed_prior`, `reason` | Message published and counted |
| `alert_suppressed` | `issue_key`, `channel`, `suppressed` (count so far in this window), `window` | Repeat held back |
| `alert_cap_failed_open` | `issue_key`, `channel`, `error` (`store_read_failed` or `store_suppress_failed`) | Store error; sent anyway |
| `alert_cap_record_failed` | `issue_key`, `channel`, `window` | Sent, but the counter could not be updated |

```json
{"event": "alert_suppressed", "issue_key": "alarm:invdash-site-api-5xx", "channel": "email", "suppressed": 3, "window": "2026-10-11T14:00-0700"}
```

Logs Insights query for suppressed repeats (log group `/aws/lambda/invdash-alert-notifier`):

```
fields @timestamp, issue_key, channel, suppressed, window
| filter event = "alert_suppressed"
| sort @timestamp desc
```

## 3. All other alert configuration (as on `main`)

Everything below is read from `main` (commit `f1f5af6`, Oct 11 2026). Resource names use the project prefix `invdash` (Terraform variable `project`, default `"invdash"`) and the primary region `us-west-1`.

### 3.1 Email recipients

| Setting | File | What it does |
|---|---|---|
| `alert_emails` (list, required) | `infra/terraform/variables.tf`, set in `infra/terraform/terraform.tfvars` (git-ignored; copy from `terraform.tfvars.example`) | Email subscribers to the **ops** and **security** topics, the us-east-1 CloudFront alarm topic, and the monthly budget (`budget_emails = var.alert_emails` in `infra/terraform/main.tf`). |
| `security_alert_emails` (list, default `[]`) | `infra/terraform/variables.tf` | Separate recipients for the **security** topic. When empty, `local.security_alert_emails` in `main.tf` falls back to `alert_emails`. |

The current recipient is **ram.Vellamsetti@gmail.com** (the operations inbox; the address is in the git-ignored `terraform.tfvars`, not in the repo). On `main`, every address must click the SNS confirmation email for **each** topic: ops and security in us-west-1, plus `invdash-ops-alerts-us-east-1` (see `docs/operations.md`, "Each alert address gets three"). An unconfirmed subscription receives nothing.

**PR #153 changes this:** addresses subscribe to `invdash-ops-email` (`alert_emails`, also used for the CloudFront alarm) and `invdash-security-email` (`security_alert_emails`, falling back to `alert_emails`) instead, and the direct email subscription on the us-east-1 topic is removed. Recipients confirm those two subscriptions once.

To change recipients: edit `alert_emails` / `security_alert_emails` in `terraform.tfvars`, run `terraform plan` and `terraform apply` in `infra/terraform`, then confirm the new subscription emails.

### 3.2 SNS topics

| Topic | Defined in | Region | Fed by |
|---|---|---|---|
| `invdash-ops-alerts` | `infra/terraform/modules/alerting/main.tf` (`aws_sns_topic.this["ops"]`) | us-west-1 | All CloudWatch alarms in `modules/observability` and `modules/user_prefs`; EventBridge rule `aws-health` |
| `invdash-security-alerts` | `infra/terraform/modules/alerting/main.tf` (`aws_sns_topic.this["security"]`) | us-west-1 | Security EventBridge rules (below); the daily API key rotation check Lambda (`modules/api_keys`, env `TOPIC_ARN`) |
| `invdash-ops-alerts-us-east-1` | `infra/terraform/modules/us_east_1/main.tf` (`aws_sns_topic.ops`) | us-east-1 | CloudFront 5xx alarm only. Created when `enable_cloudfront_alarms = true` (default). Own KMS key `alias/invdash-alerts`. |

All topics are KMS-encrypted (the data key, or the us-east-1 alerts key), allow `cloudwatch.amazonaws.com` and `events.amazonaws.com` to publish only from this account, and deny publishes over plain HTTP. Subscriptions on `main` are **email only** (`protocol = "email"`) and go straight to the inboxes with no cap. With PR #153 the three alarm topics feed only the `invdash-alert-notifier` Lambda, which republishes to `invdash-ops-email`, `invdash-security-email` and (optionally) `invdash-sms` (section 1). Topic ARNs are Terraform outputs: `ops_topic_arn`, `security_topic_arn`, `cloudfront_alarm_topic_arn`.

### 3.3 CloudWatch alarms

Alarm names are `invdash-<key>`. Every alarm sends both ALARM and OK notifications (`alarm_actions` and `ok_actions`) to the ops topic, so a flapping alarm produces an ALARM/OK email pair each time.

**`infra/terraform/modules/observability/main.tf`** (`local.base_alarms`, `local.canary_alarm_defs`, resource `aws_cloudwatch_metric_alarm.this`). Custom metrics are in namespace `InvestorDashboard` (`metrics_namespace`), dimension `service = invdash`, emitted by `services/data-jobs/src/app/observability.py` and `dashboard_build`.

| Alarm | Metric | Fires when | What it means |
|---|---|---|---|
| `invdash-lambda-errors` | `AWS/Lambda Errors` (account-wide, Sum) | ≥ 1 in 2 consecutive 15-minute periods | A job Lambda is erroring repeatedly. Check the failing function's log group. |
| `invdash-lambda-throttles` | `AWS/Lambda Throttles` (Sum) | ≥ 1 in one 15-minute period | Concurrency limit hit; runs are being throttled. |
| `invdash-dlq-not-empty` | `AWS/SQS ApproximateNumberOfMessagesVisible` on the jobs DLQ (Max) | > 0 in 5 minutes | A job run failed all retries and is waiting in the dead-letter queue. |
| `invdash-failed-runs` | `FailedRuns` (Sum) | ≥ 2 in one hour | Two or more source fetches failed (counted by `source_run()`). Use the saved query `invdash/failed-source-runs`. |
| `invdash-stale-p1-source` | `StaleP1Sources` (Max) | > 0 for 2 hours in a row | A P1 data source is older than its tier's max age. |
| `invdash-rate-limit-headroom` | `RateLimitHeadroomPct` (Min) | < 20% in one hour | A provider's free-tier quota is more than 80% used. |
| `invdash-freshness-slo-burn` | `FreshP1Ratio` (Avg, 6 h) | < 0.94 (1 − 6 × 1%) | Freshness SLO (99%) burning 6x too fast. |
| `invdash-dashboard-payload-size` | `DashboardRawBytes` (Max, 6 h) | > 4,194,304 bytes | `serving/dashboard.json` is over 4 MiB, approaching the 6 MiB Lambda response limit. |
| `invdash-canary-failing` * | `CloudWatchSynthetics SuccessPercent` | < 100 for 2 canary runs | External health check failed twice (site down or data stale). |
| `invdash-availability-fast-burn` * | same | < 92.8% over 1 hour | Availability SLO (99.5%) burning 14.4x too fast. |
| `invdash-availability-slow-burn` * | same | < 97% over 6 hours | Availability SLO burning 6x too fast. |

\* Canary alarms exist only when `health_url` is set (`infra/terraform/variables.tf`, default `""`). It is empty today, so the canary and these three alarms are off.

**`infra/terraform/modules/user_prefs/main.tf`** (site API / preferences Lambda):

| Alarm | Metric | Fires when | What it means |
|---|---|---|---|
| `invdash-site-api-5xx` | `AWS/ApiGateway 5xx` (ApiId, Stage `$default`) | ≥ 1 in 2 consecutive 5-minute periods | The site API returned server errors. |
| `invdash-prefs-api-sts-unavailable` | `invdash/prefs-api STS_UNAVAILABLE` | ≥ 1 in 5 minutes | The API could not assume the preferences role (STS). |
| `invdash-prefs-api-serving-read-failed` | `invdash/prefs-api SERVING_READ_FAILED` | ≥ 1 in 5 minutes | The API could not read a serving object (S3 or KMS). |
| `invdash-prefs-api-prefs-store-unavailable` | `invdash/prefs-api PREFS_STORE_UNAVAILABLE` | ≥ 1 in 5 minutes | The API could not reach the preferences DynamoDB table. |
| `invdash-prefs-api-serving-document-invalid` | `invdash/prefs-api SERVING_DOCUMENT_INVALID` | ≥ 1 in 5 minutes | A serving document was not valid JSON. |
| `invdash-prefs-api-internal` | `invdash/prefs-api INTERNAL` | ≥ 1 in 5 minutes | Unexpected error in the API. |
| `invdash-prefs-api-ticker-added-publish-failed` | `invdash/prefs-api TICKER_ADDED_PUBLISH_FAILED` | ≥ 1 in 5 minutes | Preferences saved, but the `TickerAdded` event (backfill) could not be published. |

**`infra/terraform/modules/us_east_1/main.tf`**:

| Alarm | Metric | Fires when | What it means |
|---|---|---|---|
| `invdash-cloudfront-5xx` | `AWS/CloudFront 5xxErrorRate` (Region `Global`) | > 5% for 3 × 5 minutes | Viewers are getting server errors from CloudFront. Goes to `invdash-ops-alerts-us-east-1`. Look for it in the us-east-1 console. |

### 3.4 Metric filters (logs → metrics)

The only log metric filters are in **`infra/terraform/modules/user_prefs/main.tf`**: `local.prefs_api_error_alarms` drives both `aws_cloudwatch_log_metric_filter.prefs_api_error` and `aws_cloudwatch_metric_alarm.prefs_api_error` (one filter and one alarm per code).

- Log group: the site API function's group (`aws_cloudwatch_log_group.api_fn`).
- Filter name: `invdash-prefs-api-<code in lower-kebab>`, for example `invdash-prefs-api-serving-read-failed`.
- Pattern: a JSON filter, `{ ($.event = "<event>") && ($.code = "<CODE>") }`. A quoted-term pattern such as `"event": "x"` is rejected by PutMetricFilter, and `services/data-jobs/tests/test_prefs_api_metric_filters.py` checks the filters against what `_log_event` prints.
- Metric: name `<CODE>`, namespace `invdash/prefs-api`, value `1` per matching line.

| Code (map key) | `event` matched |
|---|---|
| `STS_UNAVAILABLE`, `SERVING_READ_FAILED`, `PREFS_STORE_UNAVAILABLE`, `SERVING_DOCUMENT_INVALID`, `INTERNAL` | `prefs_api_error` |
| `TICKER_ADDED_PUBLISH_FAILED` | `ticker_added_publish_failed` |

`modules/observability/main.tf` has **no** metric filters. Job metrics come from Powertools embedded metrics (EMF) in `services/data-jobs/src/app/observability.py`, not from log filters. It also defines three saved Logs Insights queries: `invdash/failed-source-runs`, `invdash/slowest-sources`, `invdash/trace-one-run`.

### 3.5 EventBridge rules (`infra/terraform/modules/alerting/main.tf`)

AWS service events on the default bus are free, so these replace metric-filter alarms for security events. Rule name: `invdash-<key>`.

| Rule | Topic | Fires on |
|---|---|---|
| `invdash-iam-changes` | security | IAM user, access key, login profile, policy, trust-policy and MFA changes |
| `invdash-risky-sign-in` | security | Root console sign-in, or any console sign-in without MFA |
| `invdash-guardduty-findings` | security | GuardDuty findings, severity ≥ 4 (medium and above) |
| `invdash-securityhub-high` | security | New, active Security Hub findings rated HIGH or CRITICAL |
| `invdash-inspector-high` | security | Active Inspector findings rated HIGH or CRITICAL |
| `invdash-audit-tampering` | security | Attempts to stop or weaken CloudTrail, Config, GuardDuty, Security Hub, KMS or Inspector |
| `invdash-s3-exposure` | security | Bucket policy, ACL, public access block, Object Lock or replication changes |
| `invdash-api-key-changed` | security | SSM `PutParameter`/`DeleteParameter`/`LabelParameterVersion` under `/invdash/api-keys/` |
| `invdash-aws-health` | ops | Any AWS Health event |

IAM and root/global sign-in events only reach the us-east-1 bus. `modules/us_east_1/main.tf` forwards them to the us-west-1 default bus (output `global_event_patterns`), where `iam-changes` and `risky-sign-in` alert.

Also on the security topic: the **API key rotation check** Lambda (`modules/api_keys/main.tf`, code `services/data-jobs/src/functions/key_rotation_check/key_rotation_check.py`) runs daily (`check_schedule`), and publishes one email with subject `[invdash] API key rotation: ...` when a key is overdue, due soon (`remind_days`), or never stored (Mondays).

Budget alerts (`modules/observability/main.tf`, `aws_budgets_budget.monthly`): AWS Budgets emails `alert_emails` directly (not through SNS) at 80% actual and 100% forecast of `monthly_budget_usd` (default 40).

### 3.6 Log events and structured `_log_event` JSON

**Site API** (`services/data-jobs/src/functions/prefs_api/prefs_api.py`): `_log_event(event_name, route, method, exc, code)` prints one JSON object per line with fixed keys only (no request body, token, or exception text):

```json
{"event": "prefs_api_error", "route": "GET /dashboard", "method": "GET", "error_class": "ClientError", "code": "SERVING_READ_FAILED"}
```

- `event`: `prefs_api_error` (handler failures) or `ticker_added_publish_failed` (from `_queue_backfill`).
- `route`: normalized, for example `GET /prefs`, `GET /chart/{ticker}`, `GET /stock/{ticker}`, or `GET /unknown`.
- `method`: an HTTP verb or `UNKNOWN`.
- `error_class`: class of the underlying cause (`exc.__cause__`) or of the exception itself.
- `code`: `STS_UNAVAILABLE`, `SERVING_READ_FAILED`, `PREFS_STORE_UNAVAILABLE` (from `_client_failure` by AWS operation), `SERVING_DOCUMENT_INVALID`, `INTERNAL`, or `TICKER_ADDED_PUBLISH_FAILED`.

**Jobs** (`services/data-jobs/src/app/observability.py`, Powertools logger): `source_run` (per source: `source_id`, `started_at`, `outcome`, `rows`, `duration_ms`, `error_type`, `error`), `rate_headroom` (`provider`, `used`, `limit`) and `freshness` (`stale`, `stale_p1`, `p1_due`). The saved queries filter on these.

**Key rotation check**: `key_rotation_status` (one per key) and `key_rotation_summary` (`emailed` plus counts). Logs are kept 400 days as rotation evidence.

Log retention is `log_retention_days` (default 400) and log groups are encrypted with the audit KMS key.

### 3.7 How to add a new alert

**A. New error code in the site API (log line → filter → alarm):**
1. In `prefs_api.py`, call `_log_event("<event>", route, method, exc, "<NEW_CODE>")` where the failure happens. Keep the fixed keys and add no free text.
2. In `infra/terraform/modules/user_prefs/main.tf`, add an entry to `local.prefs_api_error_alarms`:
   ```hcl
   NEW_CODE = {
     event       = "prefs_api_error"
     description = "Site API <what went wrong>"
   }
   ```
   This creates the filter `invdash-prefs-api-new-code`, the metric `invdash/prefs-api NEW_CODE`, and an alarm on the ops topic.
3. Extend `services/data-jobs/tests/test_prefs_api_metric_filters.py` if needed, then run `pytest`.

**B. New metric alarm on a job or AWS metric:**
1. Emit the metric (for jobs, `metrics.add_metric(name="X", unit=..., value=...)` through `app/observability.py` so it gets the `service` dimension), or pick an existing AWS metric.
2. Add an entry to `local.base_alarms` in `infra/terraform/modules/observability/main.tf` with `description`, `namespace`, `metric`, `stat`, `dims` (a `jsonencode(...)`), `period`, `evals`, `datapoints`, `op`, `threshold` and `missing`. `aws_cloudwatch_metric_alarm.this` creates `invdash-<key>`, wires it to the ops topic and adds it to the ops dashboard's alarm widget.

**C. New AWS event alert:** add an entry to `local.rules` in `infra/terraform/modules/alerting/main.tf` with `topic` (`ops` or `security`), `description` and an EventBridge `pattern`. For an IAM or global sign-in event, put it in `local.global_rules` so us-east-1 forwards it.

**Then:** `terraform fmt`, `terraform validate`, `terraform plan`, `terraform apply` in `infra/terraform` (or through the Deploy production workflow). On `main` the new alert emails every confirmed subscriber of its topic on each notification. With PR #153 it goes through `invdash-alert-notifier` and is capped per issue and channel (section 1) automatically; the issue key is the alarm name, or the event fields listed in section 1. Do not subscribe anything directly to the alarm topics.
