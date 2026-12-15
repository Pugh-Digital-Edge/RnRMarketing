import assert from 'node:assert/strict';
import test from 'node:test';
import { homepageRequest } from '../netlify/functions/lib/audit/homepage.mjs';
import { HOMEPAGE_RELEASE, homepageEnabled, PUBLIC_AUDIT_RELEASE } from '../netlify/functions/lib/audit/release-policy.mjs';
import websiteAudit, { config } from '../netlify/functions/website-audit.mjs';
import { homepagePreflight } from '../scripts/audit-preflight.mjs';

const origin = HOMEPAGE_RELEASE.origin;
const endpoint = origin + '/.netlify/functions/website-audit';
const target = 'https://yourcompany.com/';
const ip = '198.51.100.81';
const valid = { url: target };

test('production entry advertises only the authorized homepage feature on the canonical domain', async t => {
  const env = { AUDIT_ORIGIN: origin, AUDIT_ENABLED: 'true', AUDIT_LAUNCH_VERIFIED: 'true' };
  const prior = { ...process.env };
  Object.assign(process.env, env);
  t.after(() => {
    for (const key of Object.keys(env)) {
      if (Object.hasOwn(prior, key)) process.env[key] = prior[key];
      else delete process.env[key];
    }
  });
  t.mock.method(globalThis, 'fetch', async () => assert.fail('Configuration must not scan or write.'));
  const context = { deploy: { context: 'production' }, site: { url: origin } };
  const request = new Request(endpoint);
  const result = await websiteAudit(request, context);
  assert.deepEqual(await result.json(), { mode: 'homepage', enabled: true, reportEnabled: false });
  const other = await websiteAudit(request, { ...context, deploy: { context: 'deploy-preview' } });
  assert.equal((await other.json()).enabled, false);
  process.env.AUDIT_ENABLED = 'false';
  const stopped = await websiteAudit(request, context);
  assert.equal((await stopped.json()).enabled, false);
});

test('homepage preflight has no external credentials or launch authority', () => {
  const empty = homepagePreflight({});
  assert.deepEqual(empty.missingVariables.sort(), ['AUDIT_ENABLED', 'AUDIT_LAUNCH_VERIFIED', 'AUDIT_ORIGIN']);
  assert.equal(empty.configurationShapeValid, false);
  const supplied = { AUDIT_ENABLED: 'true', AUDIT_LAUNCH_VERIFIED: 'true', AUDIT_ORIGIN: origin };
  const configured = homepagePreflight(supplied);
  assert.equal(configured.configurationShapeValid, true);
  assert.equal(configured.releaseConsistent, true);
  assert.equal(configured.safeToLaunch, false);
  assert.equal(configured.publicReleaseHold, !HOMEPAGE_RELEASE.authorized);
  assert.deepEqual(homepagePreflight({ ...supplied, AUDIT_ORIGIN: 'https://alternate.example' }).invalidVariables, ['AUDIT_ORIGIN']);
});
function fixture() {
  let data = null, revision = 0;
  const store = {
    async getWithMetadata(key, options) {
      assert.equal(key, 'admission-v1');
      assert.equal(options.consistency, 'strong');
      return data && { data: structuredClone(data), etag: String(revision) };
    },
    async setJSON(key, next, condition) {
      assert.equal(key, 'admission-v1');
      if (!data ? !condition.onlyIfNew : condition.onlyIfMatch !== String(revision)) return { modified: false };
      revision++;
      data = structuredClone(next);
      return { modified: true };
    },
  };
  const state = {
    time: Date.parse('2026-12-14T16:00:00Z'), scanned: [],
    options: { store, origin, clock: () => state.time,
      scan: async url => {
        state.scanned.push(url);
        return { version: 1, url, score: 81, pages: [{ status: 'checked', url }], checks: [{}], fixes: [{}, {}, {}] };
      } },
    run: (url, init = {}, address = ip) => homepageRequest(new Request(url, init), { ip: address }, state.options),
    grant: async (address = ip, Cookie = '') => {
      const response = await state.run(endpoint, { method: 'POST', headers: { Origin: origin, 'X-Audit-Action': 'homepage', Cookie } }, address);
      assert.equal(response.status, 200);
      const header = response.headers.get('set-cookie');
      assert.match(header, /HttpOnly; Secure; SameSite=Strict/);
      assert.match(header, /Max-Age=86400/);
      return { Cookie: header.split(';')[0], 'X-Audit-Token': (await response.json()).token };
    },
    post: (grant, body = valid, address = ip, extra = {}) => state.run(endpoint, {
      method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json', ...grant, ...extra }, body: JSON.stringify(body),
    }, address),
    storage: () => data,
  };
  return state;
}

