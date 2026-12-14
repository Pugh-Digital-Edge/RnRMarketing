# Audit setup, costs and authorization — 2026-11-05

## Homepage release, December 14, 2026

Matt approved a private Netlify draft first. After reviewing the three-site
results, he separately approved public URL scans, publication of all site
changes, the exact production origin and both activation switches. The scope
is a single synchronous homepage check on R&R’s existing Netlify Pro project.
No subscription, external scan API, paid data collection, automated email or
CRM integration is part of this release. Matt handles optional personal
requests in the existing Netlify Forms inbox.

### Acceptance evidence

- Netlify reported Functions and Forms enabled, form detection on, an existing
  site-wide submission email notification and no exceeded usage limits.
  The plan reported 125,000 included function calls and 1,000 included
  GB-hours. These are shared plan allowances. Other workloads and overages
  remain possible. No account or billing settings changed.
- The [restricted draft](https://app.netlify.com/projects/remediationrestorationmarketing/deploys/6b205f36da5fa9ffbe98c2a4)
  allowed only the three approved homepages. Both the page and API required
  an expiring private header on the exact deploy hostname. The test used
  deployment-specific storage. Anonymous page and API requests returned 404.
  The temporary code was outside the Git checkout. Production remained on
  `1ef5868` during testing.
- Each real website returned a completed report with 12 checks and three
  actions. All individual findings matched evaluation of the same local build.
  R&R took 2.05 seconds, Kristy Hicks 0.82 seconds and Kayla Pugh 0.62 seconds
  in this run. Those timings are observations, not a service promise.
  Each three-page PDF contained all 12 checks and three actions without
  the submitted tracking parameters or draft contact information.
- A fourth scan with a fresh session received 429. Missing tickets returned
  401, another origin returned 403, extra fields and an unapproved target
  returned 422. Local tests covered concurrent admission at the global limit,
  ticket replay, expiry, simultaneous scans, failed writes and UTC rollover.
  No form submission or email was sent in these tests.

### Production checks and rollback

1. Run `npm run validate`. Use `npm run audit:preflight -- --homepage`
   with the production configuration to check shape offline. Without those
   settings the local check intentionally exits 2. It never grants permission.
2. The [versioned homepage decision](../netlify/functions/lib/audit/release-policy.mjs)
   requires the production deployment context and canonical Netlify project
   URL. Only production functions receive `AUDIT_ENABLED=true`,
   `AUDIT_LAUNCH_VERIFIED=true` and
   `AUDIT_ORIGIN=https://remediationrestorationmarketing.com`.
   The other worker and report authorizations remain false.
3. Verify that the canonical `/.netlify/functions/website-audit` returns
   `mode: homepage`, `enabled: true` and `reportEnabled: false`.
   Verify a permitted URL and the full report, print flow, registered
   `Website Review Request` form, disabled worker, noindex and sitemap
   exclusion. A real lead test requires an approved recipient and submission.
4. Quotas use [Netlify Blobs conditional writes](https://docs.netlify.com/build/data-and-storage/netlify-blobs/)
   with strong reads and [Netlify rate limiting](https://docs.netlify.com/manage/security/secure-access-to-sites/rate-limiting/).
   No storage token goes into public code. Do not reset counters on deploy.
5. For an authorized rollback, turn off the production scan switch and
   redeploy the affected runtime. Confirm `mode: disabled`, the example,
   print and the separate personal review path. Keep the worker held and
   preserve the current ledger.

## Multi-page worker and delivery release sequence

The requirements below apply to the separately held background workflow.
The November 5 account snapshot is historical. The December 14 account and
acceptance evidence above supersedes it for the synchronous homepage feature.

1. Run `npm run validate` as the repository gate. Use `npm run audit:preview`
   for fixture checks. The [local preview guide](website-audit-local-preview.md)
   explains the substitutions.
2. Inspect `npm run audit:preflight` for scan readiness. Add
   `npm run audit:preflight -- --reports` to check optional delivery without
   turning on either environment flag. Preflight runs offline, prints no secret
   values and never grants launch approval. Exit code 2 signals missing or
   invalid settings or a mismatch between the worker and versioned release
   policies. A successful shape check leaves `safeToLaunch` false.
3. Before any separately authorized private staging work, verify Netlify plan
   support, background execution and isolation, the exact staging hostname,
   credentials, the private schema migration, Turnstile actions, privacy
   disclosures and any hosting charges. Use a separate staging environment
   with a dedicated approved PostgreSQL database. Restrict the audience and
   use only authorized test sites. Production must remain disabled throughout.
4. Review [release-policy.mjs](../netlify/functions/lib/audit/release-policy.mjs)
   and [audit-worker.mjs](../netlify/functions/audit-worker.mjs) in the same
   approved change. The scan authorization and the statically declared worker
   background mode must agree. Keep email authorization off for a scan-only
   pilot. Environment flags alone cannot release the feature. Before launch,
   obtain private staging evidence for the checklist below, rerun validation
   and request a separate publishing and live-work decision.
5. Only the approved target may receive `AUDIT_ENABLED=true` and
   `AUDIT_LAUNCH_VERIFIED=true`. Check the configured origin and actual
   function URLs, the public form, quotas, scan results and print flow.
   Other hostnames must retain the sample. Keep the pilot page out of indexing
   and the sitemap until a separate review.
6. Email may remain off indefinitely. It requires its own versioned policy,
   both report flags, approved sender, scoped credentials, consent review and
   explicitly authorized test recipient. Check the CRM properties and workflow
   side effects using that pilot. The approved metered delivery ceiling is zero.
7. For an approved rollback, disable the affected feature in the host settings
   and refresh the function runtime. Verify the public configuration advertises
   the expected disabled mode. Reconcile outstanding jobs and deliveries
   before any retry. Preserve the ledger and report reservations.

The PostgreSQL URL must use `postgres://` or `postgresql://`, a hostname and
an explicit database name. Only `sslmode=require`, `sslmode=verify-full` and
`channel_binding=require` are accepted as optional query settings. The runtime
removes URL options and configures certificate verification explicitly.
Unsupported options fail preflight. Confirm the actual provider TLS and
authentication behavior in staging. See [node-postgres TLS configuration](https://node-postgres.com/features/ssl)
and [Netlify background functions](https://docs.netlify.com/build/functions/background-functions/).

## Original scope and account checks on November 5

Matt approved **USD $5/day and $50/month for scan metered work only**. These are
hard admission ceilings in `budget-policy.mjs`, checked by both configuration and
the atomic ledger. Overrides can lower them; higher values fail closed. The
current deterministic HTML scanner makes no AI/provider API calls and has a
verified metered-provider maximum of **$0/scan**. This does not make hosting free.
No live-work, purchase, subscription, credential, DNS, OAuth, deployment or email
send permission follows from that budget approval. Matt subsequently authorized
a production page/example release. Live scanning/delivery stays held in
`release-policy.mjs` independently of environment flags; credentials, provider
charges and live work remain unapproved.

## November 5 account inventory

| Service | Evidence available in this task | What remains unverified |
| --- | --- | --- |
| Existing Netlify site | Repository release receipt identifies the existing R&R Marketing project; the Astro/Functions integration is local and builds | Actual plan, legacy/current entitlements, team balance/recharge, edge rules, secret settings and authority to deploy |
| Existing HubSpot account | Connected R&R Marketing portal read successfully; CONTACT read/write access is available | Product subscription, custom-property slots, service-key creation rights, billing/workflow effects and website runtime credentials |
| HubSpot audit fields | Complete read-only property discovery returned 297 properties and no `rnr_audit_...` fields | Two new dedicated fields must be approved/created for the current adapter, which requires the `rnr_audit_` prefix |
| Existing business mailbox | Connected mailbox identity matches the site's business email | It is not a configured transactional website sender or a deployable website credential |
| Database, Turnstile, transactional sender | No audit credentials are configured in this execution environment; repository records no database provisioning | No existing approved account/project/widget/sender was established through available evidence |

A bounded provider billing/welcome-email search in the connected business mailbox
found no account-plan evidence. That is not proof that accounts do not exist.
There is no connected Netlify/Neon/Supabase/Resend/Cloudflare administration tool
here. Do not run interactive login or create an account to fill that gap without
separate authorization. HubSpot also reports onboarding incomplete; it was not
started and no record or account setting was changed.

## Published provider costs on November 5

Prices below were checked against official sources on 2026-11-05. They are
public plan prices, not verified charges on Matt's existing accounts. Taxes,
contract terms and unrelated usage can change the actual invoice.

| Component | Suitable starting option | Published cost / limits | Boundary |
| --- | --- | --- | --- |
| PostgreSQL | Existing approved writable database, or proposed Neon Free | Neon Free: $0, 100 CU-hours/project/month, 1 GB storage, 5 GB public egress | Exhausted free quota suspends compute; free overages are not billed. Account/project creation still needs approval. |
| PostgreSQL alternative | Supabase Free | $0, 500 MB database, 5 GB egress, two active projects; low-activity projects may pause after seven days | Keep audit tables in the private `rnr_audit` schema, outside exposed Data API schemas. |
| Bot protection | Cloudflare Turnstile Free | $0; unlimited challenge/verification traffic; 20 widgets/account, 10 hostnames/widget | New widget/secret needs approval; no Cloudflare DNS migration or proxy is required. |
| Transactional report email | Existing approved sender, or proposed Resend Free | $0; 100 emails/day UTC and 3,000/month, shared with other account sending/receiving; three verified domains | Free overages unavailable; exhaustion returns 429. Do not buy an upgrade. |
| CRM contact handoff | Existing HubSpot contacts API | Contact read/write scopes are available on all accounts; no upgrade needed solely for these scopes | Existing subscription/contact limits and workflows still determine actual billing effects. |

Database sources: [Neon plans](https://neon.com/docs/introduction/plans),
[Neon free quota behavior](https://neon.com/faqs/free-plan-limits-and-quotas),
[Supabase pricing](https://supabase.com/pricing).
Bot/email/CRM sources: [Turnstile plans](https://developers.cloudflare.com/turnstile/plans/),
[Resend pricing](https://resend.com/pricing),
[Resend production use](https://resend.com/docs/knowledge-base/does-resend-require-production-approval),
[Resend quotas](https://resend.com/docs/knowledge-base/account-quotas-and-limits),
[HubSpot scopes](https://developers.hubspot.com/docs/apps/developer-platform/build-apps/authentication/scopes).

Paid alternatives are **not authorized**: Neon Launch lists $0.106/CU-hour plus
$0.35/GB-month storage; 0.25 CU continuously active for 30 days calculates to
$19.08 compute before storage/other charges. Supabase Pro starts at $25/month
for one Micro project. Resend Pro starts at $20/month, with optional paid
overages. HubSpot transactional email is an unnecessary $600/month add-on
requiring an eligible paid Marketing Hub plan. These are alternatives for later
review, not selected services. [Neon pricing](https://neon.com/pricing),
[Supabase pricing](https://supabase.com/pricing), [Resend pricing](https://resend.com/pricing),
[HubSpot add-ons](https://legal.hubspot.com/hubspot-product-and-services-catalog/add-ons).

## Legacy proposals for background hosting

Current standard credit plans list Free $0/300 credits, Personal $9/month/1,000
credits, and Pro base $20/month/3,000 credits. Metering is 10 credits/GB-hour
compute, 2 credits/10,000 web requests, 20 credits/GB bandwidth and 15 credits
for a successful production deployment. Account-specific pricing may differ.
[Pricing](https://www.netlify.com/pricing.md),
[metering](https://docs.netlify.com/manage/accounts-and-billing/billing/billing-for-credit-based-plans/how-credits-work/).

Credit-plan background functions are supported, with a 15-minute limit; the
synchronous default is 60 seconds at 1 GB. Official legacy-plan documentation
conflicts about legacy Pro background support, so check actual account
entitlement before selecting that execution path.
[Background functions](https://docs.netlify.com/build/functions/background-functions/),
[current usage/billing](https://docs.netlify.com/build/functions/usage-and-billing/),
[legacy table](https://docs.netlify.com/manage/accounts-and-billing/billing/billing-for-legacy-plans/legacy-pricing-plans/).

Auto-recharge and credit exhaustion apply to the **team**, not just one audit
project. Turning recharge off can pause every project, including the main site,
when credits run out. A second project on the same team is not billing isolation.
Ordinary edge rate limits are per IP/domain and can lag; alerts are not hard
dollar stops. Do not present the app's $5/$50 ledger as a total Netlify cap.
Verify isolation and acceptable main-site risk before enabling any public audit
traffic. [Billing FAQ](https://docs.netlify.com/manage/accounts-and-billing/billing/billing-for-credit-based-plans/billing-faq-for-credit-based-plans/),
[recharge](https://docs.netlify.com/manage/accounts-and-billing/billing/billing-for-credit-based-plans/configure-auto-recharge/),
[rate limits](https://docs.netlify.com/manage/security/secure-access-to-sites/rate-limiting/).

## Concrete setup proposal, still requiring scoped authorization

1. **Hosting/account review:** inspect only the existing R&R Netlify project's
   plan, background entitlement, team usage/recharge and edge protections. No
   cost or setting change is authorized. Resolve isolation before deployment.
2. **Database:** reuse an approved suitable database if one is identified;
   otherwise propose **Neon Free, $0, no paid upgrade**. Separate approval is
   needed to create its persistent project and restricted runtime role/connection
   secret. It will hold public audit inputs/results and pseudonymous abuse/budget
   state, not prospect email/consent. Use the pooled TCP `pg` endpoint, verified
   TLS and the manual private-schema migration. Interactive transactions are
   required; do not substitute unrelated single HTTP queries.
3. **Turnstile:** propose Free on the exact main hostname, with a separate private
   staging hostname. Approval is needed for account/widget/key creation and
   server-side secret configuration. Cloudflare receives bot/device signals and
   the submitted remote IP for verification. Enforce hostname plus
   `website_audit`/`audit_report` action, freshness and single-use checks.
4. **Email:** propose Resend Free with an approved sender such as
   `R&R Marketing <audit@reports.remediationrestorationmarketing.com>`. This is a
   proposal, not a configured address. Approval is needed for the sender domain,
   exact provider-generated SPF/DKIM DNS records, and a domain-restricted Sending
   key. Never invent DNS values. Resend would receive the requested recipient
   email and report content. Keep paid overages/upgrades off and reject sends
   when the free account quota is exhausted.
5. **HubSpot:** use an existing appropriately scoped supported key if approved;
   otherwise the current simple REST option is a **Service Key**, not creation
   of a legacy private app (creation sunset October 26, 2026). Approve only
   `crm.objects.contacts.read` and `crm.objects.contacts.write` for this runtime.
   Separately approve creation of two distinct string/textarea fields:
   `rnr_audit_report_context` (latest requested report context) and
   `rnr_audit_marketing_request` (affirmative optional request only). Check
   available property slots first. No deal, subscription, schema-write or
   marketing permission belongs in the runtime key. The destination is the
   existing R&R Marketing portal and the person who explicitly requests a report.
6. **Pilot send:** only after the account, DNS, credentials and workflow checks
   pass, request approval for one report to the exact authorized pilot recipient
   and the corresponding create/update of that contact. Do not assume that an
   owner's email is permission to create a test lead or send a message. A Free
   sender can have $0 incremental message cost once its actual plan is verified;
   HubSpot downstream marketing/workflow billing still needs confirmation.
7. **Release:** separately approve publishing to the existing site, actual hosting
   charges and live work. Keep all launch flags false until the complete private
   staging evidence is reviewed. Do not publish a page presented as functional
   while the scan service is unavailable.

Key/sender sources: [Service Keys](https://developers.hubspot.com/docs/apps/developer-platform/build-apps/authentication/account-service-keys),
[legacy private-app sunset](https://developers.hubspot.com/changelog/legacy-private-app-creation-sunset),
[Resend domain verification](https://resend.com/docs/add-a-domain),
[restricted sending keys](https://resend.com/docs/create-an-api-key).

API-created HubSpot contacts default to non-marketing, but existing workflows
or non-HubSpot form capture can change that and trigger billing/enrollment.
No `hs-scripts`, `hbspt` or `hsforms` embed was found in the inspected source;
production tag-manager/account behavior is still unverified. These effects must
be checked before any pilot, not assumed absent from API behavior alone.
[Default status](https://knowledge.hubspot.com/records/default-marketing-statuses-for-created-contacts),
[marketing-contact billing](https://knowledge.hubspot.com/account/understand-marketing-contacts-billing).

## Private staging preparation

`npm run audit:preflight` is a local presence/shape report. It prints variable
names and approved limits, never secret values, and makes no network calls.
Exit code 2 means required audit configuration is missing or invalid, including requested report configuration. It never
certifies provider readiness or permission to launch.

`node scripts/audit-test-postgres.mjs` is opt-in real PostgreSQL testing. It uses
an ephemeral local Docker database with no TCP/network exposure, private Unix
socket and temporary memory-backed data. It accepts no arbitrary remote database
URL and removes its own fixture afterward. This does not create a provider
account or persistent credential. Normal `npm test` skips that fixture-only suite.

Before enabling, staging must prove: real row-lock races and rollbacks; hard
daily/monthly admission saturation; duplicate/cache behavior; worker fencing and
outage handling; measured database/hosting resource usage; bot expiry/replay and
direct API bypass denial; no secrets or personal details in cached/public output;
then one explicitly approved email/CRM pilot with separate consent semantics.
No provider test, collection, send or deployment is authorized by this document.

## Measured PostgreSQL preparation

The opt-in harness passed 24 real PostgreSQL 17.11 checks. It uses local-only
Unix sockets, no container network/TCP exposure, and disposable in-memory data.
All fixture containers and state were removed afterward.

The original 250 × 16 KiB report fixture transferred 4,232,530 protocol bytes
per report read and generated 23,329,640 WAL bytes over five reads. Normalizing
reports and rate buckets reduced that report read to 17,122 bytes (99.6% less),
with zero WAL. A rate check transferred 442 bytes, readiness check 413 bytes,
and worker claim 127,361 bytes in this fixture. These are local measured
protocol sizes, not a cloud invoice or a future traffic forecast.

Schema version 2 uses private `rnr_audit` tables for control state, reports, rate
control and rate buckets. The migration atomically preserves known private v1
budgets/results, and refuses public legacy, orphaned or unknown layouts. Runtime
needs schema USAGE, SELECT/UPDATE on the two control tables, SELECT/INSERT/DELETE
on reports and SELECT/INSERT/UPDATE/DELETE on rate buckets. It needs no DDL or
control-row INSERT/DELETE. PUBLIC and existing anon/authenticated API roles have
no access. Never reset or restore old budget state without reconciling spending.

The local preview instead uses a single-process disk fixture store with normal
restart persistence; it is not distributed storage and cannot be used publicly.
Its development substitutions are documented in website-audit-local-preview.md.
