import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { readFileSync } from 'node:fs';
import { PassThrough } from 'node:stream';
import { HOMEPAGE_LIMITS, scanHomepage } from '../netlify/functions/lib/audit/scanner.mjs';

const home = readFileSync(new URL('./fixtures/audit/home.html', import.meta.url), 'utf8');
const target = 'https://restoration-fixture.com/';
const instant = '2026-11-05T12:00:00.000Z';
const ipv4 = { address: '93.184.215.14', family: 4 };
const ipv6 = { address: '2606:4700:4700::1111', family: 6 };
const check = (report, id) => report.checks.find(item => item.id === id);
const redirect = location => ({ status: 301, headers: { location } });

test('visible quotations count as wording evidence without exposing or certifying the quote', async () => {
  const words = 'We were back in our home in no time thanks to Shannon and her crew.';
  for (const hidden of ['', 'hidden']) {
    const body = '<h1>Emergency response in Hanover, PA</h1><blockquote ' + hidden + '>' + words + '</blockquote>';
    const report = await fixture([{ body }]).run();
    assert.equal(check(report, 'trust-cues').status, hidden ? 'fail' : 'pass');
    assert.doesNotMatch(JSON.stringify(report), /Shannon|Hanover/);
  }
});

// All responses, DNS answers and timeouts are local. No socket is ever opened.
function fixture(responses, overrides = {}) {
  const requests = [], lookups = [];
  const deps = {
    now: () => Date.parse(instant),
    lookup: async (hostname, options) => { lookups.push({ hostname, options }); return [ipv6, ipv4]; },
    request(options, callback) {
      const reply = responses[requests.length];
      const request = new EventEmitter();
      requests.push(options);
      request.destroy = () => { request.destroyed = true; };
      request.end = () => queueMicrotask(() => {
        if (request.destroyed || reply?.stall) return;
        if (reply?.error) return request.emit('error', new Error(reply.error));
        const stream = new PassThrough();
        stream.statusCode = reply ? reply.status ?? 200 : 404;
        stream.headers = { 'content-type': 'text/html; charset=utf-8', ...reply?.headers };
        callback(stream);
        if (!stream.destroyed) stream.end(reply?.body || '');
      });
      return request;
    },
    ...overrides,
  };
  return { requests, lookups, run: (url = target) => scanHomepage(url, deps) };
}

function unscored(report) {
  assert.equal(report.score, null);
  assert.equal(report.pages.length, 1);
  assert.equal(report.pages[0].status, 'unavailable');
  assert.ok(report.pages[0].reason);
  assert.equal(report.checks.length, 12);
  assert.ok(report.checks.every(check => check.status === 'unknown'));
  assert.ok(report.categories.every(group => group.score === null));
  assert.equal(report.fixes.length, 3);
  assert.equal(new Set(report.fixes.map(fix => fix.title)).size, 3);
  assert.match(report.fixes[0].title, /homepage address/);
  assert.equal(report.service, '');
  assert.equal(report.area, '');
}

test('a URL alone produces a one-page report without visiting linked pages, parameters or embedded resources', async () => {
  const h = fixture([{ body: home }]);
  const report = await h.run(' Restoration-Fixture.com/quote/request?email=secret#form ');
  assert.equal(h.requests.length, 1);
  assert.equal(h.requests[0].method, 'GET');
  assert.equal(h.requests[0].path, '/');
  assert.equal(report.version, 1);
  assert.equal(report.url, target);
  assert.equal(report.generatedAt, instant);
  assert.deepEqual(report.pages, [{ url: target, status: 'checked' }]);
  assert.equal(report.service, 'Water damage');
  assert.equal(report.area, '');
  assert.equal(report.score, 100);
  assert.equal(report.checks.length, 12);
  assert.ok(report.checks.every(item => item.status === 'pass'));
  assert.deepEqual(report.categories.map(item => item.score), [100, 100, 100, 100]);
  assert.equal(report.fixes.length, 3);
  assert.match(report.fixes[0].action, /phone/);
  assert.match(report.limitations.join(' '), /Only the public homepage/);
  assert.doesNotMatch(JSON.stringify(report), /secret|submit=yes|other-company|tracking\.example|5125550123|Austin/);
  for (const item of [...report.checks, ...report.fixes]) {
    assert.ok(item.evidence.length);
    assert.ok(item.evidence.every(entry => entry.url === target && entry.text.length <= 220));
    assert.ok(!('priority' in item));
  }
});

