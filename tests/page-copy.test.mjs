import test from 'node:test';
import assert from 'node:assert/strict';
import { checkPageCopy, withEditorialDates } from '../scripts/lib/page-copy.mjs';

const page = '<title>Water Damage PPC | R&amp;R</title><meta name="description" content="Track leads from Google Ads."><h1>Water damage<br>campaigns</h1>';

test('metadata checks use rendered text and ignore SVG titles and inert templates', () => {
  const inventory = new Map();
  const html = page + '<svg><title>Icon</title></svg><template><h1>Other</h1></template>';
  assert.deepEqual(checkPageCopy(html, '/a/', inventory), []);
  assert.equal(checkPageCopy(page.replace('<br>', '  '), '/b/', inventory).length, 3);
  assert.deepEqual(checkPageCopy('<meta name="robots" content="noindex,follow">' + page, '/c/', inventory), []);
});

test('missing, ambiguous, empty and broken page copy fails the static build check', () => {
  for (const broken of [
    page.replace('<title>Water Damage PPC | R&amp;R</title>', ''),
    page + '<meta name="description" content="Another description">',
    page.replace('Water damage<br>campaigns', ' '),
    ...['and grow your.', 'and grow.', 'tracking built specifically for.', 'ratings across.', 'restoration companies generate more.']
      .map(fragment => page.replace('Google Ads.', fragment)),
    page.replace('Water Damage PPC', 'undefined'),
  ]) assert.ok(checkPageCopy(broken, '/bad/', new Map()).length);
});

test('complete descriptions and titles pass without being shortened or padded', () => {
  const copy = page.replace('Google Ads.', 'Google Ads. '.repeat(20)).replace('Water Damage PPC', 'Detailed campaign overview '.repeat(5));
  assert.deepEqual(checkPageCopy(copy, '/long/', new Map()), []);
});

test('sitemap dates come from the rendered page, preserve other tags and are stable across build passes', () => {
  const url = 'https://example.test/resources/guide/';
  const json = value => '<script type="application/ld+json">' + JSON.stringify(value) + '</script>';
  const html = page + json({ '@type': 'WebPage', url, dateModified: '2026-12-07T13:00:00.000Z' })
    + json({ '@type': 'Organization', url, dateModified: '2026-01-02' });
  const dates = new Map();
  assert.deepEqual(checkPageCopy(html, '/guide/', new Map(), dates), []);
  const xml = '<urlset><url><loc>' + url + '</loc><lastmod>2026-08-10</lastmod><priority>0.5</priority></url><url><loc>https://example.test/</loc></url></urlset>';
  const result = withEditorialDates(xml, dates);
  assert.equal(result, xml.replace('2026-08-10', '2026-12-07'));
  assert.equal(withEditorialDates(result, dates), result);
  dates.set(url, '2026-12-14');
  assert.equal(withEditorialDates(xml, dates), xml.replace('2026-08-10', '2026-12-14'));
  dates.set(url, '2026-02-30');
  assert.throws(() => withEditorialDates(xml, dates), /Invalid editorial date/);
  const invalid = page + '<script type="application/ld+json">{</script>';
  assert.match(checkPageCopy(invalid, '/bad/', new Map(), dates).join(), /malformed JSON-LD/);
});
