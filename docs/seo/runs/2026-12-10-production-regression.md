# RnR Marketing production-regression health — December 10, 2026

## Result

The scheduled health run completed its authorized internal checks with a fresh exact-project GSC refresh, but the production-parity gate remains blocked. No source, content, deployment, indexing, provider, account, schedule, or publication mutation was made.

This receipt records a health observation and release/parity blocker. It does not establish article delivery, measured SEO impact, indexing success, conversion impact, or independent scheduler-terminal proof.

## Invocation and source

- Repository: `Pugh-Digital-Edge/RnRMarketing`
- Role: `health`
- Invocation: `Pugh-Digital-Edge/RnRMarketing:health:01a26096-633e-7fb0-b585-0c0a9bf69ed3`
- Native thread: `01a26096-633e-7fb0-b585-0c0a9bf69ed3`
- Native turn: `01a26096-666d-7af3-bd77-d0821ab0d231`
- Invocation origin: scheduled
- Started: `2026-12-10T15:33:19.125Z`
- Finished: `2026-12-10T15:45:56.755Z`
- Inspected checkout revision: `021e0ed192157b67b482464ee7754206b8af6e25`
- Existing concurrent coordinator receipt commit was preserved; unrelated dirty backlog and historical run files were not changed.

## Search data freshness

The authorized exact-project GSC-only guard completed successfully.

- Provider run: `dc7c2b2b-2cbc-428e-ab7c-315f756c53c9`
- Guard mode: new 30-day GSC sync; no retry or duplicate submission
- Coverage: `2026-11-09` through `2026-12-08`
- Actual latest row: `2026-12-08`
- Fresh: true; complete: true; usable: true
- Rows: 30, with no missing calendar dates or duplicate dates
- Lag: 2 days; timezone: America/Los_Angeles
- GSC-only: Bing and GA4 were not refreshed by this guard

Stored Google performance reads show 55 clicks and 65,998 impressions across the available 150-day property series through December 8. The trailing 75 days had 26 clicks and 31,314 impressions versus 29 clicks and 34,684 impressions in the prior 75 days; this is evidence for monitoring, not a causal outcome attribution.

## Production-parity check

`npm run seo:check -- auto` selected full mode and failed only technical eligibility checks:

- deployed revision `927f3e6f6100529aa9b09f2cb3a78debfc75a156` differs from inspected checkout `021e0ed192157b67b482464ee7754206b8af6e25`;
- local build output lacks `resources/restoration-company-content-marketing-plan/index.html`;
- local build output lacks `resources/restoration-company-website-builder/index.html`;
- local/live sitemap inventories differ.

The checker inspected 110 sitemap pages, 114 internal targets, and 108 Markdown alternates. This result is a deployment/source-parity blocker, not proof of a crawler, indexing, ranking, or conversion failure.

## Stored technical and AEO evidence

- The read-only technical audit reused exact-scope run `3a40b9b2-b683-4029-9190-0710e0dde6b9`, completed December 7, with 112 discovered pages, 110 eligible pages, 4,508 edges, 3,565 internal links, zero findings, and score 86. No new audit was run because the current exact-scope zero-charge/resource/proactive-follow-up evidence was not available.
- The latest stored visibility run checked 126 non-brand query pairs on December 6: 3 mentions and 5 citations. Mention and citation counts remain independent; no causal improvement is claimed.
- GA is connected through property `543995602`, OAuth, with stored sync status `2026-12-10T11:00:25.712Z`.
- Version monitoring observed live Canonry `7.136.0` at reviewed commit `416bec0c4447c7956393c5c61f5b4aa1788216a6`; npm latest is `7.147.0`. The desktop package identity remains unavailable/mismatched and Node `v24.18.0` is below the current package engine floor `>=24.22.1`. No update was attempted.

## Measurement and due work

`npm run seo:due` passed. All 16 tracked interventions, SEO-002 through SEO-017, remain `Measuring` with `measure-when-data-window-complete`. SEO-018 is due but remains blocked on reconciliation of the exact accepted-delivery/frozen-cohort binding and current production parity. SEO-019, SEO-023, and SEO-024 are not yet due. No collection, ledger write, publication, article, or measurement submission was performed.

## Evidence-ranked diagnosis

1. **Production/source parity defect** → the full checker found a deployed revision mismatch, two missing local route artifacts, and a sitemap inventory mismatch → release eligibility and any page-level SEO comparison remain unverified → hosting/release owner should reconcile the deployed revision, route inventory, and sitemap source, then rerun the full checker and the applicable production parity checks → medium effort → high confidence in the defect, no confidence in downstream traffic impact until parity is restored → compare the same deployed commit, build inventory, sitemap inventory, canonical/indexability signals, and live output on the next checkpoint.
2. **Measurement binding gap** → SEO-018 is due but exact accepted delivery and frozen comparable cohort data remain unavailable → no defensible intervention outcome can be reported → reconcile the existing receipt/cohort binding without creating a new row or replaying delivery → low to medium effort → high confidence in the evidence gap → read the original acceptance, source revision, exact pre/post rows, and cohort definition before any measurement record.
3. **Opportunity review remains secondary** → stored GSC shows a small, declining trailing impression window and stored AEO evidence is 3 mentions/5 citations across 126 checks, while technical parity is unresolved → content or internal-link changes could confound the diagnosis → hold substantive SEO recommendations until parity and indexing eligibility are reconciled → medium effort → medium confidence in prioritization, unproven impact → rerun the same stored evidence and compare against this receipt after the parity checkpoint.

## Next owner and checkpoint

- Hosting/release owner: reconcile deployed revision, the two local route artifacts, and local/live sitemap inventory.
- Codex health owner: rerun the full checker and applicable production/live parity verification after the release-side reconciliation.
- Measurement owner: reconcile SEO-018’s original accepted-delivery and frozen-cohort binding; do not create a duplicate intervention or replay a publication.
- Next checkpoint: `2026-12-11T13:00:00Z`, or earlier only after the exact parity evidence is available.
- Canonical Notion target: existing `rnr-health-summary` page block; no new row or Exchange message created. A targeted summary reconciliation is pending final source hash/readback.

## Limitations

Independent scheduler-terminal proof is unavailable from the native runtime record. The GSC guard did not refresh Bing or GA4 performance. The stored technical audit is reused and does not prove current production parity. No SEO, AEO, conversion, article, or deployment improvement is claimed from this run.