test('sparse but readable pages prioritize calling, recognizable services and coverage before general polish', async () => {
  const report = await fixture([{ body: '<h1>Welcome</h1><p>Call (512) 555-0123 for help.</p>' }]).run();
  assert.ok(report.score > 0 && report.score < 30);
  assert.equal(check(report, 'tap-to-call').status, 'fail');
  assert.match(check(report, 'tap-to-call').evidence[0].text, /phone number/);
  assert.doesNotMatch(JSON.stringify(report), /512|555|0123/);
  assert.match(report.fixes[0].title, /call/);
  assert.match(report.fixes[1].title, /damage/);
  assert.match(report.fixes[2].title, /where/);
  assert.ok(report.fixes.every(fix => fix.why && fix.action && fix.evidence.length));
  assert.equal(check(report, 'meta-description').status, 'fail');
});

test('service matches use a controlled vocabulary and require body wording', async () => {
  const body = '<p>Water extraction, smoke damage, mould remediation and storm repair.</p>' +
    '<p>Sewage cleanup, biohazard cleaning and contents restoration.</p>';
  const report = await fixture([{ body }]).run();
  assert.equal(report.service, 'Water damage, Fire and smoke, Mold, Storm damage, Sewage, Biohazard, Contents');
  assert.equal(check(report, 'service-clarity').status, 'pass');
  const hidden = '<title>Water damage restoration in Austin</title><h1>Property care</h1>' +
    '<script>Fire damage in Miami</script><noscript>Storm repair</noscript><div hidden>Contents restoration</div>' +
    '<template>Mold removal</template><p style="display:none">Sewage cleanup</p><a href="/water-damage">Our work</a>' +
    '<p>We do not provide water extraction. We no longer offer mold remediation.</p>';
  const ignored = await fixture([{ body: hidden }]).run();
  assert.equal(ignored.service, '');
  assert.equal(check(ignored, 'service-clarity').status, 'fail');
  assert.equal(check(ignored, 'area-clarity').status, 'fail');
});

test('area recognition needs service context and never turns a domain, postal address or generic phrase into coverage', async () => {
  for (const body of ['Serving Austin, TX', 'Water damage restoration in St. Louis', 'We serve the greater Cleveland area',
    'Our service area includes Miami Beach', 'Serving homeowners across Chicago', 'Fire restoration throughout Colorado',
    '<h1>Emergency flood response in Hanover, PA</h1>',
    '<h1>Orlando, FL | Water Damage Restoration</h1>', '<h1>St. Louis, Missouri Mold Remediation</h1>', 'serving austin, tx']) {
    const report = await fixture([{ body }]).run();
    assert.equal(check(report, 'area-clarity').status, 'pass', body);
  }
  for (const body of ['Our team is local. Call (512) 555-0123.', '123 Main St, Austin, TX 78701',
    '<a href="/service-areas/">Service areas</a>', 'Serving homeowners since 1985', 'We do not serve Miami.',
    'Water damage restoration in your area', 'Serving Residential and Commercial Customers', 'Serving YOU 24/7',
    'Serving Since 1970', 'Areas We Serve About Us Contact Us', 'We do not offer water damage restoration in Dallas.']) {
    const report = await fixture([{ body }]).run('austin-restoration.com');
    assert.equal(check(report, 'area-clarity').status, 'fail', body);
  }
});

