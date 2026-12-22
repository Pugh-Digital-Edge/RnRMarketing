import { parse } from 'parse5';

const omit = new Set([
  'script', 'style', 'template', 'nav', 'footer', 'form', 'input', 'select',
  'textarea', 'svg', 'video', 'iframe', 'picture', 'img', 'h1',
]);
const blocks = new Set([
  'section', 'article', 'aside', 'div', 'p', 'header', 'details', 'summary',
  'ul', 'ol', 'dl', 'dd', 'figure', 'figcaption', 'address', 'noscript',
]);
const attr = (node, name) => node.attrs?.find(a => a.name === name)?.value;
const compact = text => text.replace(/\s+/g, ' ').trim();
const block = text => text.trim() ? '\n\n' + text.trim() + '\n\n' : '';

function first(node, predicate) {
  if (predicate(node)) return node;
  for (const child of node.childNodes ?? []) {
    const match = first(child, predicate);
    if (match) return match;
  }
}

function link(label, href, base) {
  if (!href || !label) return label;
  const url = new URL(href, base);
  if (!['https:', 'http:', 'mailto:', 'tel:'].includes(url.protocol)) return label;
  const destination = url.href.replaceAll('(', '%28').replaceAll(')', '%29');
  return '[' + label.replace(/[[\]]/g, '\\$&') + '](' + destination + ')';
}

// Keep static text, sources and expandable answers. Interactive controls have
// no meaningful state in a Markdown reader, so use their no-script guidance.
export function pageMarkdown(html) {
  const doc = parse(html, { scriptingEnabled: false });
  const main = first(doc, n => n.tagName === 'main');
  const canonical = attr(first(doc, n => n.tagName === 'link' && attr(n, 'rel') === 'canonical') ?? {}, 'href');
  if (!main || !canonical) throw new Error('Expected main content and a canonical URL for Markdown');

  function children(node, plain = false) {
    return (node.childNodes ?? []).map(child => render(child, plain)).join('');
  }

  function table(node) {
    const rows = [];
    for (const part of node.childNodes) {
      if (!['thead', 'tbody', 'tfoot'].includes(part.tagName)) continue;
      for (const row of part.childNodes.filter(n => n.tagName === 'tr')) {
        const cells = row.childNodes.filter(n => n.tagName === 'td' || n.tagName === 'th');
        const values = cells.map(cell => compact(children(cell)).replaceAll('|', '\\|'));
        rows.push('| ' + values.join(' | ') + ' |');
        if (rows.length === 1) rows.push('| ' + values.map(() => '---').join(' | ') + ' |');
      }
    }
    const caption = node.childNodes.find(n => n.tagName === 'caption');
    return (caption ? block(children(caption)) : '') + block(rows.join('\n'));
  }

  function render(node, plain) {
    if (node.nodeName === '#text') return node.value.replace(/\s+/g, ' ');
    const tag = node.tagName;
    if (!tag || omit.has(tag) || attr(node, 'aria-hidden') === 'true') return '';
    if (attr(node, 'hidden') !== undefined && attr(node, 'data-sw-accordion-content') === undefined) return '';
    if (tag === 'button' && !attr(node, 'aria-controls')) return '';
    if (tag === 'br') return plain ? ' ' : '\n';
    if (tag === 'wbr') return '';
    if (plain) return blocks.has(tag) || /^h[2-6]$/.test(tag) ? ' ' + children(node, true) + ' ' : children(node, true);
    if (tag === 'a') return link(compact(children(node, true)), attr(node, 'href'), canonical);
    if (tag === 'table') return table(node);
    if (/^h[2-6]$/.test(tag)) {
      const text = compact(children(node));
      return text ? block('#'.repeat(Number(tag[1])) + ' ' + text) : '';
    }
    const text = children(node);
    if (tag === 'li') return compact(text) ? '\n' + (node.parentNode.tagName === 'ol' ? '1. ' : '- ') + compact(text) : '';
    if (tag === 'dt') return block('**' + compact(text) + '**');
    if (tag === 'blockquote') return block('> ' + compact(text));
    if (blocks.has(tag)) return block(text);
    return text;
  }

  const heading = first(main, n => n.tagName === 'h1');
  const title = heading && compact(children(heading, true));
  if (!title) throw new Error('Missing Markdown page heading for ' + canonical);
  const body = children(main)
    .replace(/\)\[/g, ') [')
    .replace(/[ \t]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return '# ' + title + '\n\n' + link('View this page on the website', canonical, canonical) + '\n\n' + body + '\n';
}
