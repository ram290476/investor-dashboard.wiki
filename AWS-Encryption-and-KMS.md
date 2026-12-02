# AWS encryption and KMS

Managed in `infra/terraform/modules/kms` and `modules/data_lake`.

**Cost cut of Dec 1, 2026** (refs [#337](https://github.com/ram290476/investor-dashboard/issues/337), recorded in Terraform by [PR #338](https://github.com/ram290476/investor-dashboard/pull/338)). Applied with the AWS CLI. Dollar figures are **estimates**.

## Data lake encryption

| Bucket | Before | Now (verified Dec 1, 2026) |
|--------|--------|----------------------------|
| `invdash-lake-308639168050` (us-west-1) | SSE-KMS with the `alias/invdash-data` key and a bucket key; replicated everything to the DR bucket | **SSE-S3 (AES256)** by default (SSE-C blocked). **Replication off.** |
| `invdash-lake-dr-308639168050` (us-west-2) | SSE-KMS with the DR replica key; filled by replication | **SSE-S3 (AES256)** by default. No new writes. The copies already there are kept. |

- New lake objects are SSE-S3. A test put returned `AES256`.
- **Objects written before Dec 1, 2026 are still SSE-KMS** under the data key until they're rewritten. They stay readable because the data key is kept.
- The DR copies are encrypted with the replica key, which is now pending deletion (see below).

## Customer-managed keys

| Key | Purpose | Status |
|-----|---------|--------|
| `mrk-4779a9e35713428d9722769ab8196a1d` (us-west-1, primary, `alias/invdash-data`) | Older lake objects, job DLQ, SNS topics, ECR, canary artifacts | **Kept.** Data still depends on it. |
| `mrk-4779a9e35713428d9722769ab8196a1d` (us-west-2, DR replica) | DR bucket and replication | **Scheduled for deletion on Dec 8, 2026, 5:57 PM PT** (7-day window). Its alias is deleted. |
| `a0bd1b12-4efb-4a4a-939d-c2c74fa48d62` (`alias/invdash-audit`) | CloudTrail, Config and CloudWatch Logs, including object-locked audit records | **Kept.** It can't be consolidated, because the audit records can't be rewritten. |
| `f350b160-6de3-4ca6-af6f-4136a0c7afab` (us-east-1, `alias/invdash-alerts`) | CloudFront alarm SNS topic | **Kept.** CloudWatch alarms can't publish to a topic that uses the AWS-managed SNS key. |
| `mrk-80afaed9…` | IAM Identity Center | Not part of this stack. Not touched. |

**Estimated KMS cost:** about $4/mo before, and about $3/mo now (estimate). The data key can only go once the DLQ, SNS, ECR and canary move off it and the older lake objects are rewritten. The [Hybrido migration proposal (#337)](https://github.com/ram290476/investor-dashboard/issues/337) covers that.

## Undo or recover the DR copies

- To undo before Dec 8: `aws kms cancel-key-deletion --region us-west-2 --key-id mrk-4779a9e35713428d9722769ab8196a1d`, then re-enable the key.
- After Dec 8: the primary is a Multi-Region key, so `aws kms replicate-key --key-id mrk-4779a9e35713428d9722769ab8196a1d --replica-region us-west-2` creates a replica with the same key material, and the DR copies can be read again.

Related pages: [AWS security services](AWS-Security-Services), [AWS monitoring: canary and Config](AWS-Monitoring-Canary-and-Config).
