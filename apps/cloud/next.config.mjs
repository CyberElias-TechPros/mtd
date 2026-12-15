/** @type {import('next').NextConfig} */
const nextConfig = {
  // The API is the product here, not a set of pages. Every response is
  // generated per request; the only HTML is the two pages that describe the
  // deployment (the status page and `/admin`). The public site and the app are
  // one build in `apps/mobile` — this project is not part of it.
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
