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
  'tap-to-call': 'One tap brings up the right number on your phone.',
  'service-clarity': 'A homeowner can tell what you fix and what you’ll do when you arrive.',
  'area-clarity': 'A homeowner can check their town before calling.',
  'contact-route': 'Your team gets the message and the sender knows when to expect a reply.',
  'indexing-directive': 'Your web designer confirms search engines can list the page or explains why it’s hidden.',
  https: 'Your browser shows a secure connection on your homepage and contact page.',
  viewport: 'You can read the page and tap the number without zooming or scrolling sideways.',
  'trust-cues': 'A homeowner can see an example of how you helped someone with a similar problem.',
  'company-information': 'A visitor can find out who will show up at the door.',
  'primary-heading': 'Someone can tell what you do from the headline alone.',
  'page-title': 'Your company name and main service show up in the browser tab.',
  'meta-description': 'Your web designer can show you the new sentence in your website’s search settings.',
};

function homepageFixes(checks, url, readable) {
  const verification = [
    ['tap-to-call', 'See who answers after hours', 'When a pipe bursts at midnight, the caller needs to know if someone can come out tonight.', 'Open your homepage on your phone and tap the number. Call once during the day and once after hours.', 'Both calls reach the right person or give clear instructions for getting help.'],
    ['service-clarity', 'Try the five-second test', 'You already know your business. A first-time visitor has to work it out from the page.', 'Show a neighbor your homepage for five seconds, then put the phone away. Ask what you fix, where you work and how to reach you.', 'They can answer all three questions without another look.'],
    ['trust-cues', 'Check a review or certification', 'A homeowner may choose your crew because of a review or a qualification they see on the page.', 'Find a customer quote or certification on the page. Compare it with the original review or the date on the certificate.', 'The customer approved the quote or your certificate is still current.'],
  ];
  const fixes = [];
  if (!readable) {
    fixes.push({
      title: 'Check your homepage address',
      why: 'We couldn’t open the page. Your customers may still be able to see it.',
      action: 'Open your homepage in a browser. Once it loads, copy the address from the top of the window and try again.',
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
    fixes.push({ title, why, action, doneWhen, evidence: readable ? check.evidence : [{ url, text: 'You can try this yourself even though we couldn’t open the page.' }] });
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

  add('tap-to-call', 'mobile-contact', 'Calling from a phone', phone,
    'We found a phone number visitors can tap to call.',
    numberInText ? 'We found a phone number, but no link to call it.' : 'We couldn’t find a number visitors can tap to call.',
    'Add a call button at the top', 'Someone standing in a flooded basement shouldn’t have to copy your number.',
    'Put a “Call now” button beside your number near the top of the homepage. Link it to the line your team answers.',
    'Tap the number on your phone and check that the right number comes up.');
  add('service-clarity', 'service-location', 'The work you do', services.length,
    'Your homepage mentions ' + services.map(service => service.toLowerCase()).join(', ') + '.',
    'We couldn’t tell which kinds of damage your crew handles.',
    'Name the damage you handle', 'Someone with a soaked carpet may be looking for water cleanup and wonder what “full-service restoration” covers.',
    'Name the job in your headline. If you handle floods, try “Water damage cleanup.” Then explain what your crew does first.',
    'Read the top of the page. Would someone with a damaged home recognize the job they need?');
  add('area-clarity', 'service-location', 'Towns you serve', hasCoverageWording(text, facts?.h1s || []),
    'We found a place name alongside a description of where you work.',
    'We couldn’t find a town or county listed as part of your service area.',
    'Show where your crew works', 'A homeowner may call the next company if they can’t tell whether you come to their town.',
    'List the towns or counties you serve next to your phone number. For a longer list, add a “See all areas we serve” link.',
    'Ask the person who answers the phone if the list still matches where you send crews.');
  add('contact-route', 'mobile-contact', 'Getting in touch online', contact,
    facts?.hasForm ? 'We found a form on the homepage.' : 'We found a link to a contact page or email address.',
    'We couldn’t find a form, email link or link to a contact page.',
    'Offer a callback', 'A homeowner at work may be able to type a quick message but can’t step away to call.',
    'Add a “Request a callback” link beside your number. Ask for a name and phone number, then say when you’ll call back.',
    'Send a test message. Check who gets it and what the customer sees afterward.');
  add('indexing-directive', 'search-technical', 'Permission to appear in search', !facts?.robots.some(value => noindexPattern.test(value)),
    'We found no setting on the homepage asking search engines to leave it out.',
    'Your homepage asks search engines to leave it out of results.',
    'Check if your homepage is hidden from search', 'A setting left over from a redesign can keep your homepage out of Google.',
    'Ask your web designer if the page is hidden on purpose. If it should be public, have them change the setting and check it in Google.',
    'Ask your web designer to show you whether Google lists your homepage.');
  add('https', 'search-technical', 'Secure connection', url.startsWith('https:'),
    'The homepage opened over a secure connection.', 'The homepage opened without a secure connection.',
    'Use a secure connection', 'A warning from the browser can stop someone from sending you their address or phone number.',
    'Ask your web designer to make the secure version of your site open automatically. Have them check the contact form, too.',
    'Open your contact form and check for a security warning before entering any details.');
  add('viewport', 'mobile-contact', 'Fit on a phone screen', viewportPattern.test(facts?.viewport || ''),
    'The page tells phones to use the width of the screen.',
    'We couldn’t find the setting that tells the page how wide a phone screen is.',
    'Check the page on a small phone', 'Tiny text and buttons make it harder to call when someone needs help.',
    'Open the page on a small phone. If you need to zoom in, send your web designer a screenshot and ask them to resize the page for phones.',
    'Open the page on your phone. Can you read the headline and tap the number without zooming?');
  add('trust-cues', 'trust', 'Reviews and experience', facts?.hasQuote || trustPattern.test(text) || /\b(?:google reviews?|client reviews?|customer testimonials?)\b/i.test(text),
    facts?.hasQuote ? 'We found a quote on the homepage.' : 'We found a mention of training, experience or customer feedback.',
    'We couldn’t find a review or details about your crew’s training or experience.',
    'Show how you helped a customer', 'A review about a real cleanup gives a homeowner a better idea of what to expect.',
    'Choose a review that says what went wrong and how your crew helped. Get permission to share it beside that service.',
    'Check that your qualifications are current and you have permission to share any customer quotes.');
  add('company-information', 'trust', 'The people behind the business', company,
    'We found details about your company or a link to your team.',
    'We couldn’t find an introduction to your company or a link to your team.',
    'Introduce the crew', 'A customer who’s about to open the door to a stranger wants to know who’s coming.',
    'Add a photo of your team and a sentence about who handles the first visit. You can also link to your About page.',
    'Check that the people and roles on your website still match your team.');
  add('primary-heading', 'search-technical', 'Homepage headline', facts?.h1s.length,
    'We found a main headline on the homepage.', 'We couldn’t find a main headline on the homepage.',
    'Put the job in your headline', 'A clear headline helps a homeowner decide in seconds whether to call.',
    'Ask your web designer to make the name of your main service the headline at the top of the page.',
    'Read the headline on its own. Does it tell a homeowner what you do?');
  add('page-title', 'search-technical', 'Title in the browser tab', facts?.title,
    'The homepage has a title for the browser tab.', 'We couldn’t find a title for the browser tab.',
    'Put your company name in the browser tab', 'When a customer has several websites open, a clear title helps them return to yours.',
    'Ask your web designer to start the homepage title with your company name and add the service you’re best known for.',
    'Open a few websites in separate tabs. Can you pick out yours by name?');
  add('meta-description', 'search-technical', 'Description for search results', facts?.description,
    'We found a homepage description for search engines.', 'We couldn’t find a short description for search engines.',
    'Give Google a short description', 'Google may show this sentence under your page title. It helps people decide which company to call.',
    'Write one sentence about the work you do, where you do it and how to call. Ask your web designer to save it as your homepage description.',
    'Check that the description names your main service and the area you cover.');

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
      facts ? 'Only the public homepage was checked. Each of the four sections counts for a quarter of your score.' :
        'We couldn’t open your homepage, so there’s no score. You can still try the steps above.',
      'We read what loads first. We can miss things that appear later, like a floating call button.',
      'We didn’t place a call, send a form or test the layout on a phone. Your team can confirm the service area, reviews and qualifications.',
      'The score covers what’s on the page. It doesn’t measure Google rankings, visits, calls or sales.',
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
