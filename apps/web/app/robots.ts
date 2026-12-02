import type { MetadataRoute } from 'next'
import { headers } from 'next/headers'
import { isStagingHostname } from '@/lib/staging-host'

// Host is read per request. See isStagingHostname: workers.dev is not indexed,
// and bayoucharity.org keeps the public rules after this branch reaches main.
export default async function robots(): Promise<MetadataRoute.Robots> {
  const headerList = await headers()
  const host = headerList.get('x-forwarded-host') ?? headerList.get('host')
  if (isStagingHostname(host)) {
    return {
      rules: {
        userAgent: '*',
        disallow: '/',
      },
    }
  }

  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/members/', '/auth/', '/sign-in', '/preview/'],
    },
    sitemap: 'https://bayoucharity.org/sitemap.xml',
  }
}
