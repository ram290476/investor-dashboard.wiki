# AWS monitoring: Synthetics canary and Config

Managed in `infra/terraform/modules/observability` (canary) and `modules/audit_logging` (Config).

**Change of Dec 1, 2026** (refs [#337](https://github.com/ram290476/investor-dashboard/issues/337), [PR #338](https://github.com/ram290476/investor-dashboard/pull/338)). Dollar figures are **estimates**.

| Item | Before | Now | Est. monthly impact |
|------|--------|-----|---------------------|
| Synthetics health canary | `canary_rate_minutes` default 15 (about $3.40/mo if running) | Default **60, so hourly**. On Dec 1, 2026 **no canary was deployed** in us-west-1 (`describe-canaries` returned 0, because `health_url` isn't set in prod). When it's turned on, it runs hourly. | $0 today; about $0.85/mo hourly versus about $3.40 at 15 minutes |
| AWS Config recorder `invdash-recorder` | Continuous recording | **Daily recording** (verified: recording `True`, last status `SUCCESS`) | about −$3 to −$4 |

## Turning the canary on

Set `health_url` (and leave `canary_rate_minutes` at 60 unless you need faster detection) in the prod tfvars, then deploy. The stale-data alarm period follows the rate (`canary_rate_minutes × 60` seconds, 2 of 2 datapoints), so at hourly a failure alerts after about 2 hours.

Related pages: [AWS security services](AWS-Security-Services), [AWS encryption and KMS](AWS-Encryption-and-KMS), [Configuring Alerts](Configuring-Alerts).
