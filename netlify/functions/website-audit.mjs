import { PUBLIC_AUDIT_RELEASE, PUBLIC_AUDIT_DISABLED, HOMEPAGE_RELEASE, homepageEnabled } from './lib/audit/release-policy.mjs';

// Netlify absorbs bursts. The atomic limits inside the handler remain
// authoritative across domains, instances and concurrent requests.
export const config = {
  rateLimit: { windowLimit: 18, windowSize: 60, aggregateBy: ['ip', 'domain'] },
};

export default async (request, context) => {
  if (homepageEnabled(request, context)) {
    try {
      const { homepageRequest } = await import('./lib/audit/homepage.mjs');
      return await homepageRequest(request, context, { origin: HOMEPAGE_RELEASE.origin });
    } catch {
      return Response.json(PUBLIC_AUDIT_DISABLED, { status: 503, headers: { 'Cache-Control': 'private, no-store' } });
    }
  }
  if (!PUBLIC_AUDIT_RELEASE.liveScanningAuthorized) {
    const configuration = request.method === 'GET' && !new URL(request.url).searchParams.has('jobId');
    return Response.json(configuration ? PUBLIC_AUDIT_DISABLED : { error: PUBLIC_AUDIT_DISABLED.message, code: 'AUDIT_RELEASE_HELD' }, { status: configuration ? 200 : 503, headers: { 'Cache-Control': 'no-store, private', 'X-Robots-Tag': 'noindex, nofollow' } });
  }
  try { const { getRuntime } = await import('./lib/audit/runtime.mjs'); return await getRuntime().website(request, context); }
  catch { return Response.json({ enabled: false, reportEnabled: false, mode: 'disabled', error: 'Live audits are temporarily unavailable.' }, { status: 503, headers: { 'Cache-Control': 'no-store' } }); }
};
