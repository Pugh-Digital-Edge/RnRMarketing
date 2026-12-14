import { readLeadFields } from '../../src/libs/lead-validation.js';
import { REVIEW_FORM, reviewFields } from '../../src/libs/website-review.js';

const siteOrigin = 'https://remediationrestorationmarketing.com';

// Native form submissions should stay usable if the page script fails to load.
// The confirmation never reflects a submitted value or includes a tracker.
function htmlReceipt(payload, status) {
  const received = payload.accepted === true;
  const title = received ? 'Thanks for sending your website.' : 'Check your review request.';
  const message = received
    ? 'Matt will follow up by email about your website.'
    : 'We couldn’t confirm your request. Please check your website address and email or book a call.';
  return new Response(`<!doctype html><html lang="en"><head><meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
    <title>${title} | R&amp;R Marketing</title>
    <style>body{font:1.15rem/1.55 system-ui;color:#10344b;background:#f0fafb;padding:clamp(1.5rem,6vw,6rem);max-width:35rem;margin:auto}h1{line-height:1.09;letter-spacing:-.04em}a{color:#045684;text-underline-offset:.2em;font-weight:bold}</style>
    </head><body><main><p>R&amp;R Marketing</p><h1>${title}</h1><p>${message}</p>
    <a href="/website-audit/${received ? '' : '#personal-review'}">Back to the website audit</a></main></body></html>`, {
    status, headers: {
      'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store',
      'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'",
    },
  });
}

export default async function review(request) {
  const reply = (payload, status = 200) => request.headers.get('accept')?.includes('text/html')
    ? htmlReceipt(payload, status)
    : Response.json(payload, { status, headers: { 'Cache-Control': 'no-store' } });
  if (request.method !== 'POST') return reply({ error: 'Method not allowed.' }, 405);
  const target = new URL(request.url);
  // The destination comes from trusted site configuration, never the request host.
  const origin = new URL(process.env.URL || siteOrigin).origin;
  const source = request.headers.get('origin');
  if (origin !== siteOrigin || (source && source !== target.origin) || target.origin !== origin) {
    return reply({ error: 'Please request a review on the R&R website.' }, 403);
  }
  if (!request.headers.get('content-type')?.startsWith('application/x-www-form-urlencoded')
    || Number(request.headers.get('content-length')) > 8192) return reply({ error: 'Invalid review request.' }, 422);
  let result;
  try {
    result = reviewFields(await readLeadFields(request));
  } catch {
    return reply({ error: 'Invalid review request.' }, 422);
  }
  if (result.error) return reply({ error: result.error }, 422);
  if (result.ignored) return reply({ ignored: true });
  const body = new URLSearchParams({ 'form-name': REVIEW_FORM, website: result.website, email: result.email });
  try {
    const response = await fetch(origin + '/', {
      method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body, redirect: 'error', signal: AbortSignal.timeout(10000),
    });
    if (response.ok && response.headers.get('content-type')?.includes('text/html')) {
      return reply({ accepted: true, receiptSource: 'netlify_http' });
    }
  } catch { /* A timeout does not confirm a receipt. */ }
  return reply({ error: 'We couldn’t confirm your request. You can still save the report or book a call.' }, 502);
}
