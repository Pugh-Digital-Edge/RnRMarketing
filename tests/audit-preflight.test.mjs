import test from 'node:test';
import assert from 'node:assert/strict';
import { auditPreflight } from '../scripts/audit-preflight.mjs';
import { loadReleaseConfig, auditDatabaseSettings, publicConfig } from '../netlify/functions/lib/audit/config.mjs';

const staged = {
  AUDIT_ENABLED: 'true', AUDIT_LAUNCH_VERIFIED: 'true', AUDIT_ORIGIN: 'https://agency.example',
  AUDIT_DATABASE_URL: 'postgresql://name:private-db-value@db.example/audit?sslmode=require&channel_binding=require',
  AUDIT_SIGNING_SECRET: 'private-signing-secret-with-at-least-32-bytes', AUDIT_TURNSTILE_SITE_KEY: 'public-widget',
  AUDIT_TURNSTILE_SECRET: 'private-widget-secret', AUDIT_REPORT_ENABLED: 'true', AUDIT_REPORT_LAUNCH_VERIFIED: 'true',
  AUDIT_RESEND_API_KEY: 'private-mail-value', AUDIT_EMAIL_FROM: 'audit@example.com', AUDIT_HUBSPOT_TOKEN: 'private-crm-value',
  AUDIT_HUBSPOT_REPORT_PROPERTY: 'rnr_audit_last_report', AUDIT_HUBSPOT_CONSENT_PROPERTY: 'rnr_audit_marketing_request',
  AUDIT_MAX_REPORT_COST_MICROS: '0',
};

test('the runtime, public config and preflight all respect separate scan and email release holds', () => {
  const effective = loadReleaseConfig(staged);
  assert.equal(effective.enabled, false);
  const stagedCheck = auditPreflight(staged);
  assert.equal(stagedCheck.releaseConsistent, true);
  assert.equal(stagedCheck.backgroundWorkerEnabled, false);
  assert.equal(stagedCheck.configurationShapeValid, true);
  assert.equal(stagedCheck.liveScanEnabled, false);
  assert.equal(stagedCheck.reportEnabled, false);
  assert.equal(stagedCheck.reportReleaseHold, true);
  assert.doesNotMatch(JSON.stringify(stagedCheck), /private-(db|signing|widget|mail|crm)/);
  const scanOnly = loadReleaseConfig(staged, { liveScanningAuthorized: true, reportDeliveryAuthorized: false });
  assert.deepEqual(publicConfig(scanOnly), { enabled: true, reportEnabled: false, botSiteKey: 'public-widget', mode: 'live' });
  assert.equal('resendApiKey' in scanOnly || 'hubspotToken' in scanOnly, false);
  assert.equal(loadReleaseConfig(staged, { liveScanningAuthorized: false, reportDeliveryAuthorized: true }).enabled, false);
  assert.equal(loadReleaseConfig(staged, { liveScanningAuthorized: true, reportDeliveryAuthorized: true }).reportEnabled, true);
});

test('optional report readiness can be checked while every live flag remains disabled', () => {
  const off = { ...staged, AUDIT_ENABLED: 'false', AUDIT_REPORT_ENABLED: 'false', AUDIT_LAUNCH_VERIFIED: 'false', AUDIT_REPORT_LAUNCH_VERIFIED: 'false' };
  const ready = auditPreflight(off, { includeReports: true });
  assert.equal(ready.configurationShapeValid, true);
  assert.equal(ready.reportConfigurationShapeValid, true);
  assert.equal(ready.safeToLaunch, false);
  assert.equal(ready.liveScanEnabled, false);
  const invalid = auditPreflight({ ...off, AUDIT_HUBSPOT_TOKEN: '', AUDIT_REPORT_ENABLED: 'tru' }, { includeReports: true });
  assert.equal(invalid.configurationShapeValid, false);
  assert.deepEqual(invalid.invalidVariables, ['AUDIT_REPORT_ENABLED']);
  assert.deepEqual(invalid.missingVariables, ['AUDIT_HUBSPOT_TOKEN']);
});

test('runtime and preflight reject invalid database configuration without leaking credentials', () => {
  const settings = auditDatabaseSettings(staged.AUDIT_DATABASE_URL);
  assert.deepEqual(settings.ssl, { rejectUnauthorized: true });
  assert.equal(settings.enableChannelBinding, true);
  assert.equal(new URL(settings.connectionString).search, '');
  for (const dsn of ['https://db.example/audit', 'postgres://db.example/', 'postgresql://db.example/audit#fragment',
    'postgresql://db.example/audit?sslmode=disable', 'postgresql://db.example/audit?ssl=0',
    'postgresql://db.example/audit?sslmode=require&sslmode=require', 'postgresql://user:private-db-value@db.example/audit?host=other.example']) {
    assert.throws(() => auditDatabaseSettings(dsn), /^Error: Invalid AUDIT_DATABASE_URL$/);
    const check = auditPreflight({ ...staged, AUDIT_DATABASE_URL: dsn });
    assert.equal(check.configurationShapeValid, false);
    assert.deepEqual(check.invalidVariables, ['AUDIT_DATABASE_URL']);
    assert.doesNotMatch(JSON.stringify(check), /private-db-value/);
  }
  for (const field of ['AUDIT_TURNSTILE_SECRET', 'AUDIT_TURNSTILE_SITE_KEY', 'AUDIT_SIGNING_SECRET']) {
    assert.equal(auditPreflight({ ...staged, [field]: ' '.repeat(64) }).configurationShapeValid, false);
  }
});

test('preflight reports approved caps and concrete missing gates without enabling anything', () => {
  const result = auditPreflight({});
  assert.deepEqual(result.approvedScanBudget, { currency: 'USD', dailyUsd: 5, monthlyUsd: 50, approvedOn: '2026-11-05' });
  assert.equal(result.liveScanEnabled, false);
  assert.equal(result.reportEnabled, false);
  assert.equal(result.safeToLaunch, false);
  assert.ok(result.missingVariables.includes('AUDIT_DATABASE_URL'));
});

test('preflight never treats configuration shape as staging proof or exposes secret values', () => {
  const secret = 'example-sensitive-value-not-a-real-key';
  const result = auditPreflight({ AUDIT_ORIGIN: 'https://agency.example', AUDIT_DATABASE_URL: `postgresql://name:${secret}@db.example/audit`,
    AUDIT_SIGNING_SECRET: secret, AUDIT_TURNSTILE_SITE_KEY: 'public-example', AUDIT_TURNSTILE_SECRET: secret });
  assert.equal(result.configurationShapeValid, true);
  assert.equal(result.liveScanEnabled, false);
  assert.equal(result.safeToLaunch, false);
  assert.doesNotMatch(JSON.stringify(result), new RegExp(secret));
});

test('a requested report configuration cannot pass preflight with missing delivery prerequisites', () => {
  const result = auditPreflight({ AUDIT_ORIGIN: 'https://agency.example', AUDIT_DATABASE_URL: 'postgresql://local/audit',
    AUDIT_SIGNING_SECRET: 'example-sensitive-value-not-a-real-key', AUDIT_TURNSTILE_SITE_KEY: 'public-example', AUDIT_TURNSTILE_SECRET: 'example',
    AUDIT_REPORT_ENABLED: 'true' });
  assert.equal(result.configurationShapeValid, false);
  assert.equal(result.reportConfigurationShapeValid, false);
  assert.ok(result.missingVariables.includes('AUDIT_HUBSPOT_TOKEN'));
  assert.ok(result.missingVariables.includes('AUDIT_MAX_REPORT_COST_MICROS'));
});
