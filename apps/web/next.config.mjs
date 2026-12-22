import { withSentryConfig } from '@sentry/nextjs';
import bundleAnalyzer from '@next/bundle-analyzer';

const withBundleAnalyzer = bundleAnalyzer({ enabled: process.env.ANALYZE === 'true' });

// Report-only until members map tiles, Zeffy frames, OAuth, and photo
// crops have been checked in a browser. frame-src allows the privacy-enhanced
// YouTube player (guide page and homepage). img-src allows i.ytimg.com
// thumbnails for that homepage player and the recent-videos strip.
// No www.youtube.com frame. The strip uses a plain img, not the optimizer.
const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "script-src 'self' 'unsafe-inline' https://static.cloudflareinsights.com",
  "style-src 'self' 'unsafe-inline' https://unpkg.com",
  "img-src 'self' blob: data: https://*.supabase.co https://server.arcgisonline.com https://tile.openstreetmap.org https://gis.charttools.noaa.gov https://*.googleusercontent.com https://*.fbcdn.net https://platform-lookaside.fbsbx.com https://unpkg.com https://i.ytimg.com",
  "media-src 'self' blob:",
  "font-src 'self' data:",
  "connect-src 'self' https://*.supabase.co wss://*.supabase.co https://api.open-meteo.com https://nominatim.openstreetmap.org https://*.sentry.io https://*.ingest.sentry.io https://*.ingest.us.sentry.io https://cloudflareinsights.com",
  "frame-src 'self' https://www.youtube-nocookie.com https://www.zeffy.com",
  "frame-ancestors 'self'",
  "worker-src 'self' blob:",
  "form-action 'self'",
].join('; ');

const SECURITY_HEADERS = [
  { key: 'Content-Security-Policy-Report-Only', value: CONTENT_SECURITY_POLICY },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=(self), payment=(self "https://www.zeffy.com"), usb=()',
  },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  webpack(config, { isServer }) {
    if (!isServer) {
      const existing = config.optimization.splitChunks?.cacheGroups ?? {};
      config.optimization.splitChunks = {
        ...config.optimization.splitChunks,
        cacheGroups: {
          ...existing,
          // Keep leaflet out of shared sync chunks — it's only needed on
          // /innisfree and /members/map (both load it via dynamic import)
          leaflet: {
            test: /node_modules[\\/]leaflet/,
            chunks: 'async',
            name: 'leaflet',
            enforce: true,
            priority: 30,
          },
        },
      };
    }
    return config;
  },
  images: {
    // Drop the default 3840 width so full-bleed backgrounds are not requested
    // at 3840px. 2048 covers a retina laptop.
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048],
    // Pin photos are not listed. /_next/image must not fetch pin-photos, including
    // an old public URL that the storage CDN still has cached. Members load a
    // signed URL directly. Gallery and avatar public objects stay allowed.
    remotePatterns: [
      ...['osiramhnynhwmlfyuqcp.supabase.co', 'sycwrikoirwwqnqtznru.supabase.co'].flatMap((hostname) =>
        ['gallery-public', 'avatars'].map((bucket) => ({
          protocol: 'https',
          hostname,
          port: '',
          pathname: `/storage/v1/object/public/${bucket}/**`,
        })),
      ),
      {
        protocol: 'https',
        hostname: 'lh3.googleusercontent.com',
      },
      {
        protocol: 'https',
        hostname: '*.googleusercontent.com',
      },
      {
        protocol: 'https',
        hostname: 'platform-lookaside.fbsbx.com',
      },
      {
        protocol: 'https',
        hostname: '*.fbcdn.net',
      },
      {
        protocol: 'https',
        hostname: 'i.ytimg.com',
        port: '',
        pathname: '/vi/*/hqdefault.jpg',
      },
    ],
  },
  transpilePackages: ['@bayou/ui', '@bayou/supabase'],
  outputFileTracingIncludes: {
    '/api/preview/forecast-card': [
      './lib/share/fonts/**/*',
      './public/brand/bayou-charity-logo-light-text.png',
      './public/Photos/Skyline Marsh golden hue.jpg',
    ],
  },
  async headers() {
    return [
      {
        // Enforced clickjacking, sniffing, and referrer limits. The CSP below
        // is report-only: members maps, Zeffy, OAuth, and photo crops were not
        // fully exercised, so a blocking policy could take those pages down.
        source: '/(.*)',
        headers: SECURITY_HEADERS,
      },
      {
        source: '/_next/image',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' },
        ],
      },
      {
        source: '/preview/:path*',
        headers: [
          { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
        ],
      },
    ];
  },
  // Legacy static-site paths from before the Next.js rebuild. These 404'd silently
  // for months: Meta's app config still pointed at /privacy.html, so Meta could not
  // find a privacy policy and DISABLED the Facebook app — which took Facebook sign-in
  // down (no successful facebook auth since 2026-07-29) with no notification that
  // reached anyone. Anything else still linking the old paths (Search Console,
  // directories, old emails, printed material) hits the same dead end.
  // 308 permanent so external configs and crawlers update their target.
  async redirects() {
    return [
      { source: '/privacy.html', destination: '/privacy', permanent: true },
      { source: '/terms.html', destination: '/terms', permanent: true },
      { source: '/about.html', destination: '/about', permanent: true },
      { source: '/donate.html', destination: '/donate', permanent: true },
      { source: '/volunteer.html', destination: '/volunteer', permanent: true },
      { source: '/gallery.html', destination: '/gallery', permanent: true },
      { source: '/index.html', destination: '/', permanent: true },
      // No /contact route exists in the rebuild — send it somewhere useful
      // rather than to another 404.
      { source: '/contact.html', destination: '/volunteer', permanent: true },
    ];
  },
};

export default withBundleAnalyzer(withSentryConfig(nextConfig, {
  org: process.env.SENTRY_ORG || 'bayou-charity',
  project: process.env.SENTRY_PROJECT || 'bayou-web',
  silent: !process.env.CI,
  widenClientFileUpload: true,
  tunnelRoute: '/monitoring',
}));
