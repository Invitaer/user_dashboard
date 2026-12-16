import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  output: 'standalone',

  /**
   * Same-origin proxy to the API. In production this app and the API are on
   * different sites, so the httpOnly session cookie the API sets would belong
   * to the API's domain and never reach this app's middleware. Calling the API
   * through `/backend/*` (NEXT_PUBLIC_API_URL=/backend) keeps it first-party.
   * Unset in local dev, where both run on localhost and share cookies.
   */
  async rewrites() {
    const target = process.env.API_PROXY_TARGET?.replace(/\/+$/, '');
    if (!target) return [];
    return [{ source: '/backend/:path*', destination: `${target}/:path*` }];
  },
};

export default nextConfig;
