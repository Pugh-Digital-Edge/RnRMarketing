import { getStore } from '@netlify/blobs';
import { parse } from 'tldts';
import { normalizeTarget, scanHomepage } from './scanner.mjs';
import { AuditError, readJson, requireOrigin, trustedIp } from './security.mjs';
import { issueTicket, reserve, release } from './homepage-limits.mjs';

const configuration = Object.freeze({ enabled: true, mode: 'homepage', reportEnabled: false });
const messages = {
  UNAUTHORIZED: 'This scan request has expired. Please try again.',
  SESSION_REQUIRED: 'Allow cookies for this site and try your scan again.',
  NEW_CONNECTION: 'Your connection changed. Please try your scan again.',
  TICKET_REQUIRED: 'We couldn’t verify this request. Reload the page and try again.',
  INVALID_TARGET: 'Enter a public website address, such as yourcompany.com.',
  INVALID_PAYLOAD: 'Enter just your website address and try again.',
  ORIGIN_DENIED: 'Start your scan on the R&R website.',
  BUSY: 'Another check is running. Give it a moment and try again.',
  DAILY: 'We’ve reached our daily scan limit. You can still request a personal review below.',
  DOMAIN: 'This site has reached its daily limit. You can still ask Matt to take a look.',
  VISITOR: 'You’ve reached the daily scan limit. You can still request a personal review below.',
  UNAVAILABLE: 'We couldn’t read that homepage. Check the address or ask Matt for a personal review below.',
  STORAGE: 'We couldn’t start your scan. Try again shortly or request a personal review below.',
};

function respond(body, status = 200, extra = {}) {
  return Response.json(body, { status, headers: {
    'Cache-Control': 'private, no-store',
    'Netlify-CDN-Cache-Control': 'no-store',
    'X-Robots-Tag': 'noindex, nofollow',
    'X-Content-Type-Options': 'nosniff',
    'Cross-Origin-Resource-Policy': 'same-origin',
    ...extra,
  } });
}

function homepage(value) {
  try {
    const target = normalizeTarget(value);
    const { hostname } = new URL(target);
    const parts = parse(hostname, { allowPrivateDomains: true });
    if (parts.domain && (parts.isIcann || parts.isPrivate)) return { target, site: parts.domain };
  } catch { /* Don't expose resolver or parser internals. */ }
  throw new AuditError('INVALID_TARGET', 422);
}

// The production entry point verifies deployment context and the versioned
// release before calling this handler. Test dependencies never come from HTTP.
export async function homepageRequest(request, context, {
  origin, store, clock = Date.now, scan = scanHomepage, allowedSites,
}) {
  try {
    const url = new URL(request.url);
    const fetchSite = request.headers.get('sec-fetch-site');
    if (url.origin !== origin || (fetchSite && !['same-origin', 'none'].includes(fetchSite))) {
      throw new AuditError('ORIGIN_DENIED', 403);
    }
    if (request.method === 'GET' && !url.search) return respond(configuration);
    // Use the same non-cacheable POST route for issuance and redemption.
    // Keep the existing GET handshake for tabs opened before this release.
    const legacy = request.method === 'GET' && url.search === '?challenge=1';
    if (!legacy && (request.method !== 'POST' || url.search)) throw new AuditError('INVALID_PAYLOAD', 405);
    if (!legacy) requireOrigin(request, { origin });
    const challenge = request.headers.get('X-Audit-Action') === 'homepage';
    if (legacy && !challenge) throw new AuditError('ORIGIN_DENIED', 403);
    if (challenge && !legacy && (request.headers.has('X-Audit-Token') || request.headers.has('content-type'))) {
      throw new AuditError('INVALID_PAYLOAD', 400);
    }
    const state = {
      clock, request, ip: trustedIp(context),
      store: store ?? getStore({ name: 'homepage-limits', consistency: 'strong' }),
    };
    if (challenge) {
      const { token, cookie } = await issueTicket(state);
      return respond({ token }, 200, { 'Set-Cookie': cookie });
    }

    const body = await readJson(request, 4096);
    if (Object.keys(body).length !== 1 || typeof body.url !== 'string') throw new AuditError('INVALID_PAYLOAD', 422);
    const { target, site } = homepage(body.url);
    if (allowedSites && !allowedSites.includes(target)) throw new AuditError('INVALID_TARGET', 422);
    const lease = await reserve(state, site);
    let report;
    try {
      if (lease.until - clock() < 15_000) throw new AuditError('STORAGE', 503);
      report = await scan(target);
    } finally {
      const finish = release(state, lease).catch(() => { /* Lease expires even during an outage. */ });
      if (context.waitUntil) context.waitUntil(finish);
      else await finish;
    }
    if (report?.pages?.length !== 1 || report.pages[0].status !== 'checked' ||
        !report.checks?.length || report.fixes?.length !== 3 || !Number.isFinite(report.score)) {
      throw new AuditError('UNAVAILABLE', 422);
    }
    return respond({ status: 'complete', report });
  } catch (error) {
    const known = error instanceof AuditError && Object.hasOwn(messages, error.code);
    const code = known ? error.code : 'STORAGE';
    const headers = known && error.retryAfter ? { 'Retry-After': String(error.retryAfter) } : {};
    return respond({ code, error: messages[code] }, known ? error.status : 503, headers);
  }
}
