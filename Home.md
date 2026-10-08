# Investor Dashboard wiki

- [Dashboard features](Dashboard-features) — what the product does (from `design/` mockups) and what `apps/web` ships today
- [Themes](Themes) — color themes and Cognito login branding (#64): the six theme palettes, the Theme & display picker, implementation status and open questions
- [Continuous integration](Continuous-integration) — CI workflow: triggers, checks, and what it does not deploy
- [Continuous deployment](Continuous-deployment) — Deploy production: OIDC, bootstrap rules, image push, site publish
- [Data collectors](Data-collectors) — how collectors run, lake layout, job table, planned feeds (#41), operations and known gaps
- [Implementation plan: trend metrics serving layer (#26)](Implementation:-trend-metrics-serving-layer-(%2326)) — UI, data services, infra, security, docs and phased PRs for trend_metrics
- [Data collectors API keys](Data-collectors-API-keys) — where to get each provider credential and how to store it with `rotate-key.sh`
- [Build issues](Build-issues) — CI, image, and PR check failures with remediations
- [Deployment issues](Deployment-issues) — Terraform, OIDC Deploy, Cognito/site cutover issues with remediations
