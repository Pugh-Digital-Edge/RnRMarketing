import { randomBytes, randomUUID } from 'node:crypto';
import { AuditError, digest, session, signToken, verifyToken } from './security.mjs';
import { HTML_SCAN_MAX_METERED_COST_MICROS } from './budget-policy.mjs';

// One small, strongly consistent record per environment. An atomic reservation
// must succeed BEFORE any DNS or page request, including when instances race.
// No email, raw IP, hostname, fetched text or report is stored.
const KEY = 'admission-v1';
const DAY = 86_400_000;
const DIGEST = /^[a-f0-9]{64}$/;
const fields = ['ticket', 'ip', 'visitor', 'domain'];
const leaseMs = 30_000;
const limits = Object.freeze({ perVisitor: 3, perSite: 3, total: 50, concurrent: 2 });

function validate(record) {
  if (!record || !Number.isSafeInteger(record.day) || !DIGEST.test(record.salt) ||
      !Array.isArray(record.entries) || record.entries.length > limits.total ||
      record.entries.some(row => !row || !Number.isSafeInteger(row.until) ||
        fields.some(key => !DIGEST.test(row[key])))) throw new AuditError('STORAGE', 503);
  return record;
}

function denied(code, retryAfter) {
  const err = new AuditError(code, 429);
  err.retryAfter = Math.max(1, Math.ceil(retryAfter / 1000));
  throw err;
}

async function transact(store, clock, change) {
  for (let attempt = 0; attempt < 6; attempt++) {
    const prior = await store.getWithMetadata(KEY, { type: 'json', consistency: 'strong' });
    const now = clock();
    const day = Math.floor(now / DAY);
    if (prior && !prior.etag) throw new AuditError('STORAGE', 503);
    if (prior) validate(prior.data);
    let record = prior?.data;
    if (record && record.day > day) throw new AuditError('STORAGE', 503);
    const rotate = !record || record.day < day;
    if (rotate) {
      // Respect previous-day leases through midnight, even on another instance.
      if (record?.entries.some(row => row.until > now)) denied('BUSY', leaseMs);
      record = { day, salt: randomBytes(32).toString('hex'), entries: [] };
    }
    const { value, write } = change(record, now);
    if (!rotate && !write) return value;
    const condition = prior ? { onlyIfMatch: prior.etag } : { onlyIfNew: true };
    const result = await store.setJSON(KEY, record, condition);
    if (result?.modified === true) return value;
    if (result?.modified !== false) throw new AuditError('STORAGE', 503);
    await new Promise(resolve => setTimeout(resolve, 10 + attempt * 12));
  }
  denied('BUSY', 3000);
}

export async function issueTicket({ store, clock, request, ip }) {
  return transact(store, clock, (record, now) => {
    const { salt } = record;
    const { hash, cookie } = session(request, { signingSecret: salt }, now);
    const token = signToken(salt, 'homepage', {
      id: randomUUID(), visitor: hash, ip: digest(salt, 'ip', ip),
      exp: Math.min(now + 120_000, (record.day + 1) * DAY),
    });
    return { value: { cookie, token } };
  });
}

export async function reserve({ store, clock, request, ip }, site) {
  // Any future paid API or cost change needs a separately approved ledger.
  if (HTML_SCAN_MAX_METERED_COST_MICROS !== 0) throw new AuditError('STORAGE', 503);
  const token = request.headers.get('X-Audit-Token');
  if (!token) throw new AuditError('TICKET_REQUIRED', 401);
  if (!request.headers.has('cookie')) throw new AuditError('SESSION_REQUIRED', 401);
  return transact(store, clock, ({ entries, salt, day }, now) => {
    const payload = verifyToken(salt, 'homepage', token, now);
    const visitor = session(request, { signingSecret: salt }, now).hash;
    const network = digest(salt, 'ip', ip);
    if (visitor !== payload.visitor) throw new AuditError('SESSION_REQUIRED', 401);
    if (network !== payload.ip) throw new AuditError('NEW_CONNECTION', 401);
    const ticket = digest(salt, 'use', payload.id);
    const domain = digest(salt, 'site', site);
    if (entries.some(row => row.ticket === ticket)) throw new AuditError('UNAUTHORIZED', 401);
    const untilTomorrow = (day + 1) * DAY - now;
    if (entries.length >= limits.total) denied('DAILY', untilTomorrow);
    const count = (field, value) => entries.filter(row => row[field] === value).length;
    if (count('visitor', visitor) >= limits.perVisitor || count('ip', network) >= limits.perVisitor) denied('VISITOR', untilTomorrow);
    if (count('domain', domain) >= limits.perSite) denied('DOMAIN', untilTomorrow);
    const active = entries.filter(row => row.until > now);
    if (active.length >= limits.concurrent || active.some(row => row.domain === domain)) denied('BUSY', 5000);
    entries.push({ visitor, ip: network, ticket, domain, until: now + leaseMs });
    return { write: true, value: { day, ticket, until: now + leaseMs } };
  });
}

export async function release({ store, clock }, reservation) {
  // Finish only this exact lease. Keep failed fetches charged to the daily
  // allowance. A lost write leaves a short lease, never a second allowance.
  return transact(store, clock, record => {
    const row = record.day === reservation.day &&
      record.entries.find(entry => entry.ticket === reservation.ticket);
    if (!row || row.until !== reservation.until) return {};
    row.until = 0;
    return { write: true };
  });
}
