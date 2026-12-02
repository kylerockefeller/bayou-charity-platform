// Staging-only behavior must be decided from the request host. This branch
// deploys to the workers.dev staging Worker and later merges to main, which
// serves bayoucharity.org. A build-time flag would noindex the live site.

const STAGING_HOST = 'bayou-charity-web-staging.bayoucharity.workers.dev';

export function isStagingHostname(host: string | null | undefined): boolean {
  if (!host) return false;
  const hostname = host.split(',')[0].trim().split(':')[0].toLowerCase();
  return hostname === STAGING_HOST || hostname.endsWith('.workers.dev');
}
