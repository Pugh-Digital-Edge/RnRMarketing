import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadConfig } from '../netlify/functions/lib/audit/config.mjs';
import { deliverReport } from '../netlify/functions/lib/audit/delivery.mjs';
import { createAuditHandlers, createDispatcher } from '../netlify/functions/lib/audit/handlers.mjs';
import { verifyBot } from '../netlify/functions/lib/audit/security.mjs';
import { MemoryAuditStore } from '../netlify/functions/lib/audit/store.mjs';
import { PREVIEW_FIXTURES, scanPreviewFixture } from '../scripts/lib/audit-preview-fixtures.mjs';

// Exercise the contracts between the real components without calling the
// deployed handlers, opening network connections or creating provider records.
test('a local audit moves through signed dispatch, a bounded scan, delivery and private access', async t => {
  t.mock.method(globalThis, 'fetch', () => assert.fail('Unexpected network access'));
  const config = loadConfig({
    AUDIT_ENABLED: 'true', AUDIT_LAUNCH_VERIFIED: 'true', AUDIT_ORIGIN: 'https://agency.example',
    AUDIT_DATABASE_URL: 'postgresql://db.example/audit', AUDIT_SIGNING_SECRET: 'fixture-only-signing-secret-32-or-more',
    AUDIT_TURNSTILE_SITE_KEY: 'public-widget', AUDIT_TURNSTILE_SECRET: 'fixture-widget',
    AUDIT_REPORT_ENABLED: 'true', AUDIT_REPORT_LAUNCH_VERIFIED: 'true', AUDIT_MAX_REPORT_COST_MICROS: '0',
    AUDIT_RESEND_API_KEY: 'fixture-sender', AUDIT_EMAIL_FROM: 'audit@example.com', AUDIT_HUBSPOT_TOKEN: 'fixture-crm',
    AUDIT_HUBSPOT_REPORT_PROPERTY: 'rnr_audit_report_context', AUDIT_HUBSPOT_CONSENT_PROPERTY: 'rnr_audit_marketing_request',
  });
  const store = new MemoryAuditStore({ config });
  const context = { ip: '192.0.2.6' };
  const invocations = [], messages = [], contacts = [];
  const api = createAuditHandlers({
    config, store, scan: scanPreviewFixture,
    bot: (token, action, ip, settings) => verifyBot(token, action, ip, settings, async (_url, init) => {
      const payload = JSON.parse(init.body);
      assert.equal(payload.remoteip, context.ip);
      return Response.json({ success: payload.response === action, hostname: 'agency.example', action, challenge_ts: new Date().toISOString() });
    }),
    dispatch: createDispatcher(config, async (url, options) => {
      invocations.push(new Request(url, options));
      return new Response(null, { status: 202 });
    }),
    deliver: (input, { config }) => deliverReport(input, { config, fetch: async (url, init) => {
      if (url === 'https://api.resend.com/emails') {
        messages.push(JSON.parse(init.body));
        return Response.json({ id: 'fixture-accepted' });
      }
      assert.equal(new URL(url).hostname, 'api.hubapi.com');
      if (init.method === 'GET') return Response.json({ id: '100' });
      assert.equal(init.method, 'PATCH');
      contacts.push(JSON.parse(init.body).properties);
      return Response.json({ id: '100' });
    } }),
  });
  const endpoint = config.origin + '/.netlify/functions/website-audit';
  const start = await api.website(new Request(endpoint), context);
  const cookie = start.headers.get('set-cookie').split(';')[0];
  const post = body => new Request(endpoint, { method: 'POST', headers: { Cookie: cookie, Origin: config.origin, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const scan = () => api.website(post({ ...PREVIEW_FIXTURES[1], botToken: 'website_audit' }), context);
  const receipt = await scan();
  assert.equal(receipt.status, 202);
  const { jobId, accessToken } = await receipt.json();
  assert.equal(invocations.length, 1);
  assert.equal((await api.worker(invocations[0])).status, 204);
  const cached = await (await scan()).json();
  assert.equal(cached.jobId, jobId);
  assert.equal(cached.cached, true);
  assert.equal(cached.report.score, 52);
  assert.equal(invocations.length, 1);
  const requestCopy = () => api.report(post({ jobId, accessToken, email: 'reader@example.test', marketingConsent: false, botToken: 'audit_report' }), context);
  assert.equal((await (await requestCopy()).json()).delivered, true);
  assert.equal((await (await requestCopy()).json()).delivered, true);
  assert.equal(messages.length, 1);
  assert.equal(contacts.length, 1);
  assert.deepEqual(Object.keys(contacts[0]).sort(), ['email', 'rnr_audit_report_context']);
  assert.ok(!JSON.stringify(contacts).includes(accessToken));
  assert.doesNotMatch(JSON.stringify(store.state), /reader@example|marketingConsent|fixture-sender|fixture-crm/);
  const privateLink = messages[0].text.match(/https:\/\/agency\.example\/website-audit\/#report=[^\s]+/)?.[0];
  assert.ok(privateLink);
  const params = new URLSearchParams(new URL(privateLink).hash.slice(1));
  assert.equal(params.get('report'), jobId);
  const read = new Request(`${endpoint}?jobId=${jobId}`, { headers: { Authorization: `Bearer ${params.get('token')}` } });
  assert.deepEqual((await (await api.website(read, context)).json()).report, cached.report);
});
