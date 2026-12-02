# AWS security services

Account 308639168050, us-west-1. Managed in `infra/terraform/modules/security_services` and `modules/audit_logging`.

**Cost cut of Dec 1, 2026.** Ram approved it on a call. It was applied with the AWS CLI because a local `terraform apply` isn't allowed, and it's recorded in Terraform by [PR #338](https://github.com/ram290476/investor-dashboard/pull/338) (refs [#337](https://github.com/ram290476/investor-dashboard/issues/337)). All dollar figures are **estimates** from the Terraform-based cost review, not Cost Explorer numbers.

| Service | Before | Now (verified Dec 1, 2026) | Est. monthly impact |
|---------|--------|----------------------------|---------------------|
| Security Hub | Hub on, plus the NIST SP 800-53 Rev 5 standard | Hub on (it still aggregates GuardDuty and Inspector findings). **No standards enabled.** | about −$7.50 |
| Inspector | ECR and Lambda standard scanning | **ECR only** (enhanced, continuous scanning of `invdash/jobs`). Lambda, Lambda code, EC2 and code repositories are off. | about −$6 to −$7 |
| GuardDuty | Detector, Malware Protection plan for S3 (`raw/company_ir/`, `raw/fund_filings/`), Lambda network logs, EBS malware protection, RDS login events and EKS audit logs | **Detector only** (`6cb5e1de32374fe1a4366656cb5fe562`, 15-minute findings). The malware plan is deleted, and every optional protection plan is `DISABLED`. The foundational sources (CloudTrail, DNS and VPC flow logs) are always on with a detector. | about −$1 |
| AWS Config | Recorder `invdash-recorder`, continuous recording | Recorder kept, **daily recording**, with 24-hour snapshot delivery to `invdash-config-308639168050` | about −$3 to −$4 |

## What this means

- **NIST 800-53 control checks no longer run**, so Security Hub shows only GuardDuty and Inspector findings. To turn the checks back on, remove the `removed` block in `security_services/main.tf` and restore the `aws_securityhub_standards_subscription.nist_800_53` resource.
- **Zip-packaged Lambda functions are no longer scanned.** The jobs run from the ECR image, which is still scanned. See [Vulnerability Fixes](Vulnerability-Fixes).
- **Downloaded IR documents and fund filings are no longer malware-scanned or tagged.** No parser code reads the scan tag. The plan's IAM role (`invdash-guardduty-malware-s3`) was left in place and is now unused.
- **Config changes are recorded once a day** instead of as they happen, so a change shows up in Config history within 24 hours.

## How to check

```bash
aws securityhub get-enabled-standards                 # expect: none
aws inspector2 batch-get-account-status               # ecr ENABLED, lambda DISABLED
aws guardduty get-detector --detector-id 6cb5e1de32374fe1a4366656cb5fe562
aws guardduty list-malware-protection-plans           # expect: empty
aws configservice describe-configuration-recorders    # recordingFrequency DAILY
```

Related pages: [AWS encryption and KMS](AWS-Encryption-and-KMS), [AWS monitoring: canary and Config](AWS-Monitoring-Canary-and-Config).
