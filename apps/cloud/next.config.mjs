/** @type {import('next').NextConfig} */
const nextConfig = {
  // The API is the product here, not a set of pages. Every response is
  // generated per request, and the marketing site is still served as static
  // files by the app's own build — this deployment has no HTML to pre-render
  // beyond the two pages that describe it.
  reactStrictMode: true,
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'no-referrer' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
        ],
      },
    ];
  },
};

export default nextConfig;