test('single-page handler requires versioned release, both switches, production site and canonical hostname', () => {
  const env = { AUDIT_ENABLED: 'true', AUDIT_LAUNCH_VERIFIED: 'true', AUDIT_ORIGIN: origin };
  const ctx = { deploy: { context: 'production' }, site: { url: origin } };
  const policy = { ...HOMEPAGE_RELEASE, authorized: true };
  const request = new Request(endpoint);
  assert.equal(homepageEnabled(request, ctx, env, policy), true);
  assert.equal(homepageEnabled(request, ctx, env, { ...policy, authorized: false }), false);
  for (const key of Object.keys(env)) assert.equal(homepageEnabled(request, ctx, { ...env, [key]: '' }, policy), false);
  for (const c of [{}, { ...ctx, site: {} }, { ...ctx, deploy: { context: 'deploy-preview' } }]) {
    assert.equal(homepageEnabled(request, c, env, policy), false);
  }
  assert.equal(homepageEnabled(new Request('https://alternate.example/'), ctx, env, policy), false);
  assert.equal(PUBLIC_AUDIT_RELEASE.liveScanningAuthorized, false);
  assert.equal(PUBLIC_AUDIT_RELEASE.reportDeliveryAuthorized, false);
  assert.deepEqual(config.rateLimit.aggregateBy, ['ip', 'domain']);
});

test('no scan, cookie or state until submit, then only the website origin reaches the scanner', async () => {
  const f = fixture();
  const response = await f.run(endpoint);
  assert.deepEqual(await response.json(), { mode: 'homepage', enabled: true, reportEnabled: false });
  assert.equal(response.headers.get('set-cookie'), null);
  assert.equal(f.storage(), null);
  const grant = await f.grant();
  const scan = await f.post(grant, { url: 'yourcompany.com/team?contact=jane#private' });
  assert.equal(scan.status, 200);
  assert.match(scan.headers.get('cache-control'), /no-store/);
  assert.match(scan.headers.get('x-robots-tag'), /noindex/);
  assert.deepEqual(f.scanned, [target]);
  assert.doesNotMatch(JSON.stringify(f.storage()), /yourcompany|private|contact|jane|198\.51|score|report/);
  assert.equal(f.storage().entries[0].until, 0);
  assert.equal((await scan.json()).report.score, 81);
});

test('requests are bound to the expected browser, origin and purpose, with no prefilled contact or extra inputs accepted', async () => {
  const f = fixture();
  const grant = await f.grant();
  assert.equal((await f.run(endpoint + '?challenge=1')).status, 403);
  assert.equal((await f.run(endpoint, { method: 'POST', headers: { 'X-Audit-Action': 'homepage' } })).status, 403);
  assert.equal((await f.post(grant, valid, ip, { 'X-Audit-Action': 'homepage' })).status, 400);
  const legacy = await f.run(endpoint + '?challenge=1', { headers: { 'X-Audit-Action': 'homepage' } });
  assert.equal(legacy.status, 200);
  assert.equal((await f.post({})).status, 401);
  assert.equal((await f.post(grant, valid, '203.0.113.9')).status, 401);
  assert.equal((await f.post(grant, valid, ip, { Origin: 'https://another.example' })).status, 403);
  assert.equal((await f.post(grant, valid, ip, { 'Sec-Fetch-Site': 'cross-site' })).status, 403);
  assert.equal((await f.post(grant, valid, ip, { Cookie: (await f.grant()).Cookie })).status, 401);
  assert.equal((await f.post(grant, { ...valid, email: 'test@example.test' })).status, 422);
  assert.equal((await f.post(grant, { ...valid, status: 'complete' })).status, 422);
  assert.equal((await f.post(grant, { url: 'a'.repeat(4100) })).status, 413);
  for (const url of ['localhost', 'http://127.0.0.1', 'https://user@yourcompany.com', 'file:///profile','https://co.uk','example.invalid']) {
    assert.equal((await f.post(grant, { url })).status, 422);
  }
  f.time += 121_000;
  assert.equal((await f.post(grant)).status, 401);
  assert.equal(f.scanned.length, 0);
});

test('a network change is rejected before charging and a fresh ticket still requires the right connection', async () => {
  const f = fixture();
  const first = await f.grant();
  const next = '203.0.113.9';
  const rejected = await f.post(first, valid, next);
  assert.equal(rejected.status, 401);
  assert.equal((await rejected.json()).code, 'NEW_CONNECTION');
  assert.equal(f.storage().entries.length, 0);
  assert.equal(f.scanned.length, 0);
  const second = await f.grant(next, first.Cookie);
  assert.equal((await f.post(second, valid, ip)).status, 401);
  assert.equal((await f.post(second, valid, next)).status, 200);
  assert.equal(f.storage().entries.length, 1);
  assert.deepEqual(f.scanned, [target]);
});

