import { parse } from 'parse5';

const normalize = value => value.replace(/\s+/g, ' ').trim();
const attr = (node, key) => node.attrs?.find(({ name }) => name === key)?.value ?? '';
const contents = node => node.nodeName === '#text' ? node.value
  : node.tagName === 'br' ? ' ' : (node.childNodes ?? []).map(contents).join('');

// Check the rendered HTML, including CMS entries and every service/specialty pair.
// Avoid character-count cutoffs. Search engines choose their own display lengths.
export function checkPageCopy(html, path, inventory, pageDates) {
  const fields = { title: [], description: [], h1: [] };
  const problems = [];
  let noindex = false;
  function visit(node) {
    const name = node.tagName;
    if (pageDates && name === 'script' && attr(node, 'type') === 'application/ld+json') {
      try {
        const schema = JSON.parse(contents(node));
        if (schema?.['@type'] === 'WebPage' && schema.url && schema.dateModified) {
          pageDates.set(schema.url, schema.dateModified);
        }
      } catch {
        problems.push(`${path}: malformed JSON-LD`);
      }
    }
    if (name === 'svg' || name === 'template' || name === 'script' || name === 'style') return;
    if (name === 'title' || name === 'h1') fields[name].push(normalize(contents(node)));
    if (name === 'meta') {
      const key = attr(node, 'name').toLowerCase();
      const content = normalize(attr(node, 'content'));
      if (key === 'description') fields.description.push(content);
      if (key === 'robots' && /\b(noindex|none)\b/i.test(content)) noindex = true;
    }
    node.childNodes?.forEach(visit);
  }
  visit(parse(html));
  for (const [name, values] of Object.entries(fields)) {
    if (values.length !== 1 || !values[0]) {
      problems.push(`${path}: expected one nonempty ${name}`);
      continue;
    }
    const value = values[0];
    if (/\[object Object\]|\bundefined\b|\$\{[^}]+\}/.test(value)) {
      problems.push(`${path}: unresolved value in ${name}`);
    }
    if (name === 'description' && /\b(?:and grow(?: your)?|tracking built specifically for|ratings across|restoration companies generate more)\.$/i.test(value)) {
      problems.push(`${path}: incomplete description`);
    }
    if (noindex) continue;
    const key = name + '|' + value.toLowerCase();
    const previous = inventory.get(key);
    if (previous && previous !== path) problems.push(`${path}: same ${name} as ${previous}`);
    else inventory.set(key, path);
  }
  return problems;
}

// Astro emits one <loc> per page. Replace old values on a second build pass and
// leave entries without a verified editorial date undated. Never use build time.
export function withEditorialDates(xml, pageDates) {
  return xml.replace(/<url>([\s\S]*?)<\/url>/g, (entry) => {
    const clean = entry.replace(/<lastmod>[^<]*<\/lastmod>/g, '');
    return clean.replace(/<loc>([^<]+)<\/loc>/, (loc, href) => {
      const stamp = pageDates.get(href.replaceAll('&amp;', '&'));
      if (!stamp) return loc;
      const date = new Date(stamp);
      if (!/^\d{4}-\d{2}-\d{2}(?:T|$)/.test(stamp) || !Number.isFinite(date.getTime())
          || date.toISOString().slice(0, 10) !== stamp.slice(0, 10)) {
        throw new Error(`Invalid editorial date for ${href}`);
      }
      return loc + `<lastmod>${stamp.slice(0, 10)}</lastmod>`;
    });
  });
}
