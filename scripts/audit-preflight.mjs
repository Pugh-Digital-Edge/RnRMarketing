import { pathToFileURL } from 'node:url';
import { APPROVED_SCAN_BUDGET, HTML_SCAN_MAX_METERED_COST_MICROS, APPROVED_REPORT_MAX_METERED_COST_MICROS } from '../netlify/functions/lib/audit/budget-policy.mjs';
import { auditDatabaseSettings, loadConfig, loadReleaseConfig } from '../netlify/functions/lib/audit/config.mjs';
import { PUBLIC_AUDIT_RELEASE, HOMEPAGE_RELEASE } from '../netlify/functions/lib/audit/release-policy.mjs';
import { config as worker } from '../netlify/functions/audit-worker.mjs';

/** A synchronous homepage check has no PostgreSQL job, worker or report sender. */
export function homepagePreflight(env = process.env) {
  const expected = { AUDIT_ORIGIN: HOMEPAGE_RELEASE.origin, AUDIT_ENABLED: 'true', AUDIT_LAUNCH_VERIFIED: 'true' };
  const missing = Object.keys(expected).filter(key => !env[key]);
  const invalid = Object.keys(expected).filter(key => env[key] && env[key] !== expected[key]);
  const consistent = !PUBLIC_AUDIT_RELEASE.liveScanningAuthorized && !PUBLIC_AUDIT_RELEASE.reportDeliveryAuthorized &&
    worker.background === false && HTML_SCAN_MAX_METERED_COST_MICROS === 0;
  return {
    check: 'Homepage scan only. Check actual Netlify deployment, shared storage and origin independently.',
    configurationShapeValid: missing.length === 0 && invalid.length === 0,
    missingVariables: missing,
    invalidVariables: invalid,
    releaseConsistent: consistent,
    publicReleaseHold: !HOMEPAGE_RELEASE.authorized,
    reportReleaseHold: !PUBLIC_AUDIT_RELEASE.reportDeliveryAuthorized,
    backgroundWorkerEnabled: worker.background === true,
    safeToLaunch: false,
  };
}

/** Shape/presence checks only. Never connects, prints secrets or changes state. */
export function auditPreflight(env = process.env, { includeReports = false } = {}) {
  const reportRequested = includeReports || env.AUDIT_REPORT_ENABLED === 'true';
  const required = ['AUDIT_ORIGIN', 'AUDIT_DATABASE_URL', 'AUDIT_SIGNING_SECRET', 'AUDIT_TURNSTILE_SITE_KEY', 'AUDIT_TURNSTILE_SECRET'];
  if (reportRequested) required.push('AUDIT_MAX_REPORT_COST_MICROS', 'AUDIT_RESEND_API_KEY', 'AUDIT_EMAIL_FROM', 'AUDIT_HUBSPOT_TOKEN', 'AUDIT_HUBSPOT_REPORT_PROPERTY', 'AUDIT_HUBSPOT_CONSENT_PROPERTY');
  const missing = required.filter(key => typeof env[key] !== 'string' || !env[key].trim());
  const config = loadReleaseConfig(env);
  const invalid = ['AUDIT_ENABLED', 'AUDIT_LAUNCH_VERIFIED', 'AUDIT_REPORT_ENABLED', 'AUDIT_REPORT_LAUNCH_VERIFIED']
    .filter(key => env[key] !== undefined && !['true', 'false'].includes(env[key]));
  if (!missing.includes('AUDIT_DATABASE_URL')) {
    try { auditDatabaseSettings(env.AUDIT_DATABASE_URL); } catch { invalid.push('AUDIT_DATABASE_URL'); }
  }
  const releaseConsistent = worker.background === PUBLIC_AUDIT_RELEASE.liveScanningAuthorized &&
    (!PUBLIC_AUDIT_RELEASE.reportDeliveryAuthorized || PUBLIC_AUDIT_RELEASE.liveScanningAuthorized);
  const shape = loadConfig({ ...env, AUDIT_ENABLED: 'true', AUDIT_LAUNCH_VERIFIED: 'true', AUDIT_REPORT_ENABLED: 'false', AUDIT_REPORT_LAUNCH_VERIFIED: 'false' });
  const reportShape = reportRequested ? loadConfig({ ...env, AUDIT_ENABLED: 'true', AUDIT_LAUNCH_VERIFIED: 'true', AUDIT_REPORT_ENABLED: 'true', AUDIT_REPORT_LAUNCH_VERIFIED: 'true' }).reportEnabled : null;
  const manual = [
    'Verify the existing Netlify plan, background entitlement, team billing and infrastructure isolation without risking the main site.',
    'Approve database/account choice, provision separately authorized credentials and manually apply the private-schema migration.',
    'Verify real database TLS, row locking, rollback, outage behavior and realistic state/egress usage in private staging.',
    'Authorize the exact Turnstile hostname and signing secret. Verify token expiration, replay rejection and action checks.',
    'Review the worker background setting together with the versioned release policy. Prove queue draining and dispatch recovery in private staging.',
    'Review processor disclosures, retention and privacy before enabling real submissions.',
    'Obtain explicit publishing and live-work approval after reviewing staging evidence.',
  ];
  if (reportRequested) manual.push('Separately approve the sender and DNS records, HubSpot key, properties, workflow effects and exact pilot recipient before sending.');
  return {
    check: 'Local configuration only. Provider readiness and launch approval require separate review.',
    approvedScanBudget: { currency: APPROVED_SCAN_BUDGET.currency, dailyUsd: APPROVED_SCAN_BUDGET.dailyBudgetMicros / 1_000_000, monthlyUsd: APPROVED_SCAN_BUDGET.monthlyBudgetMicros / 1_000_000, approvedOn: APPROVED_SCAN_BUDGET.approvedOn },
    currentScannerMaxMeteredCostMicros: HTML_SCAN_MAX_METERED_COST_MICROS,
    approvedReportMaxMeteredCostMicros: APPROVED_REPORT_MAX_METERED_COST_MICROS,
    liveScanEnabled: config.enabled && releaseConsistent,
    reportEnabled: config.reportEnabled && releaseConsistent,
    publicReleaseHold: !PUBLIC_AUDIT_RELEASE.liveScanningAuthorized,
    reportReleaseHold: !PUBLIC_AUDIT_RELEASE.reportDeliveryAuthorized,
    backgroundWorkerEnabled: worker.background === true,
    releaseConsistent,
    configurationShapeValid: !missing.length && !invalid.length && shape.enabled && (!reportRequested || reportShape === true),
    reportConfigurationShapeValid: reportShape,
    missingVariables: missing,
    invalidVariables: invalid,
    ...(shape.enabled ? { effectiveDailyMicros: shape.dailyBudgetMicros, effectiveMonthlyMicros: shape.monthlyBudgetMicros } : {}),
    manualGates: manual,
    safeToLaunch: false,
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const options = process.argv.slice(2);
  if (options.length > 1 || options.some(option => !['--reports', '--homepage'].includes(option))) {
    console.error('Usage: npm run audit:preflight -- [--reports | --homepage]');
    process.exit(2);
  }
  const report = options.includes('--homepage') ? homepagePreflight() :
    auditPreflight(process.env, { includeReports: options.includes('--reports') });
  console.log(JSON.stringify(report, null, 2));
  if (!report.configurationShapeValid || !report.releaseConsistent) process.exitCode = 2;
}
