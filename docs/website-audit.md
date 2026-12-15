# Restoration website audit

## Interactive action plan

The homepage and web design page link to the website field or to
`/website-audit/#sample-plan`. The sample opens the fictional example without
starting a scan. Each of the three priorities has an optional assignee, due
date and completion box. Checking a box updates progress only. The original
homepage score and findings stay unchanged.

Assignments belong to the current in-memory report. Returning to that same
cached result restores edits. A different scan, a reload or a new tab starts
fresh. There is no saved copy on the server. A visitor can keep their work by
downloading a fillable PDF or printing. Both include the edits.

The summary image contains the domain, score and three actions with R&R
contact details. SnapDOM renders a separate sheet using only those fields.
The image excludes assignments, dates, completion status, form data and
submitted URL paths. Its QR code opens the public review form with no visitor
parameters. Both download engines load on demand and neither requests another
scan. The optional Netlify form still sends only the website and reply email.

## Release on December 14, 2026

The [website audit](https://remediationrestorationmarketing.com/website-audit/) accepts a
single website address. **Scan my website** requests the public homepage and
returns 12 checks, four category scores and three recommended actions in the
browser. Visitors can print or save a PDF without entering an email address.
The sample uses the same checks against fixed fictional content at build time.

**Personal review** is a separate Netlify form named `Website Review Request`.
A scan pre-fills the company website. Only an explicit review request sends the
normalized origin and reply address to the form inbox. Matt owns follow-up.
The scan never adds a lead, requests marketing consent or contacts a CRM.

The audit is linked from the header, footer and Resources. It remains
`noindex` and outside the sitemap as required by the separate indexing gate.

### Synchronous scan

- Browser and server both normalize the site to its origin. No pasted path,
  query or fragment enters the scan. The scanner accepts public HTTP and HTTPS
  domains. It rejects credentials, explicit ports, IP literals, local networks
  and mixed public/private DNS answers. Each hop uses an approved address and
  checks the hostname again. Only the homepage, an HTTPS upgrade or its matching
  HTTPS www/apex homepage can be read. At most four requests, 400,000 bytes of
  HTML and ten seconds are allowed. The scanner never follows page links,
  executes page scripts, loads assets or submits forms.
- The server only returns predefined findings from the page. Blocked, empty or
  unreadable pages get an error with a personal review option. Findings include
  mobile contact, service and area wording, customer trust and search signals.
  Scores use equally weighted categories. A reader can still check the layout,
  actual response and delivery. No traffic, rankings or call volume are inferred.
- A same-origin request obtains an anonymous security cookie and a single-use
  ticket. The server verifies the trusted Netlify IP, origin and session before
  reserving work. Netlify applies a burst limit of 18 requests per minute per
  domain and IP. Strongly consistent conditional writes to a private Netlify
  Blobs record enforce three scans per network, session and site, 50 total
  per UTC day and two simultaneous scans. A lost completion leaves a 30-second
  lease. Uncertain admission fails closed. Failed scans count toward the limits.
- Daily counters use keyed digests. The next day’s first ticket replaces the
  old record after any remaining leases expire. No raw IP, domain, HTML, report
  or email is saved in that record. The browser keeps the last response for
  five minutes in memory to avoid duplicate requests. Editing the address hides
  the old report immediately.
- For approval, preflight, staging evidence and recovery, see
  [the release guide](website-audit-setup.md). The production handler uses
  [the release policy](../netlify/functions/lib/audit/release-policy.mjs)
  independently from the dormant job system.

### Separate multi-page and delivery features

The following features belong to the local fixture workflow or a future,
separately approved multi-page launch. They are disabled in the public app.
The [worker](../netlify/functions/audit-worker.mjs) returns 403 while held.

| Mode | Purpose | Requirements |
| --- | --- | --- |
| Local fixture preview | Real HTML checks on three fictional sites, queue, cache and local outbox | A local build and `npm run audit:preview` |
| Multi-page pilot | Up to five pages, service and area comparison, saved reports | Approved hosting, exact hostname, PostgreSQL, Turnstile, signing key, private staging and a new release decision |
| Optional report delivery | Requested email and a dedicated HubSpot contact update | Separate sender, credentials, workflow and consent review, approved pilot send |

- Responsive intake, queued/running/error states, an explicitly fictional sample,
  evidence, a readiness score, three next actions, and the existing booking link.
- HTML-only homepage review plus up to four relevant same-origin public pages.
  The scanner never runs page scripts, loads images/frames/CSS, clicks links,
  submits forms, calls phone numbers, or invokes AI. There are **zero AI tokens**.
- Evidence covers HTML call/contact paths, viewport markup, supplied service and
  location, visible trust wording, title/headings, and indexability
  hints. Unknown checks are excluded from scoring. Category scores have equal
  weight; this is a transparent readiness rubric, not a validated lead predictor.
- Optional full report email and HubSpot contact handoff adapters. The entire
  report is included in the email, including evidence and limits. A provider
  acceptance is described as accepted for delivery, never confirmed inbox receipt.
- The browser print dialog includes all checks, pages and limitations, even
  when collapsed on screen. It omits the intake, form controls, recipient,
  private access credentials, site navigation and booking action. Choose a local
  PDF destination to retain a copy without requesting delivery.

Visual mobile layout, actual button visibility, functional form submission, Core
Web Vitals, business legitimacy, certificate authenticity, rankings and lead
performance are not verified. Large, compressed-only, JavaScript-only or blocked
sites can return incomplete/unknown results. Strict same-host redirect scope can
also exclude a `www`/non-`www` redirect; the owner can enter the final hostname.

## Local review

```sh
npm run validate
npm run audit:preview
```

Open the printed localhost `/website-audit/` URL. The preview serves the built site with a functional local fixture API. Choose
one of three clearly fictional test sites: the real scanner reads up to five
local HTML pages, computes findings, queues/caches results, enforces persistent
quotas and saves complete reports to a local outbox. It never scans public
websites, sends email, writes to HubSpot or calls paid providers. No Docker,
cloud database, bot keys or email/CRM credentials are required.

Run `npm run audit:preview -- --fresh` for an independent fixture session, or
`npm run audit:preview:static` for the earlier sample-only server. The local
store writes only to a private OS temporary directory outside the checkout; its
path is printed. Production environments reject this adapter. See
[functional local preview](website-audit-local-preview.md) for transfer and Windows notes.

## Multi-page jobs, costs and limits

The queued job system requires PostgreSQL. Manually apply
[`schema.sql`](../netlify/functions/lib/audit/schema.sql) to a **dedicated** audit
database with an existing approved account. No database or paid resource has
been provisioned. The control-row `SELECT ... FOR UPDATE` transaction is intentional
at this pilot's volume: cache/deduplication, fresh quotas, queue admission and
worst-case daily/monthly budget reservation either commit together or fail.
There is no process-memory fallback. TLS certificate validation stays enabled.

Defaults are 3 fresh scans per IP and anonymous signed-cookie session per UTC
day, one active fresh job per session, 50 globally per UTC day, eight queued jobs
and two running jobs. Identical normalized website/service/area requests share
one queued/running job and reuse complete results for 24 hours. When the homepage is unreadable, another scan can be admitted after five minutes, subject to the same quotas and spending checks. The original report stays accessible for its full lifetime. Cached reuse
does not consume another fresh-scan quota or reservation. IP/session quotas are
abuse controls, not proof of identity; changing networks or clearing cookies can
evade individual limits, while global limits still apply.

Submission endpoints additionally allow ten attempts/IP/minute, report endpoints
six attempts/IP/minute and three deliveries/IP/session per rolling 24 hours;
reads allow ninety/IP/minute. These limits are server-side and atomic. Only the
Netlify runtime `context.ip` is trusted; forwarded headers are not. Turnstile is
validated server-side for success, exact hostname, expected action, and freshness.
It must use actions `website_audit` and `audit_report`.

Budgets use integer **USD millionths**: 1 USD = 1,000,000 micros. Matt approved
**$5/day and $50/month for scan metered work** on 2026-11-05. Both configuration
and the ledger enforce those hard ceilings; overrides can only lower them.
The current non-AI HTML scanner has a verified metered-provider maximum of zero.
An email maximum is separately required when
delivery is enabled. Worst-case reservations precede work and include every
configured provider attempt. Email uses at most four CRM requests and one send,
with no automatic retry; reserve its entire worst-case cost. Provider acceptance
is not a cost receipt, so its full reservation remains spent against the caps.
The HTML scanner settles verified metered API cost at zero. Failed, ambiguous or
expired jobs keep their full reservation. There is no new paid-work path when
the store or budget cannot be verified.

**These are application API-spend limits, not an all-in hosting invoice cap.**
Netlify requests (including unauthenticated background invocations), database
transactions, traffic, email/CRM plan fees, and storage can have separate billing.
Before enabling, verify current provider plan support for background functions,
function execution limits (delivery can take about 25 seconds plus store time),
edge request limits, usage caps/alerts and a way to disable the pilot without
affecting the main site. If its hosting plan cannot isolate/cap this traffic,
move the audit endpoints to a separately capped project before public promotion.
Do not mark launch verified based only on unit tests.

Workers have signed short-lived invocation tokens and fenced 120-second leases.
They drain admitted jobs for up to 90 seconds. Each scan is capped at five pages,
twelve HTTP requests, three redirects per page, 400 KB/page, 1.5 MB total,
four seconds/request and fifteen seconds total. Unstarted queue admissions expire
after ten minutes. Expired workers fail. New submissions can wake remaining
admitted work. Identical submissions share one dispatch. On dispatch failure,
the store atomically fails only a still-unclaimed job to free the session.
If a worker already claimed it, the lease remains valid. Failure never releases
reserved spend, retries the provider or starts an inline scan. A queue receipt
only confirms admission.

## Multi-page fetching and personal details

Only HTTP(S) domain homepages are accepted; IP literals, explicit ports,
credentials and local/reserved hosts are rejected. Every connection and redirect
checks **all** DNS answers, rejects nonpublic ranges, then pins a validated address
while retaining the original TLS hostname. Secondary pages stay on the accepted
origin. There is no browser and therefore no uncontrolled browser subrequests.
Page text is data, never an instruction or generated HTML. Findings are rendered
through text nodes; email HTML escapes page text and validates link protocols.

Cache/control state contains audit inputs, public findings, HMAC IP/session
identifiers, and opaque delivery IDs, never prospect email addresses or consent.
Completed results remain available for 24 hours, with the shorter reuse period for unreadable homepages described above. Control records have bounded capacity
and at most seven days' retention (expired results can be evicted sooner). Budget
counters outlive the relevant current accounting period. The cookie is signed,
Secure, HttpOnly and SameSite=Strict. Report reads require a signed capability.
The browser sends only the homepage origin, leaving out pasted paths, query
strings and fragments. The API rejects email addresses and links entered in the
service or area fields. Email links carry the capability in a fragment. The
page strips it before analytics at initial load and on same-tab navigation.
The CRM contact context excludes that fragment. Capabilities expire and should
never be logged or shared.

For automated delivery, email details go directly to the configured email and CRM adapters only after
the visitor explicitly requests the report. Only a contact is created/updated;
unrelated properties and existing name/consent values are preserved. No deals,
subscriptions or workflows are invoked. Audit writes use **dedicated custom
properties** named `rnr_audit_...`; existing portal workflows must be checked to
ensure contact/property updates do not trigger undesired enrollment. An unchecked
marketing box makes no marketing request and does not revoke earlier consent.
An affirmative box records a request separately; it does not subscribe anyone.
Existing privacy documentation must be reviewed for these processors and retention
before launch. No legal-policy text has been silently changed.

## Multi-page configuration and launch gates

See [`website-audit.env.example`](website-audit.env.example). Supply values through
the host's separately approved secret settings; never commit real credentials or set them in
public Astro variables. The existing connected HubSpot tool is not a deployed
site credential and has not been treated as one. No persistent key was created.

1. The scan-work caps are approved at $5/day and $50/month. Confirm the separate
   infrastructure/hosting isolation, provider costs and any additional spend
   authorization. Budget approval does not approve purchases, credentials,
   deployment, live work or email sends. See [current setup/cost evidence](website-audit-setup.md).
2. Manually migrate dedicated PostgreSQL; restrict the app role to the audit table.
   Verify TLS, schema readiness, transaction locking with two real connections,
   commit-loss behavior and provider outage handling in a private staging setup.
3. Configure a production Turnstile widget restricted to the exact pilot hostname,
   a server secret and a random signing secret of at least 32 bytes. Verify replay,
   expiry, hostname/action mismatch and direct API bypass denial in staging.
4. Confirm authenticated Netlify background dispatch and queue draining, two-worker
   concurrency, lease expiry and daily/month budget saturation on that plan. Test
   mobile/desktop and a small set of owned/authorized sites. Do not submit forms
   or create test leads on third-party sites.
5. For email, verify an approved sender and existing Resend account; provide a
   scoped HubSpot contact credential, manually create two distinct multiline
   `rnr_audit_...` properties for report context and affirmative marketing request,
   and verify no portal workflow/deal/enrollment side effects. Confirm request
   consent, transactional wording and delivery using an authorized test recipient.
6. Use the [release sequence](website-audit-setup.md#release-sequence) to
   review the source policy, worker configuration and environment flags together.
   Separate approval is required for scanning and for report delivery. Remove pilot
   noindex/sitemap exclusion and review promotional wording only in a separately
   reviewed launch change. Navigation and Resources links already expose the
   safely disabled page and its sample report in the local source. No deployment
   is part of this task.

If delivery times out or its final store acknowledgement is lost, the opaque
request remains reserved/failed and the same email/job is not sent again. Use the
Resend idempotency key `audit-report/<opaque request ID>` and provider logs to
reconcile it manually before any operator-authorized retry. Do not clear the
reservation or manufacture a successful delivery receipt.

## Existing-site integration — 2026-11-05

The tool is part of this repository, not a separate hosted site or Windows-only
application. The reported Windows compatibility error was in the Library transfer
helper's use of `os.setxattr`; the Astro page does not rely on that API.

The audit now uses the shared site header/footer, with a direct Website Audit
link in the desktop/mobile header, footer, navigation data, and first Resources
entry. The earlier standalone conversion header/footer was removed. Desktop
link spacing and audit header/scroll offsets were adjusted for the shared fixed
header. Existing `/schedule/` navigation and Google booking links are unchanged.

`npm run validate` passes with 175 tests, zero Astro errors and a successful
build. Local Chromium navigation from Home to the audit passed at 1440, 1280,
1024, 390 and 320 pixels. Resources and footer entry paths also passed. The
audit has one shared header/footer, an active navigation link, no horizontal
overflow, and report headings remain below the fixed header. The sample and
existing booking destination still work; scan/report endpoints remain disabled.
No third-party site, email, CRM or metered service was invoked.

Safest release sequence: review these local changes, then obtain explicit
approval before deploying them to the existing Netlify site. A first deployment
may keep all live flags false and show the sample. Enabling real scans requires
the approved budgets, dedicated database, bot protection and private staging
checks above; email/HubSpot additionally requires its separate provider and
consent setup. Do not enable a paid provider or create credentials as part of
source integration. No production deployment or configuration change occurred.

## Historical verification, November 5, 2026

On 2026-11-05, `ASTRO_TELEMETRY_DISABLED=1 npm run validate` passed: Astro check
had zero errors, all 175 tests passed, and the static build completed. Existing
unused/import/type hints remain outside this feature. Local Chromium review
passed seven flows: successful simulated scan/delivery, quota denial, email
failure, private report-link resume, and disabled/sample use at 1440px, 390px
and 320px widths. No horizontal overflow or page JavaScript errors were observed.
The browser's external requests were intercepted or blocked; no test lead,
email, paid scan or production request was created.

The accompanying tests cover hostile URLs/redirects/DNS rebinding, resource
ceilings, scoring/unknowns, concurrent cache/deduplication, quota and reservation
races, two workers, lease fencing, date boundaries, store unavailability/uncertain
commit, bot rejection, authorization, delivery consent and provider failures.
PostgreSQL protocol tests use injected clients; they are not a substitute for
the real database/Netlify staging checks above. Browser QA uses local pages and
intercepted test responses, never real CRM leads or emails.

Provider references: [Netlify background functions](https://docs.netlify.com/build/functions/background-functions/),
[Turnstile server validation](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/),
[HubSpot contacts](https://developers.hubspot.com/docs/api-reference/2026-03/crm/objects/contacts/guide),
[Resend idempotency](https://resend.com/docs/dashboard/emails/idempotency-keys).

## Local fixture verification, December 14, 2026

The focused audit suite ran 189 tests on Windows. 187 passed. Two conditional
tests skipped the disposable PostgreSQL harness and POSIX-only storage behavior.
The new workflow test connects signed dispatch, fixture scanning, report
retrieval, mocked bot checks, mocked CRM and email acceptance, duplicate
suppression and reopening a private link. Real providers were never contacted.

Chromium and WebKit each exercised the page, sample, intake and two report
states at ten widths from 320 to 1440 pixels. The actual local fixture scanner
returned 100, 52 and an unscored result. Pause/resume, outbox, cache, quota,
expired private links and simulated ambiguous delivery passed. Chromium axe
checks on mobile and desktop found no violations in the exercised states.
Two three-page PDF exports contained all evidence and limitations with no
recipient address or private capability. These checks used blocked external
traffic. Existing hosting, live provider configuration and production parity
still require separate verification.
