# Current SEO health checkpoint — 2026-12-09

The designated-host health run completed its bounded checks. The exact-project GSC-only freshness guard completed with fresh, complete, usable evidence through 2026-12-07. The production parity checker failed because the deployed revision differs from the inspected checkout, two locally referenced resource routes are absent from the checkout, and the local/live sitemap inventories differ. This is a health observation and deployment-parity blocker, not article delivery, measured SEO impact, indexing proof, or scheduler-terminal proof.

## Evidence

- Native scheduled identity: thread `01a25c70-d1df-7281-b493-6ab56d165afb`, invocation `Pugh-Digital-Edge/RnRMarketing:health:01a25c70-d1df-7281-b493-6ab56d165afb`, started `2026-12-09T20:13:48.223Z`.
- Exact-project freshness guard: Canonry run `49303a37-f27d-421f-ba55-de7a56c2974c`; status `completed`, mode `new-sync`, 30 complete GSC rows from `2026-11-08` through `2026-12-07`, two-day lag, no missing dates. The guard was GSC-only; Bing and GA4 were not refreshed by this operation.
- Production checker: completed `2026-12-09T20:18:42.508Z`, source hash `e64bac1163e6b8935d596dff04ea1f1b4920661104233367add68efca1d35193`, sitemap hash `e8c91aa65063b30038ad8fe005f543340b3d77290b9d43519dff7225156404d3`, local head `472eb463f7a901943e79105c204f2eb01ef634e6`, deployed commit `927f3e6f6100529aa9b09f2cb3a78debfc75a156`, 110 checked pages, outcome `failed`.
- Exact parity failures: deployed revision does not contain the current site/build changes; local `dist` lacks `resources/restoration-company-content-marketing-plan/index.html` and `resources/restoration-company-website-builder/index.html`; local/live sitemap inventory mismatch. Both production resource URLs returned HTTP 200. Production `build-info.json` reports commit `927f3e6f6100529aa9b09f2cb3a78debfc75a156`.
- Technical audit: the exact-domain audit from `2026-12-07` was safely reused because it is complete and within the eight-day budget. It recorded 112 discovered pages, 110 eligible pages, 4,508 edges, zero findings, and score 86. A new audit was not executed because independent owner/resource/proactive-evidence requirements remain unavailable.
- Stored search and visibility evidence: GSC performance covers `2026-11-08` through `2026-12-07` with 15 clicks, 13,048 impressions, CTR `0.0011496`, and average position `43.409`; the prior comparable window had 5 clicks, 13,914 impressions, CTR `0.00035935`, and average position `32.380`. The stored visibility run from `2026-12-06` covers 126 pairs with 3 mentions and 5 citations; no new sweep was run. These are separate source windows and do not establish causality.
- Measurement: the read-only follow-through queue was empty. All 16 interventions remain `Measuring`; the priorities packet remains blocked for production parity, SEO-018 exact delivery/baseline binding, and legacy intervention cohort binding. No intervention was marked complete.
- Version safety: live Canonry server `7.136.0` / commit `416bec0c4447c7956393c5c61f5b4aa1788216a6`; desktop CLI `7.24.0`, npm latest `7.147.0`. Version review is required; no update or install was attempted.

## Diagnosis and next action

The primary issue is a deployment/production-parity defect, not a content or indexing diagnosis: local source/build inventory cannot be reconciled with the live revision. The next owner should reconcile the deployed commit `927f3e6f6100529aa9b09f2cb3a78debfc75a156` against local `472eb463f7a901943e79105c204f2eb01ef634e6`, restore or intentionally remove the two route artifacts in the enrolled source, align the sitemap inventory, and rerun the full checker. Keep measurement blocked until exact delivery and frozen cohort bindings are available.

No source, content, deployment, account, indexing, provider, schedule, or publication mutation was performed. Existing dirty backlog and historical receipts were preserved.
