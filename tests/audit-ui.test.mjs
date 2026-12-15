import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { buildSync } from 'esbuild';
import { fileURLToPath } from 'node:url';
import { sampleAuditReport } from '../src/data/audit-example.mjs';

// Exercise both UI modules while retaining a deliberately absent file loader.
const script = buildSync({
  entryPoints: [fileURLToPath(new URL('../src/scripts/website-audit.ts', import.meta.url))],
  external: ['../libs/audit-action-plan', '../libs/audit-plan-image'],
  target: 'es2022', format: 'cjs', write: false, bundle: true,
}).outputFiles[0].text;

class Element {
  constructor(tagName = 'div') {
    this.tagName = tagName.toUpperCase(); this.dataset = {}; this.style = {};
    this.children = []; this.attributes = new Map(); this.handlers = new Map();
    this.hidden = false; this.disabled = false; this.value = ''; this.text = '';
    this.fields = new Map(); this.focused = false;
  }
  set textContent(value) { this.text = String(value); this.children = []; }
  get textContent() { return this.text + this.children.map(child => child.textContent).join(''); }
  set innerHTML(_value) { throw new Error('Untrusted report content must never enter innerHTML'); }
  get firstElementChild() { return this.children[0] ?? null; }
  get options() { return this.children; }
  append(...children) { this.children.push(...children); }
  replaceChildren(...children) { this.text = ''; this.children = children; }
  setAttribute(name, value) { this.attributes.set(name, String(value)); }
  removeAttribute(name) { this.attributes.delete(name); }
  addEventListener(name, callback) {
    if (!this.handlers.has(name)) this.handlers.set(name, []);
    this.handlers.get(name).push(callback);
  }
  async dispatch(name) {
    for (const callback of this.handlers.get(name) ?? []) await callback({ preventDefault() {} });
  }
  focus() { this.focused = true; }
  scrollIntoView() { this.scrolled = true; }
  reportValidity() { return true; }
}

const selectors = [
  '[data-audit-example]', '[data-audit-form]', '[data-audit-submit]', '[data-audit-availability]', '[data-audit-error]', '#audit-url',
  '[data-audit-progress]', '#audit-progress-title', '[data-audit-progress-text]', '[data-audit-resume]',
  '[data-audit-resume-text]', '[data-audit-check-again]', '[data-audit-report]', '#audit-report-title',
  '[data-audit-email-form]', '[data-audit-email-submit]', '[data-audit-email-status]', '[data-audit-email-error]',
  "[data-audit-bot='scan']", "[data-audit-bot='report']", '[data-audit-sample]', '[data-audit-stop]',
  '[data-report-kind]', '[data-report-demo]', '[data-report-context]', '[data-report-score]',
  '[data-report-score-caption]', '[data-report-categories]', '[data-report-fixes]', '[data-report-checks]',
  '[data-report-pages]', '[data-report-limitations]', '[data-report-delivery-note]',
  '#wa-website', '#audit-service', '#audit-area', '[data-audit-fixture]', '[data-report-local]',
  '[data-audit-local-banner]', '[data-audit-fixture-field]', '[data-audit-form-title]',
  '[data-audit-form-copy]', '[data-audit-intro-note]', '[data-audit-url-label]', '#audit-url-help',
  '#audit-email-title', '[data-audit-email-label]', '#audit-email', '[data-audit-marketing-field]',
  '#audit-marketing', '[data-audit-email-privacy]', '[data-audit-local-delivery-help]', '[data-audit-email-button-label]',
  '[data-audit-lede]', '[data-audit-panel-eyebrow]',
  '[data-plan-download]', '[data-plan-label]', '[data-plan-status]', '[data-plan-intro]', '[data-plan-invite]',
  '[data-plan-save]', '[data-plan-save-label]', '[data-plan-image]', '[data-plan-image-label]',
  '[data-plan-count]', '[data-plan-progress]', '[data-plan-segments]', '[data-plan-export]', '[data-plan-export-status]',
  '[data-plan-jumps]', '[data-plan-review]', '#action-plan',
  '#personal-review', '[data-review-home]', '[data-review-slot]',
  '[data-audit-print]', '[data-audit-expand]', '.wa-scope-details', '[data-audit-retry-scan]', '[data-audit-retry-report]',
];
const drain = async () => { for (let index = 0; index < 12; index += 1) await Promise.resolve(); };
const descendants = element => element.children.flatMap(child => [child, ...descendants(child)]);
const response = (data, { status = 200, retryAfter } = {}) => ({
  ok: status >= 200 && status < 300, status,
  headers: { get: name => name.toLowerCase() === 'retry-after' ? retryAfter ?? null : null,
    has: name => name.toLowerCase() === 'retry-after' && retryAfter !== undefined },
  json: async () => data,
});

function setup({ enabled = false, reportEnabled = true, reportLink, config, configurationResponse, hash = '', hostname = 'agency.example', handle = () => response({}) } = {}) {
  const elements = new Map(selectors.map(selector => [selector, new Element()]));
  elements.get('[data-audit-example]').textContent = JSON.stringify(sampleAuditReport);
  const app = new Element(); app.querySelector = selector => elements.get(selector) ?? null;
  const document = { querySelector: selector => selector === '[data-website-audit]' ? app : null,
    createElement: tag => new Element(tag), head: new Element('head') };
  elements.get('[data-audit-submit]').append(new Element('span'));
  elements.get('[data-audit-form]').fields = new Map([['service', 'water damage restoration'], ['area', ' Tampa, FL ']]);
  elements.get('[data-audit-email-form]').fields = new Map([['email', ' owner@example.com ']]);
  elements.get('#audit-url').value = 'your-restoration.com';
  for (const selector of ['[data-audit-local-banner]', '[data-audit-fixture-field]', '[data-report-local]', '[data-audit-local-delivery-help]', '[data-audit-form]', '[data-audit-report]', '[data-audit-resume]', '[data-audit-retry-scan]', '[data-audit-retry-report]']) elements.get(selector).hidden = true;
  let now = Date.parse('2026-11-05T12:00:00Z'), nextTimer = 0;
  const timers = new Map(), widgets = new Map(), requests = [], windowHandlers = new Map();
  class ClockDate extends Date { constructor(...args) { super(...(args.length ? args : [now])); } static now() { return now; } }
  const window = {
    location: { hostname, hash, origin: `http://${hostname}:4321` },
    ...(reportLink ? { rrAuditReportLink: reportLink } : {}),
    setTimeout(callback, delay = 0) { const id = ++nextTimer; timers.set(id, { at: now + Number(delay), callback }); return id; },
    clearTimeout(id) { timers.delete(id); },
    addEventListener(name, callback) { windowHandlers.set(name, callback); },
    turnstile: { render(container, options) {
      const kind = container === elements.get("[data-audit-bot='scan']") ? 'scan' : 'report';
      widgets.set(kind, options); return kind;
    }, reset() {} },
  };
  const context = { module: { exports: {} }, document, window, URL, Date: ClockDate, AbortController,
    FormData: class { constructor(form) { this.fields = form.fields; this.form = form; } get(name) {
      if (this.form === elements.get('[data-audit-form]') && ['service', 'area'].includes(name)) return elements.get(`#audit-${name}`).value || this.fields.get(name) || null;
      return this.fields.get(name) ?? null;
    } },
    fetch: async (url, options) => {
      requests.push({ url, options });
      if (requests.length === 1) return configurationResponse ?? response(config ?? { enabled, reportEnabled, mode: enabled ? 'live' : 'disabled', ...(enabled ? { botSiteKey: 'public-site-key' } : {}) });
      return handle(url, options, requests);
    } };
  vm.createContext(context); vm.runInContext(script, context); context.module.exports.setupWebsiteAudit();
  return {
    exports: context.module.exports, app, document, requests, widgets, timers, window,
    get: selector => elements.get(selector),
    solve(kind) { assert.ok(widgets.has(kind), `${kind} security widget is mounted`); widgets.get(kind).callback(`${kind}-verification-token`); },
    async tick(milliseconds) {
      const end = now + milliseconds;
      for (let count = 0; count < 200; count += 1) {
        const next = [...timers].filter(([, timer]) => timer.at <= end).sort((a, b) => a[1].at - b[1].at)[0];
        if (!next) { now = end; await drain(); return; }
        now = next[1].at; timers.delete(next[0]); next[1].callback(); await drain();
      }
      throw new Error('Timer queue exceeded the test safety cap');
    },
    pagehide() { windowHandlers.get('pagehide')?.(); },
    event(name, details) { windowHandlers.get(name)?.(details); },
  };
}

