// Short reuse window only for a homepage with no readable HTML. The report
// remains accessible for the regular token lifetime. Retries are user-initiated
// and go through the full admission, quota and budget checks.
export const HOMEPAGE_RETRY_MINUTES = 5;

export function reusableReport(job, now, cacheMs) {
  if (job.status !== 'complete') return false;
  const lifetime = job.homepageUnavailable ? Math.min(cacheMs, HOMEPAGE_RETRY_MINUTES * 60_000) : cacheMs;
  return job.finishedAt + lifetime > now;
}
