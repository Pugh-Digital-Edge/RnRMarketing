// The queued, database-backed multi-page worker and report delivery retain
// independent versioned holds, regardless of runtime flags.
export const PUBLIC_AUDIT_RELEASE = Object.freeze({
  liveScanningAuthorized: false,
  reportDeliveryAuthorized: false,
});

export const PUBLIC_AUDIT_DISABLED = Object.freeze({
  enabled: false,
  reportEnabled: false,
  mode: 'disabled',
  message: 'The scanner is temporarily unavailable. See an example or request a personal review.',
});

// Synchronous homepage scans have no worker, mailing list or report storage.
// Both the release decision and the operator switches are required. Deploy
// previews, alternate domains and local emulators never inherit public access.
export const HOMEPAGE_RELEASE = Object.freeze({
  // Matt approved the single-page release on December 14, 2026 after the
  // isolated three-site acceptance run. See docs/website-audit-setup.md.
  authorized: true,
  origin: 'https://remediationrestorationmarketing.com',
});

export function homepageEnabled(request, context, env = process.env, policy = HOMEPAGE_RELEASE) {
  return policy.authorized === true && !PUBLIC_AUDIT_RELEASE.liveScanningAuthorized &&
    env.AUDIT_ENABLED === 'true' && env.AUDIT_LAUNCH_VERIFIED === 'true' &&
    env.AUDIT_ORIGIN === policy.origin && context?.deploy?.context === 'production' &&
    context?.site?.url?.replace(/\/$/, '') === policy.origin &&
    new URL(request.url).origin === policy.origin;
}
