import test from 'node:test';
import assert from 'node:assert/strict';
import { pageMarkdown } from '../scripts/lib/page-markdown.mjs';

const page = body => `<!doctype html><html>
  <head>
    <link rel="preload" as="image" media="(width > 600px)" href="/private-asset.avif">
    <link rel="canonical" href="https://example.org/guide/">
    <title>Duplicate title</title>
  </head>
  <body>
    <header><form>Outside form</form></header>
    <main><h1>Water <span>&amp; fire</span></h1>${body}</main>
    <footer>Repeated footer</footer>
  </body>
</html>`;

test('Markdown starts with the main heading and keeps sentences, sections and source links intact', () => {
  const result = pageMarkdown(page(`
    <nav>Contents</nav>
    <h2>Lead costs</h2>
    <p>It costs <strong>$120</strong> per lead. <a href="/proof/#jobs">Review jobs</a>.</p>
    <p>Use <a href="https://example.com/data?x=1&amp;y=2">the source</a>.</p>
    <ol><li>Record costs</li><li>Check jobs</li></ol>
  `));
  assert.equal(result, [
    '# Water & fire',
    '[View this page on the website](https://example.org/guide/)',
    '## Lead costs',
    'It costs $120 per lead. [Review jobs](https://example.org/proof/#jobs).',
    'Use [the source](https://example.com/data?x=1&y=2).',
    '1. Record costs\n1. Check jobs',
  ].join('\n\n') + '\n');
});

test('Markdown preserves a collapsed answer and static calculator instructions without form noise', () => {
  const result = pageMarkdown(page(`
    <h3><button aria-controls="a">Which charges?</button></h3>
    <div hidden data-sw-accordion-content id="a"><p>Include fees.</p></div>
    <div hidden data-worksheet="roi">Empty amounts</div>
    <form><label>Do not fill this out</label></form>
    <button>Reset example</button><svg>Icon name</svg>
    <script>scriptText</script><style>styleText</style>
    <noscript>Divide by booked jobs.</noscript>
    <details><summary>Who can help?</summary><p>Ask the office.</p></details>
  `));
  assert.match(result, /### Which charges\?\n\nInclude fees\./);
  assert.match(result, /Divide by booked jobs\.\n\nWho can help\?\n\nAsk the office\./);
  assert.doesNotMatch(result, /fill this out|Empty amounts|Reset example|Icon name|scriptText|styleText/);
});

test('Markdown tables retain cell boundaries, comparison values and safe destinations', () => {
  const result = pageMarkdown(page(`
    <table><thead><tr><th>Cost</th><th>Value</th></tr></thead>
      <tbody><tr><td>Media | management</td><td>$400</td></tr></tbody></table>
    <a href="javascript:void(0)">Plain text</a><a href="source(1)">Details</a>
  `));
  assert.ok(result.includes('| Cost | Value |\n| --- | --- |\n| Media \\| management | $400 |'));
  assert.ok(result.includes('[Details](https://example.org/guide/source%281%29)'));
  assert.doesNotMatch(result, /javascript:/);
});

test('a sitemap page missing its primary content or heading fails clearly', () => {
  assert.throws(() => pageMarkdown('<p>Unstructured</p>'), /main content and a canonical/);
  assert.throws(() => pageMarkdown(page('').replace(/<h1>.*<\/h1>/, '')), /page heading/);
});