test('the public result cannot copy contact details, visitor data, credentials, links, page excerpts or response data', async () => {
  const marker = 'PRIVATE-VISITOR-9721';
  const body = `<head><title>${marker}</title><meta name="description" content="${marker}"><meta name="viewport" content="width=device-width, ${marker}"></head>` +
    `<h1>Water damage restoration in Austin, TX ${marker}</h1><h2>About our company ${marker}</h2>` +
    `<p>Jane Doe, insured. 123 Oak Lane, Austin, TX ${marker}</p><a href="tel:+15125550123">${marker}</a>` +
    `<a href="mailto:private@example.com">${marker}</a><a href="/contact/?token=${marker}">Contact us</a>`;
  const report = await fixture([{ body, headers: { 'x-robots-tag': 'noindex ' + marker, 'set-cookie': 'key=' + marker } }]).run();
  assert.equal(check(report, 'indexing-directive').status, 'fail');
  assert.equal(check(report, 'contact-route').status, 'pass');
  assert.equal(check(report, 'tap-to-call').status, 'pass');
  assert.equal(check(report, 'page-title').status, 'pass');
  assert.equal(check(report, 'primary-heading').status, 'pass');
  assert.equal(check(report, 'meta-description').status, 'pass');
  assert.match(report.fixes[0].title, /search/);
  assert.doesNotMatch(JSON.stringify(report), /PRIVATE-VISITOR|5125550123|Jane|\bDoe\b|Oak Lane|Austin|private@|mailto:|tel:|token=|<h1/i);
});

test('empty pages, JavaScript shells, bot challenges, soft errors and partial responses stay unscored', async () => {
  for (const response of [
    { status: 204 }, { status: 206, body: home }, { status: 403 }, { status: 503 }, { body: ' ' },
    { body: '<title>Company</title><div id="root"></div><script>loadApp()</script>' },
    { body: '<main>Loading…</main>' }, { body: '<p>You need to enable JavaScript to run this app.</p>' },
    { body: '<title>Just a moment...</title><div>Enable JavaScript and cookies to continue</div>' },
    { body: '<h1>Access denied</h1><p>Request ID secret-243.</p>' },
    { body: '<h1>Page not found</h1><p>Try our other links.</p>' },
    { body: '<h1>404 - Page not found</h1>' }, { body: '503 Service unavailable' },
    { body: '<main>Please verify you are human.</main>' },
    { body: 'Waiting for a response', headers: { 'cf-mitigated': 'challenge' } },
    { body: home, headers: { 'content-range': 'bytes 0-4/10' } }, { error: 'private connection details secret-243' },
    { body: '%PDF-1.7 file mislabeled as HTML' }, { body: '<p>text</p>' + '<br>'.repeat(20_001) },
    { body: '<div>'.repeat(180) + 'Too deeply nested' },
    { body: '<span ' + 'foo '.repeat(1100) + '>Too many attributes</span>' },
  ]) {
    const report = await fixture([response]).run();
    unscored(report);
    assert.doesNotMatch(JSON.stringify(report), /secret-243/);
  }
});

test('an area code resembling an HTTP status is not treated as a blocked page', async () => {
  for (const number of ['404-555-0123', '503 555 0123', '403.555.0123']) {
    const report = await fixture([{ body: `<p>${number}</p><h1>Water damage restoration</h1>` }]).run();
    assert.equal(report.pages[0].status, 'checked');
    assert.equal(check(report, 'service-clarity').status, 'pass');
    assert.doesNotMatch(JSON.stringify(report), /555/);
  }
});

test('homepage-only redirects allow HTTPS and the exact www or apex pair, with fresh DNS for each hop', async () => {
  for (const [start, destination] of [
    [target, 'https://www.restoration-fixture.com/'],
    ['https://www.restoration-fixture.com', target],
    ['http://restoration-fixture.com', target],
    ['http://restoration-fixture.com', 'https://www.restoration-fixture.com/'],
    ['https://fixture.co.uk/', 'https://www.fixture.co.uk/'],
  ]) {
    const h = fixture([redirect(destination), { body: home }]);
    const report = await h.run(start);
    assert.equal(report.url, destination);
    assert.deepEqual(report.pages, [{ url: destination, status: 'checked' }]);
    assert.equal(check(report, 'https').status, 'pass');
    assert.deepEqual(h.lookups.map(entry => entry.hostname), [new URL(start).hostname, new URL(destination).hostname]);
    assert.deepEqual(h.requests.map(request => request.path), ['/', '/']);
  }
});

