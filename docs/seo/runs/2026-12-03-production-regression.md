# Production regression check — 2026-12-03

## Result

The scheduled health check completed with a fresh, complete Google Search Console result and a passing smoke check. No source, content, deployment, indexing-submission, paid, or provider-fan-out mutation was made.

The repository is not production-parity verified: the local source head is `5ba7131825ca3510216102b832127b9dce67d76b`, while the deployed commit reported by the smoke check is `eed1a96e4b3ebe8471cb0fbe1bfb3be8c90ba888`. The smoke check validates technical eligibility for five pages; it does not certify whole-site parity.

## Invocation and authorization

- Repository: `Pugh-Digital-Edge/RnRMarketing`
- Role/origin: `health` / `scheduled`
- Invocation ID: `Pugh-Digital-Edge/RnRMarketing:health:01a23c9d-6636-7a31-abf1-9e80f6ad19ba`
- Native writer: `native_codex_writer/v1` (`Codex`, Codex Desktop)
- Scheduler terminal proof: unavailable (`scheduler_terminal_verified=false`)
- SEO lock: acquired as `seo-health-20261203-01a23c9d-6636-7a31-abf1-9e80f6ad19ba`
- Current safety receipt: `C:\Users\mpugh\.codex\automation-policy\rnr-safety-20261203-01a23c9e.json`
- Safety scope: exact hosted Canonry project/property, GSC-only, no paid/AI follow-up, no audit follow-up, no provider fan-out

## GSC freshness gate

- Run ID: `3e26d50e-59cd-48f7-a096-1fd8454ccdc8`
- Property: `sc-domain:remediationrestorationmarketing.com`
- Started: `2026-12-03T15:59:11.010294+00:00`
- Finished: `2026-12-03T15:59:18.661Z`
- Coverage: complete; 30 actual daily rows; missing dates: none
- Latest data date: `2026-12-01`; lag: 2 days; allowed maximum: 4 days
- Window: `2026-11-02` through `2026-12-01`
- Trailing 30-day totals: 11 clicks, 13,197 impressions, average position 40.81
- Prior comparable window: 6 clicks, 13,151 impressions, average position 31.58
- Bing and GA4: not refreshed by this GSC-only invocation

## Production and technical health

- `npm run seo:check -- auto`: passed in smoke mode at `2026-12-03T15:59:43.581Z`
- Sitemap pages: 108; checked pages: 5; failures: none
- Source hash: `e64bac1163e6b8935d596dff04ea1f1b4920661104233367add68efca1d35193`
- Sitemap hash: `679a91f2fddf5d75afd4bce16ab115b422c25ee3fce1508bf7bfc7761ac0c322`
- Stored Canonry technical run: `57336737-6cd4-4252-9938-d0b6f4d6043b`, audited `2026-11-30`, score 86
- Stored crawl completeness: 112 discovered, 112 fetched, 110 eligible, 4,508 edges, 0 findings; dead-link checking disabled
- Stored Google coverage: 113 URLs, 76 indexed, 37 not indexed, 0 deindexed; unavailable states remain unknown rather than zero

## Visibility and follow-through

- Stored Canonry AEO window through `2026-11-29`: 17 mentions / 504 observations (3.37%) and 21 citations / 504 (4.17%); mention and citation trends are marked stable. Mention share is tracked separately from citation rate.
- `npm run seo:due`: 16 legacy interventions remain `Measuring` and due/overdue; no status was advanced.
- Measurement checkpoint: exact delivery/cohort binding is unavailable for the legacy cohort queue and SEO-018, so both remain blocked/unknown rather than treated as zero or complete.
- No article publication or new article reserve was authorized by this health run.

## Next checkpoint

Reconcile the deployed/source parity difference and reread the immutable delivery/cohort evidence before changing any SEO intervention status. Next checkpoint: `2026-12-04T13:00:00Z`.
