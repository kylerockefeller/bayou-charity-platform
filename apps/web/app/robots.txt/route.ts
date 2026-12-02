import { isStagingHostname } from '@/lib/staging-host'

export const dynamic = 'force-dynamic'

// Host is read per request. See isStagingHostname: workers.dev is not indexed,
// and bayoucharity.org keeps the public rules after this branch reaches main.
const PUBLIC_ROBOTS = `User-Agent: *
Allow: /
Disallow: /members/
Disallow: /auth/
Disallow: /sign-in
Disallow: /preview/

Sitemap: https://bayoucharity.org/sitemap.xml
`

const STAGING_ROBOTS = `User-agent: *
Disallow: /
`

export function GET(request: Request) {
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host')
  const body = isStagingHostname(host) ? STAGING_ROBOTS : PUBLIC_ROBOTS
  return new Response(body, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  })
}