test('a consumed ticket has one winner even across simultaneous instances', async () => {
  const f = fixture();
  const grant = await f.grant();
  const both = await Promise.all([f.post(grant), f.post(grant)]);
  assert.deepEqual(both.map(r => r.status).sort(), [200, 401]);
  assert.equal(f.scanned.length, 1);
  assert.equal(f.storage().entries.length, 1);
});

test('two in-flight scans fill both slots, a duplicate domain or a third waits without charging', async () => {
  const f = fixture();
  const complete = f.options.scan;
  let start;
  const wait = new Promise(resolve => { start = resolve; });
  f.options.scan = url => wait.then(() => complete(url));
  const calls = [];
  try {
    for (let i = 0; i < 2; i++) {
      calls.push(f.post(await f.grant(), { url: 'example'+i+'.com' }));
      await new Promise(resolve => setImmediate(resolve));
      assert.equal(f.storage().entries.length, i + 1);
      const duplicate = await f.post(await f.grant(), { url: 'www.example0.com' });
      assert.equal(duplicate.status, 429);
      assert.equal((await duplicate.json()).code, 'BUSY');
    }
    const third = await f.post(await f.grant());
    assert.equal(third.status, 429);
    assert.equal(f.storage().entries.length, 2);
  } finally { start(); await Promise.all(calls); }
  assert.equal((await f.post(await f.grant())).status, 200);
});

test('each visitor, trusted IP and site has a hard daily cap, including failures', async () => {
  for (const kind of ['visitor', 'ip', 'domain']) {
    const f = fixture();
    f.options.scan = async () => ({ pages: [{ status: 'unavailable' }], score: null });
    let cookie = '';
    for (let i = 1; i <= 4; i++) {
      const address = kind === 'ip' ? ip : '203.0.113.' + i;
      const grant = await f.grant(address, cookie);
      if (kind === 'visitor') cookie = grant.Cookie;
      const url = kind === 'domain' ? (i % 2 ? 'yourcompany.com' : 'www.yourcompany.com') : 'company'+i+'.com';
      const response = await f.post(grant, { url }, address, { 'X-Forwarded-For': '192.0.2.'+i });
      assert.equal(response.status, i < 4 ? 422 : 429);
      const result = await response.json();
      assert.equal(result.code, i < 4 ? 'UNAVAILABLE' : kind === 'domain' ? 'DOMAIN' : 'VISITOR');
      assert.equal(result.report, undefined);
    }
    assert.equal(f.storage().entries.length, 3);
  }
});

test('global limit survives an instance race at 49, rotates on the new UTC day, and rejects old tickets', async () => {
  const f = fixture();
  for (let i=1; i<=49; i++) {
    const address = '203.0.113.'+i;
    const result = await f.post(await f.grant(address), { url: 'company'+i+'.com' }, address);
    assert.equal(result.status, 200);
  }
  const oldSalt = f.storage().salt;
  const grants = await Promise.all([f.grant(), f.grant()]);
  const both = await Promise.all(grants.map((grant,i) => f.post(grant, { url: 'race'+i+'.com' })));
  assert.deepEqual(both.map(r => r.status).sort(), [200, 429]);
  const limited = both.find(r => r.status === 429);
  assert.equal(limited.headers.get('retry-after'), '28800');
  assert.equal((await limited.json()).code, 'DAILY');
  assert.equal(f.scanned.length, 50);
  f.time += 28800_000;
  const fresh = await f.grant();
  assert.notEqual(oldSalt, f.storage().salt);
  assert.equal((await f.post(grants[0])).status, 401);
  assert.equal((await f.post(fresh)).status, 200);
  assert.equal(f.storage().entries.length, 1);
});

test('a missing or uncertain storage receipt, corrupted state and outages fail closed before scanning', async () => {
  for (const kind of ['throw','uncertain','corrupt','no-etag']) {
    const f = fixture();
    const grant = await f.grant();
    const store = f.options.store;
    if (kind === 'throw') store.setJSON = async () => { throw new Error('test-only-private-provider-message'); };
    if (kind === 'uncertain') store.setJSON = async () => ({});
    if (kind === 'corrupt') f.storage().entries = null;
    if (kind === 'no-etag') store.getWithMetadata = async () => ({data:f.storage()});
    const result = await f.post(grant);
    assert.equal(result.status, 503);
    assert.doesNotMatch(await result.text(), /private-provider|yourcompany/);
    assert.equal(f.scanned.length, 0);
  }
});

test('the staging-only target list rejects all other domains without a reservation', async () => {
  const f = fixture();
  f.options.allowedSites = [origin+'/'];
  assert.equal((await f.post(await f.grant())).status, 422);
  assert.equal(f.storage().entries.length, 0);
  assert.equal((await f.post(await f.grant(), { url: origin })).status, 200);
});
