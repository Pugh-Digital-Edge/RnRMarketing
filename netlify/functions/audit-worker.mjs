import { PUBLIC_AUDIT_RELEASE } from './lib/audit/release-policy.mjs';
export default async (request) => {
  if (!PUBLIC_AUDIT_RELEASE.liveScanningAuthorized) return new Response(null, { status: 403 });
  try { const { getRuntime } = await import('./lib/audit/runtime.mjs'); return await getRuntime().worker(request); }
  catch { return new Response(null, { status: 503 }); }
};
// The synchronous homepage check never dispatches this worker. A future
// multi-page launch needs separate approval, plan review and background:true.
export const config = { background: false };
