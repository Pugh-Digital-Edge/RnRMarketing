import { defaultTreeAdapter, parse } from 'parse5';
import { HOMEPAGE_RETRY_MINUTES } from './report-policy.mjs';

const CATEGORY_DEFINITIONS = [
  { id: 'mobile-contact', label: 'Mobile contact' },
  { id: 'service-location', label: 'Services & locations' },
  { id: 'trust', label: 'Customer trust' },
  { id: 'search-technical', label: 'Search visibility' },
];

export function cleanText(value, length = 220) {
  return String(value || '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]/gu, ' ')
    .replace(/[<>]/g, '').replace(/\s+/gu, ' ').trim().slice(0, length);
}

const excluded = new Set(['script', 'style', 'noscript', 'template', 'svg', 'canvas', 'iframe', 'object', 'head']);
const attributes = node => Object.fromEntries((node.attrs || []).map(attribute => [attribute.name, attribute.value]));
const isHidden = attrs => 'hidden' in attrs || attrs['aria-hidden'] === 'true' || /(?:display\s*:\s*none|visibility\s*:\s*hidden)/i.test(attrs.style || '');

function isContactForm(node, attrs) {
  if (attrs.role === 'search' || /\b(?:search|newsletter|subscribe|login|sign-in)\b/i.test(`${attrs.id || ''} ${attrs.name || ''} ${attrs.action || ''}`)) return false;
  if (/\b(?:contact|quote|estimate|inquiry|enquiry)\b/i.test(`${attrs.id || ''} ${attrs.name || ''} ${attrs['aria-label'] || ''} ${attrs.action || ''}`)) return true;
  const stack = [...(node.childNodes || [])];
  let contactField = false;
  let messageField = false;
  let visited = 0;
  while (stack.length && ++visited < 10_000) {
    const child = stack.pop();
    const childAttrs = attributes(child);
    if (isHidden(childAttrs)) continue;
    if (child.tagName === 'input' && (['email', 'tel'].includes(childAttrs.type) || /^(?:email|phone|telephone)$/i.test(childAttrs.name || ''))) contactField = true;
    if (child.tagName === 'textarea') messageField = true;
    for (const descendant of child.childNodes || []) stack.push(descendant);
  }
  return contactField && messageField;
}

function elementText(node) {
  const stack = [node];
  const parts = [];
  let length = 0;
  let visited = 0;
  while (stack.length && length < 1500 && ++visited < 10_000) {
    const current = stack.pop();
    if (current.nodeName === '#text') { parts.push(current.value); length += current.value.length; continue; }
    if (excluded.has(current.tagName) || isHidden(attributes(current))) continue;
    for (const child of [...(current.childNodes || [])].reverse()) stack.push(child);
  }
  return cleanText(parts.join(' '), 1200);
}

/** Parse bounded, inert HTML; no content is passed to a model or rendered. */
export function inspectHtml(html, headers = {}, maxDepth = 0) {
  let depth = 0;
  const document = parse(html, maxDepth ? { treeAdapter: {
    ...defaultTreeAdapter,
    onItemPush() { if (++depth > maxDepth) throw new Error('HTML nesting limit exceeded.'); },
    onItemPop() { depth--; },
  } } : undefined);
  const stack = [{ node: document, visible: true, inBody: false }];
  const parts = [];
  const facts = { title: '', description: '', viewport: '', robots: [], h1s: [], links: [], body: '', hasForm: false, companySections: [] };
  let visited = 0;
  while (stack.length) {
    if (++visited > 35_000) throw new Error('HTML complexity limit exceeded.');
    const { node, visible, inBody } = stack.pop();
    const attrs = attributes(node);
    const tag = node.tagName;
    const body = inBody || tag === 'body';
    const shown = visible && !isHidden(attrs) && !excluded.has(tag);
    if (tag === 'title' && !facts.title) facts.title = elementText(node);
    if (tag === 'meta') {
      const name = (attrs.name || '').toLowerCase();
      if (name === 'description') facts.description = cleanText(attrs.content, 500);
      if (name === 'viewport') facts.viewport = cleanText(attrs.content, 400_000);
      if (['robots', 'googlebot', 'bingbot'].includes(name)) facts.robots.push(cleanText(attrs.content, 400_000));
    }
    if (shown && body) {
      if (node.nodeName === '#text') parts.push(node.value);
      if (tag === 'h1' && facts.h1s.length < 10) {
        const heading = elementText(node);
        if (heading) facts.h1s.push(heading);
      }
      if (['h1', 'h2', 'h3'].includes(tag)) {
        const text = elementText(node);
        if (/\b(?:about (?:us|our)|our (?:company|team|story)|who we are)\b/i.test(text)) facts.companySections.push(text);
      }
      if (tag === 'a' && attrs.href && attrs.href.length <= 2048) facts.links.push({ href: attrs.href.trim(), text: elementText(node) });
      if (tag === 'form' && isContactForm(node, attrs)) facts.hasForm = true;
      if (tag === 'blockquote' && !facts.hasQuote && elementText(node).length >= 35) facts.hasQuote = true;
    }
    // Head metadata is inspected, but its text cannot become visible evidence.
    if (['script', 'style', 'noscript', 'template', 'svg', 'canvas', 'iframe', 'object'].includes(tag)) continue;
    for (const child of [...(node.childNodes || [])].reverse()) stack.push({ node: child, visible: shown, inBody: body });
  }
  facts.body = cleanText(parts.join(' '), 400_000);
  const robotHeader = headers['x-robots-tag'];
  if (robotHeader) facts.robots.push(cleanText(Array.isArray(robotHeader) ? robotHeader.join(', ') : robotHeader, 400_000));
  return facts;
}

function excerpt(text, pattern) {
  const match = pattern.exec(text);
  if (!match) return '';
  return cleanText(text.slice(Math.max(0, match.index - 65), match.index + Math.max(match[0].length, 60) + 85));
}

function servicePattern(service) {
  const value = cleanText(service, 120).toLowerCase();
  if (/water|flood/.test(value)) return /\b(?:water\s+(?:damage|restoration|removal|cleanup|mitigation)|flood(?:ing)?\s+(?:damage|restoration|cleanup))\b/i;
  if (/fire|smoke/.test(value)) return /\b(?:fire|smoke)\s+(?:damage|restoration|cleanup|remediation)\b/i;
  if (/mold|mould/.test(value)) return /\b(?:mold|mould)\s+(?:remediation|removal|cleanup|inspection)\b/i;
  if (/storm/.test(value)) return /\bstorm\s+(?:damage|restoration|cleanup)\b/i;
  if (/sewage/.test(value)) return /\bsewage\s+(?:cleanup|removal|restoration)\b/i;
  const tokens = value.split(/[^a-z\d]+/).filter(token => token.length > 2 && !['and', 'the', 'services', 'service', 'multiple', 'other'].includes(token));
  if (!tokens.length) return null;
  return new RegExp(`\\b${tokens.map(token => token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\s+')}\\b`, 'i');
}

// Compare only state wording immediately beside a city. Never infer coverage
// from a phone number, a ZIP code or an unrelated location on the page.
const stateNames = {
  AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California', CO: 'Colorado',
  CT: 'Connecticut', DE: 'Delaware', DC: 'District of Columbia', FL: 'Florida', GA: 'Georgia',
  HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois', IN: 'Indiana', IA: 'Iowa', KS: 'Kansas',
  KY: 'Kentucky', LA: 'Louisiana', ME: 'Maine', MD: 'Maryland', MA: 'Massachusetts',
  MI: 'Michigan', MN: 'Minnesota', MS: 'Mississippi', MO: 'Missouri', MT: 'Montana',
  NE: 'Nebraska', NV: 'Nevada', NH: 'New Hampshire', NJ: 'New Jersey', NM: 'New Mexico',
  NY: 'New York', NC: 'North Carolina', ND: 'North Dakota', OH: 'Ohio', OK: 'Oklahoma',
  OR: 'Oregon', PA: 'Pennsylvania', RI: 'Rhode Island', SC: 'South Carolina', SD: 'South Dakota',
  TN: 'Tennessee', TX: 'Texas', UT: 'Utah', VT: 'Vermont', VA: 'Virginia', WA: 'Washington',
  WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming',
};
const stateCodes = new Map(Object.entries(stateNames).flatMap(([code, name]) => [[name.toLowerCase(), code], [code.toLowerCase(), code]]));
const stateWords = [...stateCodes.keys()].join('|');
const inputWithState = new RegExp(`^(.+?)(?:\\s*,\\s*|\\s+)(${stateWords})(?:\\s+\\d{5}(?:-\\d{4})?)?$`, 'i');
const stateAfterCity = new RegExp(`^(\\s*,\\s*|\\s+)(${stateWords})(?=$|[^\\p{L}\\p{N}])`, 'iu');

function areaPattern(area) {
  const value = cleanText(area, 120);
  const selected = inputWithState.exec(value);
  const city = (selected?.[1] ?? value.split(',')[0]).trim();
  if (city.length < 2) return null;
  const escaped = city.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+');
  return {
    city: new RegExp(`(?:^|[^\\p{L}\\p{N}])${escaped}(?=$|[^\\p{L}\\p{N}])`, 'giu'),
    state: selected ? stateCodes.get(selected[2].toLowerCase()) : undefined,
  };
}

function findArea(pages, selection) {
  let cityOnly, conflict;
  for (const page of pages) {
    const text = page.facts.body;
    for (const match of text.matchAll(selection.city)) {
      const end = match.index + match[0].length;
      const suffix = stateAfterCity.exec(text.slice(end, end + 32));
      const word = suffix?.[2];
      // "Austin in the spring" and "Austin or Dallas" do not name a state.
      const explicit = word && (word.length > 2 || suffix[1].includes(',') || word === word.toUpperCase());
      const state = explicit ? stateCodes.get(word.toLowerCase()) : undefined;
      const excerpt = () => cleanText(text.slice(Math.max(0, match.index - 45), end + 65), 155);
      if (!selection.state || state === selection.state) return { page, text: `Location wording found. ${excerpt()}` };
      if (state) conflict ??= { page, conflict: true, text: `The page names ${stateNames[state]}. You selected ${stateNames[selection.state]}. ${excerpt()}` };
      else cityOnly ??= { page, text: `City name found without a state beside it. ${excerpt()}` };
    }
  }
  // An explicit matching state on any checked page wins. Otherwise a city-only
  // mention cannot override direct evidence for a different state.
  return conflict ?? cityOnly;
}

function telephoneLink(link) {
  if (!/^tel:\+?[\d().\s-]+$/i.test(link.href)) return false;
  const length = (link.href.match(/\d/g) || []).length;
  return length >= 7 && length <= 15;
}

function sameOriginPath(link, url, pattern) {
  try {
    const destination = new URL(link.href, url);
    return destination.origin === new URL(url).origin && !destination.username && !destination.password && pattern.test(destination.pathname);
  } catch { return false; }
}

function contactRoute(page) {
  return page.facts.hasForm || page.facts.links.find(link =>
    /^mailto:[^\s@]+@[^\s@]+\.[^\s@]+$/i.test(link.href) ||
    sameOriginPath(link, page.url, /(?:^|\/)contact(?:-us)?(?:\/|\.|$)/i));
}

const viewportPattern = /(?:^|[,;\s])width\s*=\s*device-width(?=$|[,;\s])/i;
const trustPattern = /\b(?:IICRC|licensed|insured|certified|certification|testimonials?|customer reviews?|years (?:of experience|in business))\b/i;
const noindexPattern = /(?:^|[\s,:])(?:noindex|none)(?=$|[\s,;])/i;

// The public URL-only report uses a fixed vocabulary. Never echo a title,
// heading, link destination, phone number, address or arbitrary page excerpt.
const restorationServices = [
  ['Water damage', /\b(?:water|flood(?:ing)?)[\s-]+(?:damage|restoration|removal|extraction|clean[ -]?up|mitigation|remediation|drying)\b/gi],
  ['Fire and smoke', /\b(?:fire|smoke|soot)[\s-]+(?:damage|restoration|removal|clean[ -]?up|remediation|odor removal)\b/gi],
  ['Mold', /\bmou?ld[\s-]+(?:remediation|removal|clean[ -]?up|inspection|abatement|mitigation|testing)\b/gi],
  ['Storm damage', /\b(?:storm|hurricane|wind|tornado)[\s-]+(?:damage|restoration|repair|clean[ -]?up)\b/gi],
  ['Sewage', /\b(?:sewage|sewer backup)[\s-]+(?:clean[ -]?up|removal|restoration|remediation)\b/gi],
  ['Biohazard', /\b(?:bio[ -]?hazard|trauma|crime scene)[\s-]+(?:clean[ -]?up|cleaning|removal|remediation)\b/gi],
  ['Contents', /\bcontents?[\s-]+(?:cleaning|restoration|recovery|pack[ -]?out)\b/gi],
];

function affirmative(text, pattern, accept = () => true) {
  for (const match of text.matchAll(pattern)) {
    const before = text.slice(Math.max(0, match.index - 60), match.index);
    if (/\bno $|\b(?:not|never|no longer|don['’]t|doesn['’]t|cannot|can['’]t)\s+[^.!?]{0,45}$/i.test(before)) continue;
    if (accept(text.slice(match.index + match[0].length, match.index + match[0].length + 100))) return true;
  }
  return false;
}

// Require a service context, then a plausible place name. A footer address, a
// phone area code, a URL, or a bare "Service Areas" navigation item is not enough.
const cityAndState = new RegExp(`^[\\p{L}][\\p{L}.'’-]{0,34}(?: [\\p{L}][\\p{L}.'’-]{0,34}){0,3}, *(?:${stateWords})\\b`, 'iu');
function hasCoverageWording(text, headings) {
  for (const heading of headings) {
    const location = cityAndState.exec(heading)?.[0];
    if (location && restorationServices.some(([, pattern]) => affirmative(heading.slice(location.length), pattern))) return true;
    if (affirmative(heading, /\b(?:in|across|throughout)\s+/gi, place => cityAndState.test(place))) return true;
  }
  const cue = /\b(?:serv(?:e|ing|icing)|areas we serve|service areas? (?:includes?|covers?)|service areas?\s*[:–—-]|(?:restoration|mitigation|remediation|removal|clean[ -]?up|water damage|emergency services?) (?:in|across|throughout|for))\s+/gi;
  return affirmative(text, cue, suffix => {
    const place = suffix.replace(/^(?:(?:homes|businesses|homeowners|customers|properties|families) (?:in|across|throughout) )?(?:(?:all of|the|greater|metro|the greater|the entire) ){0,3}/i, '');
    if (/^(?:about|all|and|areas?|businesses|call|clients|communities|commercial|contact|customers|emergency|everyone|families|fire|home|homeowners|homes|in|insurance|learn|local|locations|more|our|property|properties|residential|restoration|reviews|services?|since|team|the|us|we|you|your)\b/i.test(place)) return false;
    if (cityAndState.test(place)) return true;
    if (/^(?:water|mold|storm|fire|smoke|damage|sewage|biohazard)\b/i.test(place)) return false;
    const name = /^[\p{Lu}][\p{L}.'’-]{1,34}(?: [\p{Lu}][\p{L}.'’-]{1,34}){0,3}/u.exec(place)?.[0];
    if (!name || /[@:/]/.test(place[name.length] || '')) return false;
    // An English place name in service copy is a wording signal only. Do not
    // extract it as a business fact or claim an exact city, state or boundary.
    return name.length > 2 || stateCodes.has(name.toLowerCase());
  });
}

// Each step includes an observable result the owner can check with the team.
// Keep this copy static, just like the homepage evidence. No scraped text.
const completionTests = {
  'tap-to-call': 'One tap opens the dialer with your dispatch number.',
  'service-clarity': 'A new visitor can name the problem you solve and what your crew does first.',
  'area-clarity': 'A homeowner can tell whether you serve their town before tapping Call.',
  'contact-route': 'A test request reaches your team and the customer sees what happens next.',
  'indexing-directive': 'Your web team confirms the search setting matches your plan for this page.',
  https: 'Both the homepage and the contact form open over HTTPS without a warning.',
  viewport: 'You can read the service and tap the call button without zooming or scrolling sideways.',
  'trust-cues': 'A visitor can see a current credential or a real customer story beside the service.',
  'company-information': 'A homeowner can find out who will arrive at their door.',
  'primary-heading': 'Someone reading just the heading can describe your main service.',
  'page-title': 'Your browser tab identifies both the company and the service.',
  'meta-description': 'The description names the work, your area and how to reach you.',
};

function homepageFixes(checks, url, readable) {
  const verification = [
    ['tap-to-call', 'Test the call to dispatch', 'A working link still needs to reach the person who can dispatch a crew.', 'Open the homepage on your phone and tap the number. Try once during business hours and again after hours.', 'Both calls reach the person or service your team expects.'],
    ['service-clarity', 'Try the five-second test', 'Someone dealing with property damage needs to know quickly whether you can help.', 'Show someone your homepage on a phone for five seconds. Ask what you do, where you work and how to get help.', 'They can answer all three questions without a hint.'],
    ['trust-cues', 'Check the proof beside your call button', 'A homeowner is deciding who to let into their property.', 'Look at the review, project photo or credential closest to the call button. Confirm it is current and yours to share.', 'The proof relates to the job the customer needs and your team can back it up.'],
  ];
  const fixes = [];
  if (!readable) {
    fixes.push({
      title: 'Check the final homepage address',
      why: 'The checker couldn’t read this homepage. Your site may still open normally for visitors.',
      action: 'Open the site in a browser, copy the final address including www if present, and try again. Some sites require JavaScript or a person to verify access.',
      evidence: checks[0].evidence,
    });
  }
  // Checks are ordered by how directly the next step helps a customer decide
  // whether to call. Fill unused slots with verification, never invented gaps.
  for (const check of checks) {
    if (check.status === 'fail' && fixes.length < 3) {
      fixes.push({ title: check.title, why: check.why, action: check.recommendation, doneWhen: completionTests[check.id], evidence: check.evidence });
    }
  }
  for (const [id, title, why, action, doneWhen] of verification) {
    const check = checks.find(item => item.id === id);
    if (check.status === 'fail' || fixes.length === 3) continue;
    fixes.push({ title, why, action, doneWhen, evidence: readable ? check.evidence : [{ url, text: 'This is a manual check. The homepage was unavailable to the scanner.' }] });
  }
  return fixes;
}

/** Public, single-page results are built entirely from controlled descriptions. */
export function analyzeHomepage(page, generatedAt) {
  const { url } = page;
  const facts = page.status === 'checked' ? page.facts : null;
  const text = facts?.body || '';
  const services = restorationServices.filter(([, pattern]) => affirmative(text, pattern)).map(([label]) => label);
  const phone = facts?.links.some(telephoneLink);
  const numberInText = /\b[2-9]\d{2}\)?[ .-]?\d{3}[ .-]?\d{4}\b/.test(text);
  const contact = facts && contactRoute(page);
  const company = facts && (facts.companySections.length ||
    facts.links.some(link => sameOriginPath(link, url, /^\/(?:about(?:-us)?|our-team|company)(?:\/|\.|$)/i)) ||
    /\b(?:family[ -]owned|locally[ -]owned|meet (?:the|our) team)\b/i.test(text));
  const checks = [];
  const add = (id, category, label, found, positive, negative, title, why, action, verify) => {
    const status = !facts ? 'unknown' : found ? 'pass' : 'fail';
    const evidence = [{ url, text: !facts ? page.reason : found ? positive : negative }];
    checks.push({ id, category, label, status, evidence, recommendation: status === 'fail' ? action : verify, title, why });
  };

  add('tap-to-call', 'mobile-contact', 'Tap-to-call link', phone,
    'The homepage includes a telephone link. No call was placed.',
    numberInText ? 'The text includes a phone number, but we couldn’t find a usable telephone link.' : 'We couldn’t find a usable telephone link in the homepage HTML.',
    'Make it easy to call from a phone', 'A homeowner dealing with water or fire damage may need to reach your crew immediately.',
    'Put a clearly labeled call button near the main service. Tap it on a phone and confirm the dialer opens with the right number.',
    'Tap the call button on a phone and check the number shown in the dialer.');
  add('service-clarity', 'service-location', 'Specific restoration work named', services.length,
    'The homepage text matches these service categories. ' + services.join(', ') + '.',
    'We couldn’t match a specific type of restoration work in the homepage text.',
    'Name the damage your crew handles', 'A property owner needs to recognize their problem before they decide to call.',
    'Use the opening heading to name the main service you provide. In the next sentence, explain what your crew does when it arrives.',
    'Make sure the first screen names the service customers most often need and accurately describes what you offer.');
  add('area-clarity', 'service-location', 'Service area described', hasCoverageWording(text, facts?.h1s || []),
    'The homepage pairs a place name with wording about service or coverage. Actual dispatch boundaries were not verified.',
    'We couldn’t connect a named place to service or coverage wording in the homepage text.',
    'Tell customers where your crew goes', 'A visitor can know what you do and still wonder whether you can reach their property.',
    'Name your main city or county near the first call button. If coverage varies, link to the areas you actually serve.',
    'Compare the locations named on the homepage with the areas your crew can reach.');
  add('contact-route', 'mobile-contact', 'Another way to request help', contact,
    facts?.hasForm ? 'We found a contact form. It was not submitted.' : 'We found a contact page or email link. Delivery was not tested.',
    'We couldn’t find a contact form, contact page link or email link in the homepage HTML.',
    'Give visitors a way to request a callback', 'Some customers need to explain a job when they can’t make a call.',
    'Place a short request form or contact link next to the number. State who replies and give a response time your team can meet.',
    'Check that a request reaches the right person and the visitor sees a confirmation.');
  add('indexing-directive', 'search-technical', 'No homepage noindex instruction', !facts?.robots.some(value => noindexPattern.test(value)),
    'No noindex instruction appeared in the homepage robots tags or response header. Actual indexing was not checked.',
    'A homepage robots tag or response header includes a noindex instruction.',
    'Confirm whether this page should appear in search', 'A noindex instruction asks search engines to leave the page out of results.',
    'Ask the site owner to check whether the instruction is intentional. If the page should be public, review it in the owner’s search tools before changing anything.',
    'Use the owner’s search tools to confirm whether the current homepage is indexed.');
  add('https', 'search-technical', 'Secure homepage connection', url.startsWith('https:'),
    'The final homepage was retrieved over HTTPS.', 'The final homepage was retrieved over HTTP.',
    'Check the connection before asking for details', 'Customers may hesitate to share their information on an unsecured page.',
    'Have your web team verify the certificate and direct visitors to the HTTPS homepage before they enter contact details.',
    'Check that the contact and form pages also use secure connections.');
  add('viewport', 'mobile-contact', 'Mobile screen width declared', viewportPattern.test(facts?.viewport || ''),
    'The homepage declares a device-width viewport. We didn’t measure the screen layout.',
    'We couldn’t find a device-width viewport declaration in the homepage HTML.',
    'Check the layout on a small phone', 'A visitor may miss important details if the page opens zoomed out.',
    'Open the homepage on a small phone. If text or buttons are hard to use, ask your web team to check the viewport and responsive layout.',
    'Make sure the main service and phone number are easy to read without zooming.');
  add('trust-cues', 'trust', 'Credentials, experience or quotes', facts?.hasQuote || trustPattern.test(text) || /\b(?:google reviews?|client reviews?|customer testimonials?)\b/i.test(text),
    facts?.hasQuote ? 'We found a quotation on the homepage. Make sure visitors can tell who said it.' : 'We found wording about credentials, experience or customer feedback.',
    'We couldn’t identify credential, review or experience wording in the homepage text.',
    'Give customers a reason to trust the crew', 'Homeowners want to know who is qualified to work inside their property.',
    'Place one current credential, relevant project example or approved customer review near the service it supports.',
    'Check the accuracy of claims and permissions for customer feedback.');
  add('company-information', 'trust', 'Company or team information', company,
    'The homepage includes a company section, an ownership statement or a link to team information.',
    'We couldn’t identify company or team information in the homepage HTML.',
    'Introduce the people who will respond', 'A customer deciding who to call may want to know who will arrive.',
    'Add a short introduction to your crew or link to a page showing who handles the first visit.',
    'Check that team information is current and easy to find from the homepage.');
  add('primary-heading', 'search-technical', 'Main heading', facts?.h1s.length,
    'The homepage includes a nonempty H1 heading.', 'We couldn’t find a nonempty H1 in the homepage HTML.',
    'Give visitors a clear main heading', 'The main heading helps readers identify the page and the work it describes.',
    'Use a main heading that names your core service in language a homeowner would recognize.',
    'Read the heading on its own and check whether a new visitor can tell what you do.');
  add('page-title', 'search-technical', 'Page title', facts?.title,
    'The homepage has a nonempty title element.', 'We couldn’t find a nonempty homepage title.',
    'Make the browser tab easy to recognize', 'A customer comparing companies may have several pages open.',
    'Give the homepage a concise title identifying your company and primary service.',
    'Check that the title identifies your business and accurately describes the page.');
  add('meta-description', 'search-technical', 'Page description', facts?.description,
    'The homepage has a nonempty meta description.', 'We couldn’t find a nonempty meta description in the homepage HTML.',
    'Write your homepage description', 'Someone choosing between search results may see your description before they see your site.',
    'In the homepage meta description, name your main service, the area you cover and how a customer can ask for help.',
    'Check that the description agrees with the service and coverage stated on the page.');

  const categories = CATEGORY_DEFINITIONS.map(category => {
    const group = checks.filter(check => check.category === category.id);
    const passed = group.filter(check => check.status === 'pass').length;
    return { ...category, score: facts ? Math.round(passed / group.length * 100) : null,
      summary: facts ? `${passed} of ${group.length} checks passed.` : 'The homepage was unavailable for these checks.' };
  });
  const score = facts ? Math.round(categories.reduce((sum, category) => sum + category.score, 0) / categories.length) : null;
  return {
    version: 1, url, generatedAt, score, categories, service: services.join(', '), area: '',
    checks: checks.map(({ title, why, ...check }) => check),
    fixes: homepageFixes(checks, url, !!facts),
    pages: [{ url, status: page.status, ...(!facts ? { reason: page.reason } : {}) }],
    limitations: [
      facts ? 'Only the public homepage HTML was checked. Each of the four categories has equal weight in the score.' :
        'The homepage was unavailable. No checks were scored and the next steps are manual suggestions.',
      'The scanner does not run JavaScript, inspect other pages, submit forms or make calls. Features added later in the browser may be missed.',
      'Service and location wording are clues. Coverage, credentials, customer reviews and business identity were not independently verified.',
      'This check does not measure screen layout, search rankings, indexing, traffic, leads or sales.',
    ],
  };
}

export function analyzeWebsite({ url, service, area, pages, generatedAt }) {
  const selectedService = cleanText(service, 120);
  const selectedArea = cleanText(area, 120);
  const checked = pages.filter(page => page.status === 'checked');
  const homepage = pages[0]?.status === 'checked' ? pages[0] : null;
  const partial = pages.some(page => page.status === 'unavailable');
  const siteMissingStatus = checked.length && !partial ? 'fail' : 'unknown';
  const evidence = (page, text) => ({ url: page?.url || url, text: cleanText(text) });
  const missing = description => checked.length ? checked.map(page => evidence(page, `${description} was not found in the HTML checked on this page.`)) : [evidence(null, `Homepage could not be checked: ${pages[0]?.reason || 'HTML unavailable'}`)];
  const checks = [];
  const add = (id, category, label, status, found, recommendation, priority, why) => checks.push({ id, category, label, status, evidence: found, recommendation, priority, why });
  const firstMatch = (predicate, describe) => {
    for (const page of checked) {
      const result = predicate(page);
      if (result) return [evidence(page, describe(result, page))];
    }
    return null;
  };
  const telephone = firstMatch(page => page.facts.links.find(telephoneLink), link => `Telephone link in HTML: ${link.href}${link.text ? ` (${link.text})` : ''}`);
  add('tap-to-call', 'mobile-contact', 'Telephone link present', telephone ? 'pass' : siteMissingStatus, telephone || missing('A valid tel: link'), 'Add a clearly labeled telephone link using tel: so visitors can start a call from their device. Test it on a real phone.', 100, telephone ? 'A telephone link appears in the inspected HTML; its visibility and behavior on a device are unverified.' : 'No usable telephone link was found in the HTML that could be checked.');
  const contact = firstMatch(contactRoute, found => found === true ? 'A contact form appears in the HTML. It was not submitted or tested.' : `Contact link in HTML: ${found.href}`);
  add('contact-route', 'mobile-contact', 'Contact route present', contact ? 'pass' : siteMissingStatus, contact || missing('A contact page link, email link, or form'), 'Add a clear contact route near the main service information, then manually test its delivery.', 80, contact ? 'A contact route appears in HTML; delivery and usability were not tested.' : 'No contact route was found in the inspected HTML.');
  const viewport = homepage?.facts.viewport;
  const viewportOk = viewport && viewportPattern.test(viewport);
  add('viewport', 'mobile-contact', 'Device-width viewport declared', homepage ? viewportOk ? 'pass' : 'fail' : 'unknown', homepage ? [evidence(homepage, viewport ? `Viewport declaration: ${viewport}` : 'No device-width viewport declaration was found in homepage HTML.')] : missing('Viewport declaration'), 'Declare a device-width viewport and review the actual layout, text size, and contact controls on a phone.', 65, 'The viewport declaration is an HTML signal only; it does not establish mobile layout quality.');
  const selectedServicePattern = servicePattern(selectedService);
  const serviceEvidence = selectedServicePattern && firstMatch(page => excerpt(page.facts.body, selectedServicePattern), text => `Service wording: ${text}`);
  add('service-clarity', 'service-location', 'Selected service named in page text', serviceEvidence ? 'pass' : selectedServicePattern ? siteMissingStatus : 'unknown', serviceEvidence || missing(selectedServicePattern ? `Wording for ${selectedService}` : 'A selected service to compare'), 'Name the selected service in clear customer-facing page text and explain the work customers can request.', 95, serviceEvidence ? 'The selected service is named in the inspected text.' : 'The selected service could not be confirmed in the inspected page text.');
  const selectedAreaPattern = areaPattern(selectedArea);
  const areaMatch = selectedAreaPattern && findArea(checked, selectedAreaPattern);
  const areaStatus = !selectedAreaPattern ? 'unknown' : areaMatch && !areaMatch.conflict ? 'pass' : siteMissingStatus;
  const areaEvidence = areaMatch ? [evidence(areaMatch.page, areaMatch.text)] : missing(selectedAreaPattern ? `The selected area (${selectedArea})` : 'A selected area to compare');
  add('area-clarity', 'service-location', 'Selected area named in page text', areaStatus, areaEvidence,
    'Confirm the area your crew serves and name the city and state together on the page.', 90,
    areaMatch?.conflict ? 'The city appears with a different state. Check that the page describes your service area.' :
      areaMatch ? 'The city appears in the inspected text. Actual coverage is unverified.' : 'The selected area could not be confirmed in the inspected page text.');
  const company = firstMatch(page => page.facts.companySections[0] || (/(?:^|\/)(?:about(?:-us)?|our-team|company)(?:\/|\.|$)/i.test(new URL(page.url).pathname) && page.facts.body.length >= 80 && page.facts.body.slice(0, 180)), text => `Company information in HTML: ${text}`);
  add('company-information', 'trust', 'Company information present', company ? 'pass' : siteMissingStatus, company || missing('An about/company section or readable about page'), 'Add useful company and team information that explains who will perform the work. Use accurate business facts.', 55, company ? 'Company information is available in the inspected HTML; identity was not independently verified.' : 'No company-information section was identified in the inspected HTML.');
  const trust = firstMatch(page => excerpt(page.facts.body, trustPattern), text => `Visible trust wording: ${text}`);
  add('trust-cues', 'trust', 'Trust wording present', trust ? 'pass' : siteMissingStatus, trust || missing('Credential, review, or experience wording'), 'Include relevant, verifiable credentials, experience, or customer evidence. Check permission, accuracy, and currency before publication.', 60, trust ? 'Trust-related wording appears in HTML. Its authenticity and accuracy were not verified.' : 'No credential, review, or experience wording was identified in the inspected text.');
  add('https', 'search-technical', 'Homepage served over HTTPS', homepage ? new URL(homepage.url).protocol === 'https:' ? 'pass' : 'fail' : 'unknown', homepage ? [evidence(homepage, `Homepage HTML was retrieved over ${new URL(homepage.url).protocol === 'https:' ? 'HTTPS' : 'HTTP'}.`)] : missing('Homepage transport'), 'Serve the public site over HTTPS and redirect HTTP visitors to the same secure website.', 85, 'HTTPS describes the retrieved page connection; it is not a full security assessment.');
  add('page-title', 'search-technical', 'Homepage title present', homepage ? homepage.facts.title ? 'pass' : 'fail' : 'unknown', homepage ? [evidence(homepage, homepage.facts.title ? `HTML title: ${homepage.facts.title}` : 'No nonempty title element was found in homepage HTML.')] : missing('Homepage title'), 'Give the homepage a clear, accurate title that identifies the business and its primary offering.', 50, 'A page title helps identify a document; this check does not predict rankings.');
  add('primary-heading', 'search-technical', 'Homepage primary heading present', homepage ? homepage.facts.h1s.some(Boolean) ? 'pass' : 'fail' : 'unknown', homepage ? [evidence(homepage, homepage.facts.h1s.some(Boolean) ? `HTML H1: ${homepage.facts.h1s.find(Boolean)}` : 'No nonempty H1 was found in homepage HTML.')] : missing('Homepage primary heading'), 'Use a clear primary heading that explains the main service to visitors.', 45, 'The primary heading is checked in HTML; its visual presentation is unverified.');
  const noindex = homepage?.facts.robots.find(value => noindexPattern.test(value));
  add('indexing-directive', 'search-technical', 'No homepage noindex directive observed', homepage ? noindex ? 'fail' : 'pass' : 'unknown', homepage ? [evidence(homepage, noindex ? `Noindex directive found: ${noindex}` : 'No noindex directive was observed in the homepage meta robots or X-Robots-Tag response header.')] : missing('Homepage indexing directives'), 'Confirm the homepage should be public, then review any noindex directive with the site owner. Verify actual indexing in the owner’s search tools.', 75, 'Only the retrieved homepage meta/header directives were checked. Robots.txt, indexing, canonicals, and search visibility were not verified.');
  const categories = CATEGORY_DEFINITIONS.map(category => {
    const group = checks.filter(check => check.category === category.id);
    const known = group.filter(check => check.status !== 'unknown');
    const passed = known.filter(check => check.status === 'pass').length;
    const unknown = group.length - known.length;
    return { ...category, score: known.length ? Math.round(passed / known.length * 100) : null, summary: known.length ? `${passed} of ${known.length} checked HTML signals passed.${unknown ? ` ${unknown} could not be checked.` : ''}` : 'These HTML signals could not be checked.' };
  });
  const scores = categories.filter(category => category.score !== null).map(category => category.score);
  // Unknown categories must not turn a handful of passing technical checks into
  // a misleading 100/100 overall result.
  const score = scores.length === CATEGORY_DEFINITIONS.length ? Math.round(scores.reduce((sum, value) => sum + value, 0) / scores.length) : null;
  const fixes = [];
  if (!homepage) {
    fixes.push({ title: 'Retry the homepage check', why: 'The scanner couldn’t read the homepage, so there isn’t enough evidence for a score.', action: `Open the homepage in a browser and check the final domain, including www. Wait ${HOMEPAGE_RETRY_MINUTES} minutes after this check, then try again. A fresh check counts toward your daily limit.`, evidence: missing('Homepage HTML') });
  } else {
    for (const check of checks.filter(check => check.status !== 'pass').sort((a, b) => (a.status === 'fail' ? 0 : 1) - (b.status === 'fail' ? 0 : 1) || b.priority - a.priority).slice(0, 3)) {
      fixes.push({ title: `${check.status === 'unknown' ? 'Verify' : 'Improve'}: ${check.label}`, why: check.status === 'unknown' ? `${check.why} Some relevant HTML could not be checked; this is not a confirmed missing feature.` : check.why, action: check.recommendation, evidence: check.evidence });
    }
  }
  const verification = [
    { title: 'Verify the mobile contact experience', why: 'A static HTML check cannot assess the actual phone layout or complete a call or contact request.', action: 'Open the site on a phone, find the contact controls, and manually verify that they work as intended.', evidence: telephone || [evidence(homepage, 'Mobile layout, tap targets, calls, and form delivery were not tested.')] },
    { title: 'Verify service, area, and trust details', why: 'Text presence does not establish actual service coverage or the authenticity of credentials and reviews.', action: 'Confirm the stated services, service area, company identity, credentials, and customer evidence with the business owner.', evidence: [...(serviceEvidence || []), ...(trust || [])].slice(0, 2).length ? [...(serviceEvidence || []), ...(trust || [])].slice(0, 2) : [evidence(homepage, 'Business facts and trust claims were not independently verified.')] },
    { title: 'Check search visibility with owner data', why: 'HTML signals cannot establish indexing, rankings, traffic, or lead generation.', action: 'Review the owner’s search-console data and indexing reports before choosing further search changes.', evidence: [evidence(homepage, 'Search performance, indexing, rankings, traffic, leads, and revenue were not measured.')] },
  ];
  for (const fix of verification) { if (fixes.length < 3) fixes.push(fix); }
  return {
    version: 1, url, service: selectedService, area: selectedArea, generatedAt, score, categories,
    checks: checks.map(({ priority, why, ...check }) => check), fixes,
    pages: pages.map(({ url: pageUrl, status, reason }) => ({ url: pageUrl, status, ...(reason ? { reason } : {}) })),
    limitations: [
      'This is a bounded HTML readiness check of the homepage and up to four relevant same-origin pages, not a complete site audit.',
      'Visual/mobile layout, text readability, element visibility after CSS/JavaScript, and tap-target size are unverified. A viewport or tel: link is only an HTML signal.',
      'No JavaScript, subresources, calls, or form submissions were executed. Contact delivery and interactive behavior were not tested.',
      'Trust wording is reported as a claim in page text; identity, credentials, reviews, and service coverage were not independently verified.',
      'Robots.txt, canonicals, actual indexing, accessibility, performance, rankings, traffic, leads, and revenue were not measured. The score is a heuristic of the checked HTML signals and predicts none of these.',
      ...(partial ? ['Some HTML was unavailable. Missing site-wide signals are unknown when a selected page could not be checked; unavailable checks are excluded from scores.'] : []),
      ...(homepage && score === null ? ['An overall score is unavailable because at least one category could not be assessed. Available category checks are still shown.'] : []),
      ...(!homepage ? ['The homepage could not be checked; secondary pages were not requested and all readiness checks remain unknown.'] : []),
    ],
  };
}
