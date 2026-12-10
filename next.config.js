/** @type {import('next').NextConfig} */

const defaultRuntimeCaching = require('next-pwa/cache');

const safeRuntimeCaching = defaultRuntimeCaching.map((entry) => {
  const name = entry?.options?.cacheName;
  if (name === 'apis' || name === 'cross-origin') {
    return {
      urlPattern: entry.urlPattern,
      handler: 'NetworkOnly',
      method: entry.method,
    };
  }
  return entry;
});

const withPWA = require('next-pwa')({
  dest: 'public',
  register: true,
  skipWaiting: true,
  disable: process.env.NODE_ENV === 'development',
  runtimeCaching: safeRuntimeCaching,
});

const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  { key: 'X-DNS-Prefetch-Control', value: 'off' },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' },
];

const nextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: '/:path*',
        headers: securityHeaders,
      },
    ];
  },
  images: {
    unoptimized: true,
  },
};

module.exports = withPWA(nextConfig);
