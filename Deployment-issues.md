# Deployment issues

Issues hit during Terraform apply, GitHub Actions Deploy, Cognito/site cutover, and ops for [ram290476/investor-dashboard](https://github.com/ram290476/investor-dashboard), and how they were fixed. Companion page: [Build issues](Build-issues).

Account / region context: AWS `308639168050`, primary `us-west-1`, deploy role `invdash-terraform-deploy`, site CloudFront (e.g. `https://dbkmugvl0zmt0.cloudfront.net`).

## OIDC assume-role failed after first Deploy wiring

| | |
|---|---|
| **Symptom** | Deploy failed at `configure-aws-credentials` with `Not authorized to perform sts:AssumeRoleWithWebIdentity`. Site still showed Access Denied until this worked. |
| **Cause** | GitHub’s OIDC `sub` for this repo uses **immutable IDs** (`repo:owner@id/repo@id:environment:production`), not the legacy `repo:owner/name:environment:production` form alone. Trust policy only matched one shape. |
| **Remediation** | PR #13 updated the role trust to accept **both** `sub` formats, plus exact `repository_id` / `repository_owner_id` / `ref` / `job_workflow_ref`. Compare CloudTrail’s failed `AssumeRoleWithWebIdentity` `userIdentity.userName` (`sub`) to the table in `docs/operations.md`. Trust changes need an **administrator** apply (CI cannot `PutRolePolicy` on itself). |

## Empty `jobs_image_uri` apply destroyed the jobs stack

| | |
|---|---|
| **Symptom** | Deploy run after PR #14 (e.g. `37496345092`) failed mid-run but **destroyed ~95 job resources** (Lambdas, schedules, IAM). Lake/site remained; collectors gone. |
| **Cause** | Workflow “bootstrap” step ran `terraform apply -var='jobs_image_uri='`. With jobs already in state, empty URI → `enabled_jobs = {}` → Terraform plans full job destroys. |
| **Remediation** | **1)** Admin restore apply with the last good ECR tag (e.g. `…/invdash/jobs:<sha>-1`), never an empty URI. **2)** PR #15: skip empty-image apply once jobs/ECR exist; refuse apply if `JOBS_IMAGE_URI` unset; fix SIGPIPE bootstrap check ([Build issues](Build-issues)). **3)** Local admin plans in a worktree must pass the deployed `jobs_image_uri` and `sec_user_agent` or they will plan the same 95 destroys — **never apply** that plan. |

## CI denied `PutRolePolicy` on the deploy role (PassRole / Cognito)

| | |
|---|---|
| **Symptom** | Deploy apply AccessDenied on `iam:PutRolePolicy` for `invdash-terraform-deploy` when expanding PassRole (e.g. Cognito SMS MFA role). |
| **Cause** | By design: explicit deny of self-modification on the deploy role / OIDC / boundary so CI cannot privilege-escalate. |
| **Remediation** | Apply `module.github_deploy` changes (trust, `iam-for-this-stack` PassRole allowlist, boundary) with **AdministratorAccess** (SSO profile `invdash-admin`) **before** expecting CI to succeed. Do not weaken the self-modification deny. |

## Cognito SMS MFA: PassRole / registration blockers

| | |
|---|---|
| **Symptom** | Enabling SMS MFA failed with Cognito `AccessDeniedException` (PassRole to `invdash-cognito-sms`). Separately, US SMS needs toll-free registration (can take many business days). |
| **Cause** | Deploy role lacked PassRole to Cognito until admin allowlist update; SMS sandbox + registration is outside Terraform. |
| **Remediation** | Short term: Cognito **MFA off** (password-only), 15‑minute auth session (`AuthSessionValidity`), remove SMS role — applied intentionally after user approval; PR #15 encodes MFA-off in Terraform. Identity Center / console MFA for AWS remains required. SMS registration forms were prepared report-only and **not** submitted unless explicitly asked. |

## Cognito TOTP “invalid or expired” codes

| | |
|---|---|
| **Symptom** | Authenticator codes rejected during MFA setup; login flaky. |
| **Cause** | Default Cognito auth session window was **3 minutes**; stale QR / old authenticator secrets from repeated setup attempts. |
| **Remediation** | Raised client `auth_session_validity` to **15** minutes. Prefer a fresh authenticator entry after any reset. MFA later disabled for the app (see above); AWS SSO MFA unchanged. |

## Config delivery blocked by audit bucket Object Lock

| | |
|---|---|
| **Symptom** | AWS Config could not deliver to the audit bucket. |
| **Cause** | Audit bucket Object Lock / retention blocked Config’s delivery prefix. |
| **Remediation** | PR #10: dedicated Config bucket (separate from Object Locked audit storage). Re-verify Config recorder/delivery channel after apply. |

## First stack apply: PowerUserAccess insufficient

| | |
|---|---|
| **Symptom** | Plan/apply under PowerUserAccess blocked IAM roles, password policy, Access Analyzer, etc. |
| **Cause** | Managed PowerUserAccess excludes IAM (and related) that the stack creates on day one. |
| **Remediation** | First full apply used SSO **AdministratorAccess** (`rvellamsetti`). Later routine deploys use OIDC `invdash-terraform-deploy` (PowerUser + bounded IAM). Keep admin only for bootstrap and `github_deploy` changes. |

## Region / DR defaults vs repo defaults

| | |
|---|---|
| **Symptom** | Early plans assumed `us-east-1`; product decision was primary `us-west-1` with `us-west-2` DR and us-east-1 only where required (CloudFront / IAM sign-in alarms). |
| **Cause** | Repo defaults differed from the chosen deployment region. |
| **Remediation** | Infra PR switched defaults; tfvars / GitHub `AWS_REGION` / `TERRAFORM_TFVARS` must stay aligned with `us-west-1`. |

## Site live but dashboard charts empty

| | |
|---|---|
| **Symptom** | Cognito password login works; UI shows no data. |
| **Cause** | Data lake empty (`serving/dashboard.json` missing). Yahoo **backfill** never invoked after job restore; all 14 SSM API keys still `REPLACE_ME`. Schedules alone do not start the first ticker backfill. |
| **Remediation** | Invoke `invdash-backfill` once with the ticker payload (no API keys required for Yahoo). Then rotate real keys with `rotate-key.sh` — see [Data collectors API keys](Data-collectors-API-keys). Optional smoke: `invdash-daily-prices` after Alpaca keys are set. |

## Alert email / Cognito username details

| | |
|---|---|
| **Symptom** | Ops/security mail went to an old address; Cognito username is case-sensitive. |
| **Cause** | Alert emails updated to `ram.Vellamsetti@gmail.com`; Cognito user created as `ram.Vellamsetti@live.com` (exact casing). |
| **Remediation** | Keep tfvars alert list current; sign in with the exact Cognito username string. Confirm SNS topic subscriptions if alerts are missing. |

## Hard rules (do not repeat)

1. Never apply a plan that destroys the jobs stack because `jobs_image_uri` is empty or wrong.  
2. Never put provider API keys in Git, wiki, chat, or `TERRAFORM_TFVARS` — only `rotate-key.sh` → SSM.  
3. Never let CI modify `invdash-terraform-deploy` / OIDC / boundary; use admin apply.  
4. Protect GitHub environment `production` with required reviewers and `main` only.

## Related docs

- `docs/operations.md` — deploy role trust table, empty-image rules, Cognito MFA note  
- [Build issues](Build-issues) — CI / workflow / for_each / SIGPIPE  
- [Data collectors API keys](Data-collectors-API-keys) — key signup and install