async function scan(ui) {
  await drain(); ui.solve('scan'); await ui.get('[data-audit-form]').dispatch('submit'); await drain();
}

function completeReport(ui, overrides = {}) {
  return { ...structuredClone(sampleAuditReport), url: 'https://real.example/', generatedAt: '2026-11-05T12:00:00Z', ...overrides };
}

test('homepage input accepts a bare domain and rejects credential-bearing or non-HTTP URLs', () => {
  const { normalizeAuditUrl } = setup().exports;
  assert.equal(normalizeAuditUrl(' company.example/#contact '), 'https://company.example/');
  assert.equal(normalizeAuditUrl('http://company.example/'), 'http://company.example/');
  assert.equal(normalizeAuditUrl('company.example/contact/?private=should-not-be-sent#owner'), 'https://company.example/');
  for (const address of ['https://company.example:443/', 'https://127.0.0.1', 'http://[::1]/', 'https://company.example:8181/']) assert.throws(() => normalizeAuditUrl(address));
  for (const url of ['', 'localhost', 'ftp://company.example/', 'https://user:password@company.example/', 'javascript:alert(1)']) {
    assert.throws(() => normalizeAuditUrl(url));
  }
});

test('Retry-After supports dates and seconds without polling before the requested interval', () => {
  const { auditRetryDelay } = setup().exports;
  const now = Date.parse('2026-11-05T12:00:00Z');
  assert.equal(auditRetryDelay('9'), 9000);
  assert.equal(auditRetryDelay('0.5'), 1000);
  assert.equal(auditRetryDelay('Thu, 05 Nov 2026 12:00:15 GMT', now), 15000);
  assert.equal(auditRetryDelay('invalid'), 2500);
  assert.equal(auditRetryDelay(null), 2500);
});

test('private report fragment is removed synchronously before the shared tracking block', () => {
  const page = readFileSync(new URL('../src/pages/website-audit.astro', import.meta.url), 'utf8');
  const layout = readFileSync(new URL('../src/layouts/BaseLayout.astro', import.meta.url), 'utf8');
  const scrubber = page.match(/<script is:inline slot="before-tracking">([\s\S]*?)<\/script>/)?.[1];
  assert.ok(scrubber);
  assert.ok(layout.indexOf('<slot name="before-tracking" />') < layout.indexOf("gtag('config'"));
  let replacement, capture;
  const window = { location: { hash: '#report=job_1&token=private.token', pathname: '/website-audit/', search: '?source=email' },
    addEventListener(name, handler) { if (name === 'hashchange') capture = handler; },
    history: { state: {}, replaceState(_state, _title, url) { replacement = url; } } };
  vm.runInNewContext(scrubber, { window, URLSearchParams });
  assert.equal(replacement, '/website-audit/?source=email');
  assert.equal(window.rrAuditReportLink.jobId, 'job_1');
  assert.equal(window.rrAuditReportLink.accessToken, 'private.token');
  assert.doesNotMatch(replacement, /private|token|report=/);
  delete window.rrAuditReportLink;
  window.location.hash = '#report=another&token=second.private';
  capture();
  assert.equal(window.rrAuditReportLink.jobId, 'another');
  assert.equal(window.rrAuditReportLink.accessToken, 'second.private');
  assert.doesNotMatch(replacement, /private|token|report=/);
});

test('private report links resume with bearer authorization and consume credentials from the global', async () => {
  let ui;
  ui = setup({ enabled: true, reportEnabled: false, reportLink: { jobId: 'job_from_email', accessToken: 'private.token' },
    handle: () => response({ status: 'complete', report: completeReport(ui) }) });
  assert.equal('rrAuditReportLink' in ui.window, false);
  await drain(); await ui.tick(0);
  assert.equal(ui.requests.length, 2);
  assert.equal(ui.requests[1].url, '/.netlify/functions/website-audit?jobId=job_from_email');
  assert.equal(ui.requests[1].options.headers.Authorization, 'Bearer private.token');
  assert.equal(ui.requests[1].options.method, undefined);
  assert.equal(ui.get('[data-audit-report]').hidden, false);
  assert.doesNotMatch(ui.get('[data-report-context]').textContent, /private.token/);
});

test('report parser rejects incomplete results and bounds unknown or oversized data', () => {
  const ui = setup(), report = completeReport(ui, { score: 200 });
  report.categories[0].score = NaN;
  report.checks[0].status = 'invented';
  report.checks[0].evidence = Array.from({ length: 30 }, () => ({ url: 'https://real.example/', text: 'x'.repeat(4000) }));
  report.fixes = Array.from({ length: 40 }, () => report.fixes[0]);
  const parsed = ui.exports.parseAuditReport(report);
  assert.equal(parsed.score, null); assert.equal(parsed.categories[0].score, null);
  assert.equal(parsed.checks[0].status, 'unknown'); assert.equal(parsed.checks[0].evidence.length, 8);
  assert.equal(parsed.checks[0].evidence[0].text.length, 1800); assert.equal(parsed.fixes.length, 3);
  assert.throws(() => ui.exports.parseAuditReport({ version: 1, url: 'https://real.example/' }), /incomplete report/);
  for (const field of ['categories', 'checks', 'pages', 'fixes']) {
    assert.throws(() => ui.exports.parseAuditReport({ ...report, [field]: [] }), /incomplete report/);
  }
});

