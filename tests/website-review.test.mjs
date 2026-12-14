import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { REVIEW_FORM, reviewFields } from '../src/libs/website-review.js';
import receive from '../netlify/functions/request-website-review.mjs';
import edge from '../netlify/edge-functions/validate-lead.js';

const origin = 'https://remediationrestorationmarketing.com';
const configuredSite = process.env.URL;
test.beforeEach(() => { process.env.URL = origin; });
test.afterEach(() => {
  if (configuredSite === undefined) delete process.env.URL;
  else process.env.URL = configuredSite;
});
const target = origin + '/.netlify/functions/request-website-review';
const fields = (values = {}) => new URLSearchParams({
  'form-name': REVIEW_FORM,
  website: 'https://OwnerBusiness.com/estimate?customer=private#token',
  email: ' owner@example.test ',
  ...values,
});
const send = (body = fields(), headers = {}) => receive(new Request(target, { method: 'POST', body, headers }));
const direct = body => edge(new Request(origin + '/', { method: 'POST', body }), {
  next: () => new Response('form storage', { headers: { 'content-type': 'text/html' } })
});

test('website review is a separate deliberate form with no copied content or automated report data', async t => {
  const page = fs.readFileSync(new URL('../src/pages/website-audit.astro', import.meta.url), 'utf8');
  const form = page.match(/<form data-website-review[\s\S]+?<\/form>/)?.[0];
  assert.match(form, /data-netlify="true"/);
  assert.doesNotMatch(form, /name="(?:service|area|token|report|phone|consent|content)"/);
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls.push([url, Object.fromEntries(options.body)]);
    assert.equal(options.redirect, 'error');
    return direct(options.body);
  });
  const response = await send(fields({ report: 'never forward', authorization: 'token', 'wa-content': 'private page' }));
  assert.deepEqual(await response.json(), { accepted: true, receiptSource: 'netlify_http' });
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.deepEqual(calls, [[origin + '/', { 'form-name': REVIEW_FORM, website: 'https://ownerbusiness.com/', email: 'owner@example.test' }]]);
});

test('invalid, cross-origin and duplicate submissions cannot reach storage', async t => {
  const network = t.mock.method(globalThis, 'fetch', () => { throw new Error('Unexpected request'); });
  for (const website of ['nope', 'file:///C:/local', 'https://user@example.com', 'localhost', '127.0.0.1', 'https://a.com:21', 'https://x.local', 'https://x.invalid', 'http://[::1]', 'javascript:alert()']) {
    assert.ok(reviewFields(fields({ website })).error);
    assert.equal((await send(fields({ website }))).status, 422);
  }
  assert.equal(reviewFields(fields({ website: 'mycompany.com/path?q=person' })).website, 'https://mycompany.com/');
  for (const email of ['a@', '<b>@example.net', 'one two@example.com', '', 'a'.repeat(250) + '@example.com']) {
    assert.equal((await send(fields({email}))).status, 422);
  }
  const repeated = fields();
  repeated.append('website', 'other.com');
  assert.equal((await send(repeated)).status, 422);
  assert.equal((await send(fields(), { origin: 'https://unrelated.test' })).status, 403);
  assert.equal((await receive(new Request(target))).status, 405);
  assert.equal((await send(fields({'form-name':'Contact Form'}))).status, 422);
  assert.deepEqual(await (await send(fields({'bot-field':'filled'}))).json(), { ignored: true });
  assert.equal(network.mock.callCount(), 0);
});

test('edge permits only the normalized review request, never a raw page or duplicate fields', async () => {
  const valid = { website:'https://business.com/', email:'owner@example.test' };
  assert.equal((await direct(fields(valid))).status, 200);
  assert.equal((await direct(fields())).status, 422);
  assert.equal((await direct(fields({ ...valid, report: 'sensitive' }))).status, 422);
  assert.deepEqual(await (await direct(fields({ ...valid, 'bot-field':'filled' }))).json(), { ignored: true });
});

test('a missing URL setting or a matching Origin header cannot redirect submissions to another site', async t => {
  const network = t.mock.method(globalThis, 'fetch', () => { throw new Error('Unexpected request'); });
  const host = 'https://other-site.example';
  delete process.env.URL;
  const request = () => new Request(host + '/.netlify/functions/request-website-review', {
    method: 'POST', headers: { origin: host }, body: fields(),
  });
  assert.equal((await receive(request())).status, 403);
  process.env.URL = host;
  assert.equal((await receive(request())).status, 403);
  assert.equal(network.mock.callCount(), 0);
});

test('native submissions give a readable result without reflecting entered details', async t => {
  t.mock.method(globalThis, 'fetch', async (_, options) => direct(options.body));
  const headers = { accept: 'text/html,application/xhtml+xml' };
  const receipt = await send(fields(), headers);
  assert.equal(receipt.status, 200);
  assert.match(receipt.headers.get('content-type'), /^text\/html/);
  const html = await receipt.text();
  assert.match(html, /Thanks for sending your website/);
  assert.doesNotMatch(html, /ownerbusiness|example\.test|customer=private|<script/i);
  const failed = await send(fields({ website: 'not a website' }), headers);
  assert.equal(failed.status, 422);
  assert.match(await failed.text(), /#personal-review/);
});

test('redirects, network failures and ambiguous responses never produce a review receipt', async t => {
  for (const upstream of [null,Response.json({}),new Response('blocked',{status:403}),new Response('unexpected')]) {
    t.mock.method(globalThis, 'fetch', () => { if (!upstream) throw new Error('timeout'); return upstream; });
    const result = await send();
    assert.equal(result.status,502);
    assert.equal((await result.json()).accepted, undefined);
    t.mock.restoreAll();
  }
});
