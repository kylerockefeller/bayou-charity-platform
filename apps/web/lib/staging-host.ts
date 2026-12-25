// Staging-only behavior must be decided from the request host. This branch
// deploys to the workers.dev staging Worker and later merges to main, which
// serves bayoucharity.org. A build-time flag would noindex the live site.

const STAGING_HOST = 'bayou-charity-web-staging.bayoucharity.workers.dev';

function hostnameOf(host: string | null | undefined): string {
  if (!host) return '';
  return host.split(',')[0].trim().split(':')[0].toLowerCase();
}

/** Exact staging Worker host. The production workers.dev hostname is not this host. */
export function isExactStagingHost(host: string | null | undefined): boolean {
  return hostnameOf(host) === STAGING_HOST;
}

/** Noindex only. Any workers.dev host, including the production worker, stays out of search. */
export function isStagingHostname(host: string | null | undefined): boolean {
  const hostname = hostnameOf(host);
  if (!hostname) return false;
  return hostname === STAGING_HOST || hostname.endsWith('.workers.dev');
}
