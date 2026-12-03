'use client';

import Script from 'next/script';
import { usePathname } from 'next/navigation';

// Cookie-free, aggregate-only Cloudflare Web Analytics.
// Renders nothing unless a token is supplied at build time, so merging this
// file to main does NOT turn analytics on for the live site.
const BEACON_SRC = 'https://static.cloudflareinsights.com/beacon.min.js';

// Never start the beacon on member, sign-in, API, share or form-handling routes.
// /volunteer is intentionally NOT excluded (open question for Kyle).
export const EXCLUDED_PREFIXES = [
  '/members', // includes /members/admin
  '/sign-in',
  '/auth',
  '/api',
  '/monitoring', // Sentry tunnel route
  '/share', // /share/catch/[id], /share/gallery/[id]
  '/preview',
  '/data-deletion', // request form
];

export function isExcluded(pathname: string | null): boolean {
  if (!pathname) return false;
  return EXCLUDED_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

export function CloudflareWebAnalytics({ token }: { token?: string }) {
  const pathname = usePathname();
  if (!token || isExcluded(pathname)) return null;
  return (
    <Script
      id="cf-web-analytics"
      strategy="afterInteractive"
      type="module"
      crossOrigin="anonymous"
      src={BEACON_SRC}
      data-cf-beacon={JSON.stringify({ token })}
    />
  );
}
