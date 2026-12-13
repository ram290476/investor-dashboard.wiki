# Investor Dashboard wiki

Canonical URL: https://investor.vellamsetti.com

DNS for `vellamsetti.com` is at GoDaddy, not Route 53. Terraform requests the ACM certificate in us-east-1 and prints the validation CNAME; it does not create DNS records. The GoDaddy records (CNAME `investor` → `dbkmugvl0zmt0.cloudfront.net`, the ACM validation CNAME from `terraform output -json acm_dns_validation_records`, and removal of URL forwarding for `investor.vellamsetti.com`) are in `docs/operations.md`. Redirecting the plain `cloudfront.net` hostname is [issue #103](https://github.com/ram290476/investor-dashboard/issues/103) and stays off.

- [Dashboard features](Dashboard-features) — what the product does (from `design/` mockups) and what `apps/web` ships today
- [Themes](Themes) — color themes and Cognito login branding (#64): the six theme palettes, the Theme & display picker, implementation status and open questions
- [Safe storage](Safe-storage) — private-mode-safe browser storage (#214, PR #215): what it is, how the Web Storage, cookie and memory fallbacks work, and the sign-in and theme problems it fixes
- [Continuous integration](Continuous-integration-%26-Build-Validation) — CI workflow: triggers, checks, and what it does not deploy
- [Continuous deployment](Continuous-deployment) — Deploy production: OIDC, bootstrap rules, image push, site publish
- [Validation](Validation) — `validate` CI job, local commands, full CI run history, and Deploy production plan/destroy-check history
- [Data collectors](Data-collectors) — how collectors run, lake layout, job table, planned feeds (#41), operations and known gaps
- [Data collectors API keys](Data-collection-API-keys) — where to get each provider credential and how to store it with `rotate-key.sh`
- [Implementation plan: trend metrics serving layer (#26)](Implementation:-trend-metrics-serving-layer-(%2326)) — UI, data services, infra, security, docs and phased PRs for trend_metrics
- [Company-specific ticker page](Company-specific-ticker-page) — the per-stock page `/#stock/<TICKER>` (#87, #137): how to open it, layout, panels today and planned, data flow from the SEC EDGAR collector, proposed vs approved, open items, and how to approve metrics
  - [Company metric approval](Company-specific-ticker-page#8-company-metric-approval) — admin Approve/Undo on the company page (#147, PR #159): statuses, the Cognito `admin` group, the Show pending review / Approved only toggles, data flow, implementation, the Approve fix in PR #167 (#166 item 5), and troubleshooting
  - [Company Metrics Collector](Company-Metrics-Collector) — company_ir collect/extract/serve jobs (#132): schedule and the Monday/earnings-window rule, run history, Tesla data and metric approval status, known issues
- [Configuring Alerts](Configuring-Alerts) — per-issue caps on email and SMS (PR #153 and #157, deployed; per-CVE key in PR #158, deployed), email recipients, SNS topics, CloudWatch alarms and metric filters, EventBridge rules, structured log events, and how to add a new alert
- [Vulnerability Fixes](Vulnerability-Fixes) — every round of security fixes for the images and dependencies (first round: Inspector scan of Oct 14 2026, #221 / PR #222): a table of each CVE with before and fixed versions and status, how the fix was verified, and the checks to run after deploy
- [Build issues](Build-issues) — CI, image, and PR check failures with remediations
- [Deployment issues](Deployment-issues) — Terraform, OIDC Deploy, Cognito/site cutover issues with remediations
- AWS infrastructure (cost cut of Dec 1, 2026, [#337](https://github.com/ram290476/investor-dashboard/issues/337) / [PR #338](https://github.com/ram290476/investor-dashboard/pull/338); estimated about $30/mo → about $8–11/mo)
  - [AWS security services](AWS-Security-Services): Security Hub (no NIST standard), Inspector (ECR only), GuardDuty (detector suspended, [#354](https://github.com/ram290476/investor-dashboard/issues/354)), Config (daily)
  - [AWS encryption and KMS](AWS-Encryption-and-KMS): lake on SSE-S3, DR replica key pending deletion, which keys remain and why
  - [AWS monitoring: canary and Config](AWS-Monitoring-Canary-and-Config): hourly Synthetics canary, Config recording. Daily recording from the Dec 1 cut is reverted by [#349](https://github.com/ram290476/investor-dashboard/issues/349) (a periodic configuration item is $0.012, a continuous one is $0.003)

## Reports

- [AWS Alert Notifications Review Report - Oct 10 2026](AWS-Alert-Notifications-Review-Report-Oct-10-2026): on-demand review of the operations inbox on Sat Oct 10, 2026 (11:09 AM to about 12:03 PM PT). It covers the AWS alarms that fired (prefs API serving-read failures and site API 5xx), the emails grouped by category with counts, the 11 AWS alert threads that were archived, and step-by-step remediation for each security issue, configuration issue, and recurring error.