test('homepage-only redirects cannot open paths, other tenants, extra subdomains, query strings, encoded actions or downgrades', async () => {
  for (const [source, destination] of [
    [target, '/contact/'], [target, '/home'], [target, 'https://www.restoration-fixture.com/?id=secret-243'],
    [target, 'https://www.restoration-fixture.com/admin/../'], [target, 'https://www.restoration-fixture.com/#fragment'],
    [target, 'https://maps.restoration-fixture.com/'], [target, 'https://www.restoration-fixture.com.other.com/'],
    [target, 'https://www.restoration-fixture.com:443/'], [target, 'https://user:pw@www.restoration-fixture.com/'],
    [target, 'https://www.restoration-fixture.com/%2fcontact'], [target, 'http://www.restoration-fixture.com/'],
    ['https://www.github.io/', 'https://github.io/'], ['https://team.github.io/', 'https://other.github.io/'],
    ['https://team.github.io/', 'https://www.team.github.io/'], ['https://www.shop.fixture.com/', 'https://shop.fixture.com/'],
  ]) {
    const h = fixture([redirect(destination), { body: home }]);
    const report = await h.run(source);
    unscored(report);
    assert.equal(h.requests.length, 1, destination);
    assert.doesNotMatch(JSON.stringify(report), /secret-243/);
  }
});

test('rejected targets cannot cause a lookup, and a private redirect answer gets no second request', async () => {
  for (const source of ['http://localhost', 'file:///tmp/a', '127.0.0.1', 'https://user:pass@fixture.com', 'co.uk', 'github.io']) {
    const h = fixture([{ body: home }]);
    await assert.rejects(h.run(source), { code: 'INVALID_TARGET' });
    assert.equal(h.lookups.length, 0);
  }
  let lookup = 0;
  const h = fixture([redirect('https://www.restoration-fixture.com/'), { body: home }], {
    lookup: async () => ++lookup === 1 ? [ipv4] : [ipv4, { address: '10.0.0.5', family: 4 }],
  });
  unscored(await h.run());
  assert.equal(lookup, 2);
  assert.equal(h.requests.length, 1);
});

test('the validated IPv4 answer is preferred while HTTPS host checks and IPv6-only support remain', async () => {
  for (const [answers, expected] of [[[ipv6, ipv4], ipv4], [[ipv6], ipv6]]) {
    const h = fixture([{ body: home }], { lookup: async () => answers });
    await h.run();
    const [options] = h.requests;
    const selected = await new Promise((resolve, reject) => options.lookup(options.hostname, { all: true },
      (error, results) => error ? reject(error) : resolve(results)));
    assert.deepEqual(selected, [expected]);
    assert.equal(options.servername, new URL(target).hostname);
    assert.equal(options.headers.Host, options.servername);
    assert.equal(options.rejectUnauthorized, true);
    assert.equal(options.agent, false);
    assert.equal(options.headers.Cookie, undefined);
  }
});

test('the 10 second ceiling includes DNS, redirects and processing, with tighter limits respected', async () => {
  assert.equal(HOMEPAGE_LIMITS.totalTimeoutMs, 10_000);
  assert.equal(HOMEPAGE_LIMITS.maxPages, 1);
  assert.ok(Object.isFrozen(HOMEPAGE_LIMITS));
  const h = fixture([redirect('https://www.restoration-fixture.com/'), { stall: true }], {
    limits: { totalTimeoutMs: 20, requestTimeoutMs: 1000 },
  });
  const report = await h.run();
  unscored(report);
  assert.match(report.pages[0].reason, /timed out|time limit/);
  const limited = fixture([{ body: home }], { limits: { maxBytesPerPage: 64 } });
  unscored(await limited.run());
  const tooLarge = fixture([{ body: 'x'.repeat(400_001) }], { limits: { maxBytesPerPage: 800_000, maxTotalBytes: 800_000 } });
  unscored(await tooLarge.run());
});
