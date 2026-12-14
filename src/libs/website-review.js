// Review requests are opt-in inquiries, separate from phone-qualified sales
// leads and from automated report delivery. Never forward a page or report.
export const REVIEW_FORM = 'Website Review Request';

export function reviewFields(fields) {
  if (fields.get('form-name') !== REVIEW_FORM) return { error: 'Unknown form.' };
  if (fields.get('bot-field')) return { ignored: true };
  const email = (fields.get('email') || '').trim();
  if (email.length > 254 || !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email)) {
    return { error: 'Enter an email where we can reach you.' };
  }
  const website = reviewOrigin(fields.get('website') || '');
  return website ? { email, website } : { error: 'Enter your public website, such as yourcompany.com.' };
}

/** Only a public site origin can be offered for review. Ignore paths and query strings. */
export function reviewOrigin(value) {
  const raw = value.trim();
  const address = /^https?:\/\//i.test(raw) ? raw : 'https://' + raw;
  if (!raw || raw.length > 2048 || /\s/.test(raw) || !/^https?:\/\/[^/?#%:@\s\\]+(?:[/?#]|$)/i.test(address)) return '';
  try {
    const { hostname, origin } = new URL(address);
    if (hostname.length > 253 || !/^(?:[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?\.)+[a-z]{2,63}$/i.test(hostname)
      || /\.(?:local|localhost|test|internal|invalid|example|arpa|onion)$/i.test(hostname)) return '';
    return origin + '/';
  } catch { return ''; }
}