test('disabled setup offers a fixed fictional sample without submitting or collecting an email', async () => {
  const ui = setup(); await drain();
  assert.equal(ui.get('[data-audit-form]').hidden, true);
  assert.equal(ui.get('[data-audit-submit]').disabled, true);
  assert.match(ui.get('[data-audit-availability]').textContent, /temporarily unavailable/);
  await ui.get('[data-audit-form]').dispatch('submit');
  await ui.get('[data-audit-sample]').dispatch('click');
  assert.equal(ui.requests.length, 1);
  assert.equal(ui.document.head.children.length, 0);
  assert.equal(ui.get('[data-audit-report]').hidden, false);
  assert.match(ui.get('[data-report-kind]').textContent, /fictional/);
  assert.equal(ui.get('[data-plan-download]').hidden, false);
  assert.equal(ui.get('[data-plan-label]').textContent, 'Download sample (PDF)');
  assert.equal(ui.get('[data-plan-invite]').hidden, true, 'disabled scanner never invites a live scan');
  assert.match(ui.get('[data-report-context]').textContent, /https:\/\/example\.test\//);
  assert.doesNotMatch(ui.get('[data-report-context]').textContent, /your-restoration/);
  assert.equal(ui.get('[data-report-demo]').hidden, false);
  assert.equal(ui.get('[data-audit-email-form]').hidden, true);
  assert.equal(ui.get('[data-audit-email-submit]').disabled, true);
  assert.equal(ui.get('#audit-report-title').focused, true);
  assert.equal(ui.get('#audit-report-title').textContent, 'Sample website snapshot.');
  assert.equal(ui.get('#audit-email-title').textContent, 'About report delivery.');
  assert.equal(descendants(ui.get('[data-report-checks]')).filter(node => node.tagName === 'A').length, 0);
});

test('printing includes all evidence and limitations and restores hand-opened checks on cancellation', async () => {
  const ui = setup(); await drain();
  let prints = 0;
  ui.window.print = () => { prints++; };
  await ui.get('[data-audit-print]').dispatch('click');
  assert.equal(prints, 0);
  await ui.get('[data-audit-sample]').dispatch('click');
  const details = ui.get('[data-report-checks]').children;
  const button = ui.get('[data-audit-expand]');
  assert.equal(button.textContent, 'Expand all checks');
  await button.dispatch('click');
  assert.ok(details.every(item => item.open));
  assert.equal(button.textContent, 'Collapse all checks');
  await button.dispatch('click');
  details[0].open = true;
  await ui.get('[data-audit-print]').dispatch('click');
  assert.equal(prints, 1);
  ui.event('beforeprint');
  ui.event('beforeprint');
  assert.ok(details.every(item => item.open));
  assert.equal(ui.get('.wa-scope-details').open, true);
  ui.event('afterprint');
  assert.deepEqual(details.filter(item => item.open), [details[0]]);
  assert.equal(ui.get('.wa-scope-details').open, false);
  assert.equal(ui.requests.length, 1, 'printing has no delivery side effects');
});

test('a missing PDF engine keeps Print usable and never submits the report or a lead', async () => {
  const ui = setup({ config: homepageConfig });
  await drain();
  await ui.get('[data-audit-sample]').dispatch('click');
  assert.equal(ui.get('[data-plan-invite]').hidden, false);
  const download = ui.get('[data-plan-download]');
  // This isolated browser deliberately has no module loader.
  await download.dispatch('click');
  assert.equal(download.disabled, false);
  assert.match(ui.get('[data-plan-status]').textContent, /Choose Print/);
  assert.equal(ui.get('[data-plan-label]').textContent, 'Download sample (PDF)');
  assert.equal(ui.requests.length, 1);
  let count = 0;
  ui.window.print = () => { count++; };
  await ui.get('[data-audit-print]').dispatch('click');
  assert.equal(count, 1);
  await ui.get('#audit-url').dispatch('input');
  await download.dispatch('click');
  assert.equal(ui.get('[data-audit-report]').hidden, true);
  assert.equal(ui.requests.length, 1);
});

test('expired report links stop polling and same-tab private links are consumed only once', async () => {
  const ui = setup({ enabled: true, handle: () => response({ error: 'Expired link' }, { status: 401 }) });
  await drain();
  ui.window.rrAuditReportLink = { jobId: 'another', accessToken: 'second.private' };
  ui.event('hashchange');
  await ui.tick(0);
  assert.equal('rrAuditReportLink' in ui.window, false);
  assert.equal(ui.requests.at(-1).options.headers.Authorization, 'Bearer second.private');
  assert.match(ui.get('[data-audit-error]').textContent, /expired/);
  assert.equal(ui.get('[data-audit-resume]').hidden, true);
  assert.equal(ui.get('[data-audit-progress]').hidden, true);
  ui.event('hashchange');
  await ui.tick(200000);
  assert.equal(ui.requests.length, 2);
});

test('audit form starts with a URL and leaves the personal review separate', () => {
  const page = readFileSync(new URL('../src/pages/website-audit.astro', import.meta.url), 'utf8');
  assert.match(page, /description="Check your restoration homepage[^"\n]*without entering an email\."/);
  assert.match(page, /data-audit-form-title>Scan your homepage\.<\/h2>/);
  assert.match(page, /data-audit-intro-note>See your results here\. No email required\./);
  assert.doesNotMatch(page, /<textarea|type="file"|data-snapshot|paste your homepage|HTML file/i);
  const form = page.match(/<form data-audit-form[\s\S]+?<\/form>/)?.[0];
  assert.match(form, /id="audit-url"[^>]*inputmode="url"/);
  assert.doesNotMatch(form, /type="email"|data-netlify/);
  assert.equal((form.match(/data-audit-detail hidden/g)||[]).length, 2);
  assert.match(form, /data-audit-submit disabled><span>Scan my website<\/span>/);
  assert.equal((form.match(/\sdisabled\b/g)||[]).length, 4);
  assert.ok(page.indexOf("data-website-review") > page.indexOf("data-report-fixes"));
  assert.match(page, /data-audit-sample>View a sample report /);
});

test('pending, disabled, incomplete and failed configurations cannot start remote work', async () => {
  let finishConfiguration;
  const pending = setup({ configurationResponse: new Promise(resolve => { finishConfiguration = resolve; }) });
  for (const ui of [pending, setup(),
    setup({ config: { enabled: true, reportEnabled: true, mode: 'live' } }),
    setup({ config: { enabled: true, reportEnabled: true, mode: 'homepage' } }),
    setup({ config: { enabled: false, reportEnabled: true, mode: 'live', botSiteKey: 'public-key' } }),
    setup({ configurationResponse: response({ message: 'Service unavailable' }, { status: 503 }) })]) {
    await drain();
    if (ui === pending) {
      assert.equal(ui.get('[data-audit-form-title]').textContent, 'Scan your homepage.');
      assert.match(ui.get('[data-audit-availability]').textContent, /Connecting/);
    } else {
      assert.equal(ui.get('[data-audit-form-title]').textContent, 'See a sample report.');
      assert.match(ui.get('[data-audit-availability]').textContent, /temporarily unavailable/);
      assert.equal(ui.get('[data-audit-form]').hidden, true);
    }
    assert.match(ui.get('[data-audit-intro-note]').textContent, /No email required/);
    assert.equal(ui.get('[data-audit-submit]').disabled, true);
    for (const selector of ['#audit-url', '#audit-service', '#audit-area']) assert.equal(ui.get(selector).disabled, true);
    await ui.get('[data-audit-form]').dispatch('submit');
    assert.equal(ui.requests.length, 1); assert.equal(ui.widgets.size, 0);
  }
  finishConfiguration(response({ enabled: false, reportEnabled: false, mode: 'disabled' })); await drain();
});

const homepageConfig = { enabled: true, reportEnabled: false, mode: 'homepage' };
test('the scanner never scrolls or opens a mobile keyboard when a delayed configuration arrives', async () => {
  for (const [mouse, movedOn] of [[false, false], [true, false], [true, true]]) {
    const ui = setup({ hash: '#audit-url', config: homepageConfig });
    const input = ui.get('#audit-url');
    input.value = '';
    ui.document.body = new Element('body');
    ui.document.activeElement = movedOn ? ui.get('[data-audit-sample]') : ui.document.body;
    ui.window.matchMedia = query => ({ matches: mouse && query === '(pointer: fine)' });
    let focusOptions;
    input.focus = options => { focusOptions = options; };
    await drain();
    assert.equal(input.scrolled, undefined);
    assert.equal(focusOptions?.preventScroll, mouse && !movedOn ? true : undefined);
    if (!mouse || movedOn) assert.equal(focusOptions, undefined);
    assert.equal(input.disabled, false);
    assert.equal(ui.requests.length, 1);
  }
});

test('the embedded sample is ready before the scanner responds and stays put after it does', async () => {
  let respond;
  const ui = setup({ hash: '#sample-plan', configurationResponse: new Promise(resolve => { respond = resolve; }) });
  const heading = ui.get('#action-plan');
  assert.equal(heading.focused, true);
  assert.equal(ui.get('[data-audit-report]').hidden, false);
  assert.equal(ui.get('[data-audit-submit]').disabled, true);
  heading.scrolled = false;
  heading.focused = false;
  ui.window.requestAnimationFrame = callback => callback();
  ui.document.activeElement = new Element('input');
  ui.event('load');
  respond(response(homepageConfig));
  await drain();
  assert.equal(heading.scrolled, false);
  assert.equal(heading.focused, false);
  assert.equal(ui.requests.length, 1);
});

test('the homepage sample link opens the interactive plan without scanning or requesting a lead', async () => {
  const ui = setup({ config: homepageConfig });
  ui.window.location.hash = '#sample-plan';
  await drain();
  assert.equal(ui.requests.length, 1, 'only the existing configuration request');
  assert.equal(ui.get('#action-plan').focused, true);
  assert.equal(ui.get('[data-report-demo]').hidden, false);
  assert.equal(ui.get('[data-plan-jumps]').hidden, false);
  assert.equal(ui.get('[data-plan-review]').hidden, true);
  assert.equal(ui.get('[data-plan-export]').hidden, false);
  assert.equal(ui.get('[data-plan-count]').textContent, '0 of 3 complete');
  await ui.get('[data-plan-image]').dispatch('click');
  assert.match(ui.get('[data-plan-export-status]').textContent, /save the PDF/);
  assert.equal(ui.get('[data-plan-image]').disabled, false);
  assert.equal(ui.get('[data-plan-download]').disabled, false);
  assert.equal(ui.requests.length, 1);
});

test('assignments stay with the same in-memory scan, including out-of-order edits and sample switches', async () => {
  const ui = setup({ config: homepageConfig, handle: (_endpoint, { body }) => {
    if (!body) return response({ token: 'once' });
    const { url } = JSON.parse(body);
    return response({ status: 'complete', report: completeReport(ui, { url, pages: [{ url, status: 'checked' }] }) });
  } });
  await drain();
  const form = ui.get('[data-audit-form]');
  const fields = () => descendants(ui.get('[data-report-fixes]')).filter(el => el.tagName === 'INPUT');
  await form.dispatch('submit');
  assert.equal(ui.get('[data-plan-review]').hidden, false);
  assert.equal(fields().length, 9);
  assert.ok(fields().every(field => !field.name && field.autocomplete === 'off'));
  const [, , , owner, due, done] = fields();
  owner.value = 'Team <dispatch>';
  await owner.dispatch('input');
  due.value = '2031-05-12';
  await due.dispatch('input');
  done.checked = true;
  await done.dispatch('change');
  assert.equal(ui.get('[data-plan-count]').textContent, '1 of 3 complete');
  assert.deepEqual(ui.get('[data-plan-segments]').children.map(e => e.dataset.done), ['false', 'true', 'false']);
  const score = ui.get('[data-report-score]').textContent;
  await ui.get('[data-audit-sample]').dispatch('click');
  assert.equal(ui.get('[data-plan-count]').textContent, '0 of 3 complete');
  assert.equal(fields()[3].value, '');
  assert.equal(fields()[4].value, '');
  assert.equal(fields()[5].checked, false);
  fields()[3].value = 'Sample only';
  await fields()[3].dispatch('input');
  await form.dispatch('submit');
  assert.equal(ui.requests.length, 3, 'cached result restored without another scan');
  assert.equal(ui.get('[data-report-score]').textContent, score);
  assert.equal(fields()[3].value, 'Team <dispatch>');
  assert.equal(fields()[4].value, '2031-05-12');
  assert.equal(fields()[5].checked, true);
  fields()[5].checked = false;
  await fields()[5].dispatch('change');
  assert.equal(ui.get('[data-plan-count]').textContent, '0 of 3 complete');
  ui.get('#audit-url').value = 'another.example';
  await ui.get('#audit-url').dispatch('input');
  assert.equal(fields().length, 0);
  assert.equal(ui.get('[data-plan-export]').hidden, true);
  await form.dispatch('submit');
  assert.equal(fields()[3].value, '');
  assert.equal(fields()[4].value, '');
  assert.equal(ui.requests.length, 5);
  assert.doesNotMatch(JSON.stringify(ui.requests), /dispatch|2031-|Sample only/);
});

test('URL alone runs a full homepage check and prefills only the separate optional review', async () => {
  const url = 'https://your-restoration.com/';
  const ui = setup({ config: homepageConfig, handle: (endpoint, options) => {
    if (options.headers['X-Audit-Action'] === 'homepage') {
      assert.equal(options.method, 'POST');
      assert.equal(options.body, undefined);
      return response({ token: 'once' });
    }
    assert.equal(options.headers['X-Audit-Token'], 'once');
    assert.deepEqual(JSON.parse(options.body), { url });
    return response({ status: 'complete', report: completeReport(ui, { url, pages: [{ url, status: 'checked' }] }) });
  } });
  await drain();
  ui.get('[data-audit-form]').fields.clear();
  ui.get('#audit-url').value = 'your-restoration.com/blog?param=private#details';
  assert.equal(ui.get('[data-audit-form]').hidden, false);
  assert.equal(ui.get('[data-audit-submit]').disabled, false);
  assert.equal(ui.get('#audit-service').disabled, true);
  assert.equal(ui.get('#audit-area').disabled, true);
  assert.equal(ui.get('#wa-website').value, '');
  await ui.get('[data-audit-form]').dispatch('submit');
  assert.equal(ui.widgets.size, 0);
  assert.equal(ui.requests.length, 3);
  assert.equal(ui.get('#audit-report-title').textContent, 'Your homepage audit.');
  assert.equal(ui.get('#audit-url').value, 'your-restoration.com');
  assert.equal(ui.get('[data-plan-download]').hidden, false);
  assert.equal(ui.get('[data-plan-label]').textContent, 'Download my plan (PDF)');
  assert.equal(ui.get('[data-review-slot]').firstElementChild, ui.get('#personal-review'));
  assert.equal(ui.get('[data-plan-invite]').hidden, true);
  assert.equal(ui.get('[data-report-fixes]').children.length, 3);
  for (const step of ui.get('[data-report-fixes]').children) assert.match(step.textContent, /You’re done when/);
  assert.equal(ui.get('[data-audit-email-form]').hidden, true);
  assert.equal(ui.get('#wa-website').value, 'https://your-restoration.com');
  assert.equal(ui.get('[data-audit-submit]').disabled, false);
  assert.equal(ui.get('[data-audit-submit]').firstElementChild.textContent, 'Scan my website');
  await ui.get('[data-audit-form]').dispatch('submit');
  assert.equal(ui.requests.length, 3, 'immediate repeat is served from this tab');
  ui.get('#audit-url').value = 'bad new input';
  await ui.get('#audit-url').dispatch('input');
  assert.equal(ui.get('[data-audit-report]').hidden, true);
  assert.equal(ui.get('#wa-website').value, '');
  await ui.get('[data-audit-form]').dispatch('submit');
  assert.equal(ui.requests.length, 3);
  assert.equal(ui.get('[data-audit-report]').hidden, true);
});

test('a changed connection gets one fresh handshake without user input or a duplicate scan', async () => {
  const url = 'https://your-restoration.com/';
  let tickets = 0;
  const ui = setup({ config: homepageConfig, handle: (_, options) => {
    if (options.headers['X-Audit-Action']) return response({ token: 'ticket-' + ++tickets });
    assert.equal(options.headers['X-Audit-Token'], 'ticket-' + tickets);
    assert.deepEqual(JSON.parse(options.body), { url });
    if (tickets === 1) return response({ code: 'NEW_CONNECTION' }, { status: 401 });
    return response({ status: 'complete', report: completeReport(ui, { url, pages: [{ url, status: 'checked' }] }) });
  } });
  await drain();
  await ui.get('[data-audit-form]').dispatch('submit');
  assert.equal(ui.requests.length, 5);
  assert.equal(tickets, 2);
  assert.equal(ui.get('[data-audit-report]').hidden, false);
  assert.equal(ui.get('[data-audit-error]').hidden, true);
  await ui.get('[data-audit-form]').dispatch('submit');
  assert.equal(ui.requests.length, 5);
});

test('never auto-retry limits, ambiguous errors, other session failures, or a second network change', async () => {
  for (const [code, status, retryAfter, requests] of [
    ['NEW_CONNECTION', 401, undefined, 5], ['NEW_CONNECTION', 401, '30', 3],
    ['NEW_CONNECTION', 503, undefined, 3], ['SESSION_REQUIRED', 401, undefined, 3],
    ['VISITOR', 429, '60', 3], ['STORAGE', 503, undefined, 3],
  ]) {
    const ui = setup({ config: homepageConfig, handle: (_, options) => options.headers['X-Audit-Action']
      ? response({ token: 'token' }) : response({ code, error: 'Check failed.' }, { status, retryAfter }) });
    await drain();
    await ui.get('[data-audit-form]').dispatch('submit');
    assert.equal(ui.requests.length, requests, code);
    assert.equal(ui.get('[data-audit-report]').hidden, true);
    assert.match(ui.get('[data-audit-error]').textContent, /Check failed/);
  }
});

test('a blocked homepage never receives a fictional score and the address can be corrected', async () => {
  const ui = setup({ config: homepageConfig, handle: (path,options) => options.headers['X-Audit-Action'] === 'homepage'
    ? response({token:'once'}) : response({code:'UNAVAILABLE',error:'Please check the homepage address.'},{status:422}) });
  await drain();
  await ui.get('[data-audit-form]').dispatch('submit');
  assert.match(ui.get('[data-audit-error]').textContent, /check the homepage/);
  assert.equal(ui.get('[data-audit-report]').hidden, true);
  assert.equal(ui.get('[data-audit-submit]').disabled, false);
  assert.equal(ui.get('#audit-url').readOnly, false);
  assert.equal(ui.requests.length, 3);
});

test('opening a sample while a ticket is pending cancels the scan before any URL leaves', async () => {
  let resolve;
  const ui = setup({ config: homepageConfig, handle: () => new Promise(r => {resolve = r;}) });
  await drain();
  const post = ui.get('[data-audit-form]').dispatch('submit');
  await drain();
  await ui.get('[data-audit-sample]').dispatch('click');
  resolve(response({ token:'late' })); await post;
  assert.equal(ui.requests.length, 2);
  assert.equal(ui.get('#audit-report-title').textContent, 'Sample website snapshot.');
});

test('working scan copy and fields are restored only after confirmed live configuration', async () => {
  let finishConfiguration, ui;
  ui = setup({ configurationResponse: new Promise(resolve => { finishConfiguration = resolve; }), handle: () => response({
    jobId: 'job_live', accessToken: 'live_token', status: 'complete', report: completeReport(ui),
  }) });
  assert.equal(ui.get('[data-audit-submit]').firstElementChild.textContent, 'Scan my website');
  finishConfiguration(response({ enabled: true, reportEnabled: true, mode: 'live', botSiteKey: 'public-key' })); await drain();
  assert.equal(ui.get('[data-audit-form-title]').textContent, 'Start with your homepage.');
  assert.equal(ui.get('[data-audit-form]').hidden, false);
  assert.equal(ui.get('[data-audit-intro-note]').textContent, 'See your results first. Email is optional.');
  assert.match(ui.get('[data-audit-lede]').textContent, /your website giving a property owner/);
  assert.equal(ui.get('[data-audit-submit]').firstElementChild.textContent, 'Check my website');
  assert.equal(ui.get('[data-audit-submit]').disabled, true, 'verification remains required');
  for (const selector of ['#audit-url', '#audit-service', '#audit-area']) assert.equal(ui.get(selector).disabled, false);
  await scan(ui);
  assert.equal(ui.get('#audit-report-title').textContent, 'Your website snapshot.');
  assert.equal(ui.get('#audit-email-title').textContent, 'Send the report to your inbox.');
  await ui.get('[data-audit-sample]').dispatch('click');
  assert.equal(ui.get('#audit-report-title').textContent, 'Sample website snapshot.');
  assert.equal(ui.get('#audit-email-title').textContent, 'About report delivery.');
  const withoutDelivery = setup({ enabled: true, reportEnabled: false }); await drain();
  assert.equal(withoutDelivery.get('[data-audit-intro-note]').textContent, 'See your results here. Email delivery is not available in this setup.');
});

test('verification failures can recover in place with the form and scan details intact', async () => {
  const ui = setup({ enabled: true });
  await drain();
  ui.get('#audit-area').value = 'Tampa, FL';
  ui.widgets.get('scan')['timeout-callback']();
  assert.equal(ui.get('[data-audit-submit]').disabled, true);
  assert.equal(ui.get('[data-audit-retry-scan]').hidden, false);
  await ui.get('[data-audit-retry-scan]').dispatch('click');
  await drain(); ui.solve('scan');
  assert.equal(ui.get('[data-audit-submit]').disabled, false);
  assert.equal(ui.get('[data-audit-error]').hidden, true);
  assert.equal(ui.get('#audit-area').value, 'Tampa, FL');
  ui.get('#audit-area').value = 'owner@example.test';
  await ui.get('[data-audit-form]').dispatch('submit');
  assert.match(ui.get('[data-audit-error]').textContent, /service city/);
  assert.equal(ui.requests.length, 1);
});

test('a pause and browser-history restoration retain the server deadline and the job receipt', async () => {
  let ui;
  ui = setup({ enabled: true, handle: (_url, options) => options.method === 'POST'
    ? response({ jobId: 'job_1', accessToken: 'private_token', status: 'queued' }, { retryAfter: '6' })
    : response({ status: 'complete', report: completeReport(ui) }) });
  await scan(ui);
  await ui.get('[data-audit-stop]').dispatch('click');
  ui.pagehide();
  ui.event('pageshow', { persisted: true });
  await ui.tick(5999);
  const check = ui.get('[data-audit-check-again]');
  assert.equal(check.disabled, true);
  await check.dispatch('click'); assert.equal(ui.requests.length, 2);
  await ui.tick(1);
  assert.equal(check.disabled, false);
  await check.dispatch('click');
  await ui.tick(0);
  assert.equal(ui.requests.length, 3);
  assert.equal(ui.get('[data-audit-report]').hidden, false);
  assert.equal(ui.requests.at(-1).options.redirect, 'error');
  assert.equal(ui.requests.at(-1).options.referrerPolicy, 'no-referrer');
});

test('unconfirmed delivery stops repeat sends and clears the prior choice before the next report', async () => {
  let ui;
  ui = setup({ enabled: true, handle: url => url.endsWith('/audit-report')
    ? response({ code: 'REPORT_PENDING' }, { status: 503 })
    : response({ status: 'complete', jobId: 'job_1', accessToken: 'token', report: completeReport(ui) }) });
  await scan(ui);
  ui.get('#audit-email').value = 'test@example.test';
  ui.get('#audit-marketing').checked = true;
  ui.solve('report');
  await ui.get('[data-audit-email-form]').dispatch('submit');
  assert.match(ui.get('[data-audit-email-error]').textContent, /unconfirmed/);
  assert.equal(ui.get('[data-audit-email-form]').hidden, true);
  assert.equal(ui.get('[data-audit-report]').hidden, false);
  ui.solve('report');
  await ui.get('[data-audit-email-form]').dispatch('submit');
  assert.equal(ui.requests.length, 3);
  await scan(ui);
  assert.equal(ui.get('#audit-marketing').checked, false);
  assert.equal(ui.get('#audit-email').value, '');
});

test('email delivery rate limits apply before another request can use a fresh token', async () => {
  let ui;
  ui = setup({ enabled: true, handle: url => url.endsWith('/audit-report')
    ? response({ error: 'Slow down.' }, { status: 429, retryAfter: '20' })
    : response({ status: 'complete', jobId: 'job_1', accessToken: 'token', report: completeReport(ui) }) });
  await scan(ui); ui.solve('report');
  await ui.get('[data-audit-email-form]').dispatch('submit');
  assert.match(ui.get('[data-audit-email-error]').textContent, /wait 20 seconds/);
  ui.solve('report');
  assert.equal(ui.get('[data-audit-email-submit]').disabled, true);
  await ui.tick(20_000);
  assert.equal(ui.get('[data-audit-email-submit]').disabled, false);
});

test('live evidence remains text and only safe public HTTP links become anchors', async () => {
  let ui;
  ui = setup({ enabled: true, handle: () => {
    const report = completeReport(ui);
    report.checks = [report.checks[0]];
    report.checks[0].label = '<img src=x onerror=alert(1)>';
    report.checks[0].evidence = [
      { url: 'javascript:alert(1)', text: '<script>steal()</script>' },
      { url: 'https://user:secret@real.example/', text: 'Credential-bearing URL' },
      { url: 'https://real.example/contact/', text: 'A real HTML signal' },
    ];
    return response({ jobId: 'job_1', accessToken: 'private_token', status: 'complete', report });
  } });
  await scan(ui);
  const checks = ui.get('[data-report-checks]'), nodes = descendants(checks);
  assert.match(checks.textContent, /<img src=x onerror=alert\(1\)>/);
  assert.match(checks.textContent, /<script>steal\(\)<\/script>/);
  const links = nodes.filter(node => node.tagName === 'A');
  assert.equal(links.length, 1);
  assert.ok(links.every(link => link.href.startsWith('https://') && !link.href.includes('@')));
  assert.equal(links[0].href, 'https://real.example/contact/');
  assert.equal(links[0].target, '_blank'); assert.equal(links[0].rel, 'noopener noreferrer');
  assert.equal(nodes.some(node => node.tagName === 'SCRIPT' || node.tagName === 'IMG'), false);
  assert.equal(ui.get('[data-report-demo]').hidden, true);
});

test('email delivery requires an actual delivered receipt and marketing is a separate optional choice', async () => {
  const page = readFileSync(new URL('../src/pages/website-audit.astro', import.meta.url), 'utf8');
  const consent = page.match(/<input\b[^>]*\bid="audit-marketing"[^>]*>/)?.[0];
  assert.ok(consent, 'a separate marketing preference is visible');
  assert.match(consent, /type="checkbox"/);
  assert.doesNotMatch(consent, /\s(?:checked|required)(?:\s|=|\/?>)/);
  const scanForm = page.match(/<form\b[^>]*data-audit-form[^>]*>([\s\S]*?)<\/form>/)?.[1];
  assert.ok(scanForm); assert.doesNotMatch(scanForm, /type="email"/);
  let ui, delivered = false;
  ui = setup({ enabled: true, handle: (url, options) => url.endsWith('/audit-report')
    ? response({ delivered, message: 'Delivery provider unavailable.' })
    : response({ jobId: 'job_1', accessToken: 'private_token', status: 'complete', report: completeReport(ui) }) });
  await scan(ui); ui.solve('report');
  await ui.get('[data-audit-email-form]').dispatch('submit');
  const firstPayload = JSON.parse(ui.requests.at(-1).options.body);
  assert.equal(firstPayload.marketingConsent, false);
  assert.equal(firstPayload.email, 'owner@example.com'); assert.equal('name' in firstPayload, false);
  assert.equal(firstPayload.jobId, 'job_1'); assert.equal(firstPayload.accessToken, 'private_token');
  assert.equal(firstPayload.botToken, 'report-verification-token');
  assert.equal(ui.get('[data-audit-email-status]').textContent, '');
  assert.match(ui.get('[data-audit-email-error]').textContent, /Delivery provider unavailable/);
  assert.equal(ui.get('[data-audit-email-form]').hidden, false);
  assert.equal(ui.get('[data-audit-email-submit]').disabled, true, 'each attempt needs a fresh security token');
  delivered = true; ui.get('[data-audit-email-form]').fields.set('marketingConsent', 'on'); ui.solve('report');
  await ui.get('[data-audit-email-form]').dispatch('submit');
  assert.equal(JSON.parse(ui.requests.at(-1).options.body).marketingConsent, true);
  assert.match(ui.get('[data-audit-email-status]').textContent, /accepted for delivery/);
  assert.equal(ui.get('[data-audit-email-form]').hidden, true);
  assert.equal(ui.get('[data-audit-email-submit]').disabled, true);
});

test('queued status respects Retry-After and a late response cannot replace the sample', async () => {
  let finishPoll;
  const ui = setup({ enabled: true, handle: (_url, options) => options.method === 'POST'
    ? response({ jobId: 'job_1', accessToken: 'private_token', status: 'queued' }, { retryAfter: '6' })
    : new Promise(resolve => { finishPoll = resolve; }) });
  await scan(ui);
  assert.match(ui.get('#audit-progress-title').textContent, /queued/);
  assert.match(ui.get('[data-audit-progress-text]').textContent, /6 seconds/);
  await ui.tick(5999); assert.equal(ui.requests.length, 2);
  await ui.tick(1); assert.equal(ui.requests.length, 3);
  const poll = ui.requests.at(-1);
  assert.equal(poll.url, '/.netlify/functions/website-audit?jobId=job_1');
  assert.equal(poll.options.headers.Authorization, 'Bearer private_token');
  await ui.get('[data-audit-sample]').dispatch('click');
  assert.equal(poll.options.signal.aborted, true);
  finishPoll(response({ status: 'complete', report: completeReport(ui) })); await drain();
  assert.match(ui.get('[data-report-kind]').textContent, /fictional/);
  assert.match(ui.get('[data-report-context]').textContent, /example\.test/);
  assert.equal(ui.get('[data-audit-progress]').hidden, true);
});

test('automatic polling is bounded and offers a manual status check without losing the job', async () => {
  const ui = setup({ enabled: true, handle: (_url, options) => response({
    ...(options.method === 'POST' ? { jobId: 'job_1', accessToken: 'private_token' } : {}), status: 'queued',
  }, { retryAfter: '1' }) });
  await scan(ui); await ui.tick(30_000);
  assert.equal(ui.requests.filter(request => request.url.includes('?jobId=')).length, 24);
  assert.equal(ui.get('[data-audit-progress]').hidden, true);
  assert.equal(ui.get('[data-audit-resume]').hidden, false);
  assert.match(ui.get('[data-audit-resume-text]').textContent, /Automatic checks have stopped/);
  assert.equal(ui.get('[data-audit-check-again]').hidden, false);
  await ui.tick(180_000);
  assert.equal(ui.requests.length, 26, 'no background polls continue after the cap');
});

test('server cooldown is visible and report delivery capability stays independent from scanning', async () => {
  let ui;
  ui = setup({ enabled: true, reportEnabled: false, handle: () => response({ jobId: 'job_1', accessToken: 'private_token', status: 'complete', report: completeReport(ui) }) });
  await scan(ui);
  assert.equal(ui.get('[data-audit-email-form]').hidden, true);
  assert.equal(ui.widgets.has('report'), false);
  assert.match(ui.get('[data-report-delivery-note]').textContent, /not available in this setup/);
  const limited = setup({ enabled: true, handle: () => response({ error: 'Please slow down.' }, { status: 429, retryAfter: '10' }) });
  await scan(limited);
  assert.match(limited.get('[data-audit-error]').textContent, /Please slow down/);
  assert.match(limited.get('[data-audit-error]').textContent, /wait 10 seconds/);
  limited.solve('scan'); assert.equal(limited.get('[data-audit-submit]').disabled, true);
  await limited.tick(10_000); assert.equal(limited.get('[data-audit-submit]').disabled, false);
});

const fixtures = [
  { url: 'http://fixture.test/water/', label: 'Water restoration · clear contact', service: 'water damage restoration', area: 'Example City, FL' },
  { url: 'http://fixture.test/fire/', label: 'Fire restoration · contact gaps', service: 'fire damage restoration', area: 'Example County, FL' },
];
const localConfig = overrides => ({ enabled: true, reportEnabled: true, mode: 'local', localPreview: true, fixtures, ...overrides });

test('local bypass requires an exact loopback hostname and the explicit server flags', async () => {
  const { isTrustedLocalPreview } = setup().exports;
  for (const hostname of ['localhost', '127.0.0.1', '[::1]']) assert.equal(isTrustedLocalPreview(hostname, localConfig()), true);
  for (const hostname of ['localhost.example.com', 'example.localhost', '127.0.0.2', '::1', 'agency.example', 'LOCALHOST', 'localhost.']) {
    assert.equal(isTrustedLocalPreview(hostname, localConfig()), false, hostname);
  }
  for (const override of [{ localPreview: false }, { enabled: false }, { mode: 'live' }, { localPreview: 'true' }]) {
    assert.equal(isTrustedLocalPreview('localhost', localConfig(override)), false);
  }
  for (const options of [{ hostname: 'agency.example', config: localConfig({ botSiteKey: 'should-not-mount' }) },
    { hostname: 'localhost', config: localConfig({ localPreview: false }) }]) {
    const ui = setup(options); await drain();
    assert.equal(ui.get('[data-audit-submit]').disabled, true);
    assert.equal(ui.get('[data-audit-local-banner]').hidden, true);
    assert.equal(ui.widgets.size, 0); assert.equal(ui.document.head.children.length, 0);
    assert.match(ui.get('[data-audit-availability]').textContent, /unavailable on this address/);
    await ui.get('[data-audit-form]').dispatch('submit');
    assert.equal(ui.requests.length, 1);
  }
});

test('local fixture selection fills fields and runs the scanner without loading external verification', async () => {
  let ui;
  ui = setup({ hostname: 'localhost', config: localConfig({ csrfToken: 'local-csrf-proof' }), handle: () => response({
    jobId: 'fixture_job', accessToken: 'fixture_token', status: 'complete', report: completeReport(ui, { url: fixtures[1].url }),
  }) });
  await drain();
  assert.equal(ui.get('[data-audit-local-banner]').hidden, false);
  assert.equal(ui.get('[data-audit-fixture-field]').hidden, false);
  assert.equal(ui.get('[data-audit-form-title]').textContent, 'Try a local fixture website.');
  for (const selector of ['#audit-url', '#audit-service', '#audit-area']) assert.equal(ui.get(selector).disabled, false);
  assert.equal(ui.get('[data-audit-fixture]').children.length, 2);
  assert.equal(ui.get('#audit-url').value, fixtures[0].url);
  assert.equal(ui.get('#audit-url').readOnly, true);
  assert.equal(ui.get('#audit-service').value, fixtures[0].service);
  assert.equal(ui.get('#audit-area').value, fixtures[0].area);
  ui.get('[data-audit-fixture]').value = '1'; await ui.get('[data-audit-fixture]').dispatch('change');
  assert.equal(ui.get('#audit-url').value, fixtures[1].url);
  assert.equal(ui.get('#audit-service').value, fixtures[1].service);
  assert.equal(ui.get('#audit-area').value, fixtures[1].area);
  assert.equal(ui.get('[data-audit-submit]').disabled, false);
  await ui.get('[data-audit-form]').dispatch('submit'); await drain();
  const scan = ui.requests[1];
  assert.deepEqual(JSON.parse(scan.options.body), { url: fixtures[1].url, service: fixtures[1].service, area: fixtures[1].area, botToken: 'local-preview' });
  assert.equal(scan.options.headers['X-Audit-Preview-CSRF'], 'local-csrf-proof');
  assert.match(ui.get('[data-report-kind]').textContent, /Local fixture scan/);
  assert.equal(ui.get('[data-report-local]').hidden, false);
  assert.equal(ui.get('[data-report-demo]').hidden, true);
  assert.equal(ui.get('#audit-report-title').textContent, 'Local fixture website snapshot.');
  assert.equal(ui.get('[data-plan-download]').hidden, true);
  assert.equal(ui.get('#audit-email-title').textContent, 'Keep a local report copy.');
  assert.equal(ui.widgets.size, 0); assert.equal(ui.document.head.children.length, 0);
  assert.equal(descendants(ui.get('[data-report-checks]')).some(element => element.tagName === 'A'), false);
  assert.equal(ui.get('[data-audit-email-submit]').disabled, false);
  assert.equal(ui.get('[data-audit-email-button-label]').textContent, 'Save report locally');
  assert.equal(ui.get('[data-audit-marketing-field]').hidden, true);
  assert.equal(ui.get('#audit-marketing').disabled, true);
  assert.equal(ui.get('[data-audit-email-privacy]').hidden, true);
  assert.equal(ui.get('[data-audit-local-delivery-help]').hidden, false);
  assert.match(ui.get('[data-report-delivery-note]').textContent, /No email is sent/);
});

test('local UI rejects changed fixture URLs and an empty fixture list without a scan request', async () => {
  const ui = setup({ hostname: '127.0.0.1', config: localConfig() }); await drain();
  ui.get('#audit-url').value = 'https://unlisted.example/';
  await ui.get('[data-audit-form]').dispatch('submit');
  assert.equal(ui.requests.length, 1);
  assert.match(ui.get('[data-audit-error]').textContent, /included preview website/);
  const empty = setup({ hostname: '[::1]', config: localConfig({ fixtures: [{ url: 'javascript:alert(1)', label: 'Invalid', service: 'water', area: 'FL' }] }) }); await drain();
  assert.equal(empty.get('[data-audit-submit]').disabled, true);
  assert.match(empty.get('[data-audit-availability]').textContent, /No preview fixtures/);
  await empty.get('[data-audit-form]').dispatch('submit'); assert.equal(empty.requests.length, 1);
});

test('local saves require a local receipt and a same-origin outbox URL, and never request marketing', async () => {
  let ui, receipt = { delivered: true };
  ui = setup({ hostname: 'localhost', config: localConfig(), handle: (url) => url.endsWith('/audit-report') ? response(receipt)
    : response({ jobId: 'fixture_job', accessToken: 'fixture_token', status: 'complete', report: completeReport(ui) }) });
  await drain(); await ui.get('[data-audit-form]').dispatch('submit'); await drain();
  ui.get('[data-audit-email-form]').fields.set('marketingConsent', 'on');
  await ui.get('[data-audit-email-form]').dispatch('submit');
  assert.match(ui.get('[data-audit-email-error]').textContent, /local report save was not confirmed/);
  assert.equal(ui.get('[data-audit-email-form]').hidden, false);
  assert.equal(ui.get('[data-audit-email-submit]').disabled, false, 'local attempts do not require an external widget');
  receipt = { previewSaved: true, previewReportUrl: 'https://external.example/__audit-preview/outbox/opaque' };
  await ui.get('[data-audit-email-form]').dispatch('submit');
  assert.match(ui.get('[data-audit-email-error]').textContent, /local report save was not confirmed/);
  receipt = { previewSaved: true, previewReportUrl: '/__audit-preview/outbox/local_123-opaque', message: 'Saved locally; no email sent' };
  await ui.get('[data-audit-email-form]').dispatch('submit');
  const payload = JSON.parse(ui.requests.at(-1).options.body);
  assert.equal(payload.botToken, 'local-preview'); assert.equal(payload.marketingConsent, false);
  assert.match(ui.get('[data-audit-email-status]').textContent, /Saved locally; no email sent/);
  assert.doesNotMatch(ui.get('[data-audit-email-status]').textContent, /accepted for delivery|inbox/);
  const link = ui.get('[data-audit-email-status]').children.find(element => element.tagName === 'A');
  assert.equal(link.href, '/__audit-preview/outbox/local_123-opaque');
  assert.equal(ui.get('[data-audit-email-form]').hidden, true);
  assert.equal(ui.get('[data-audit-email-submit]').disabled, true);
});

test('outbox receipt links permit relative or same-origin opaque paths only', () => {
  const { localReportHref } = setup().exports;
  const origin = 'http://localhost:4321';
  assert.equal(localReportHref('/__audit-preview/outbox/opaque_1', origin), '/__audit-preview/outbox/opaque_1');
  assert.equal(localReportHref(`${origin}/__audit-preview/outbox/opaque_1`, origin), '/__audit-preview/outbox/opaque_1');
  for (const href of ['//evil.example/__audit-preview/outbox/id', 'javascript:alert(1)', '/schedule/', '/__audit-preview/outbox/', '/__audit-preview/outbox/id?token=secret', '/__audit-preview/outbox/id#secret', 'http://user:pass@localhost:4321/__audit-preview/outbox/id']) {
    assert.equal(localReportHref(href, origin), null, href);
  }
});

test('a local preview receipt cannot satisfy live email delivery even if delivered is also true', async () => {
  let ui;
  ui = setup({ enabled: true, handle: url => url.endsWith('/audit-report')
    ? response({ delivered: true, previewSaved: true, previewReportUrl: '/__audit-preview/outbox/opaque', message: 'Saved locally; no email sent' })
    : response({ jobId: 'live_job', accessToken: 'live_token', status: 'complete', report: completeReport(ui) }) });
  await scan(ui); ui.solve('report'); await ui.get('[data-audit-email-form]').dispatch('submit');
  assert.match(ui.get('[data-audit-email-error]').textContent, /local preview receipt/);
  assert.equal(ui.get('[data-audit-email-status]').textContent, '');
  assert.equal(ui.get('[data-audit-email-form]').hidden, false);
});

test('local quota errors remain visible and honor the server retry interval', async () => {
  const ui = setup({ hostname: 'localhost', config: localConfig(), handle: () => response({ error: 'Local preview allows 3 scans per IP each day.' }, { status: 429, retryAfter: '60' }) });
  await drain(); await ui.get('[data-audit-form]').dispatch('submit');
  assert.match(ui.get('[data-audit-error]').textContent, /3 scans per IP each day/);
  assert.match(ui.get('[data-audit-error]').textContent, /wait 60 seconds/);
  assert.equal(ui.get('[data-audit-submit]').disabled, true);
  await ui.tick(60_000); assert.equal(ui.get('[data-audit-submit]').disabled, false);
  assert.equal(ui.widgets.size, 0);
});
