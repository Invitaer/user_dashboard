/**
 * @jest-environment node
 */
/**
 * Same-origin API proxy.
 *
 * In production the dashboard (vercel.app) and the API (railway.app) live on
 * different sites, so the session cookie the API sets is never sent to this
 * app and the middleware bounces every request back to /login. Routing API
 * calls through `/backend/*` on this origin makes the cookie first-party.
 */
import nextConfig from '../../next.config';
import { config as middlewareConfig } from '@/middleware';

const ORIGINAL_TARGET = process.env.API_PROXY_TARGET;

afterEach(() => {
  if (ORIGINAL_TARGET === undefined) delete process.env.API_PROXY_TARGET;
  else process.env.API_PROXY_TARGET = ORIGINAL_TARGET;
});

describe('next.config rewrites', () => {
  it('proxies /backend/* to API_PROXY_TARGET when it is set', async () => {
    process.env.API_PROXY_TARGET = 'https://api.example.com/';

    await expect(nextConfig.rewrites!()).resolves.toEqual([
      { source: '/backend/:path*', destination: 'https://api.example.com/:path*' },
    ]);
  });

  it('adds no rewrite when API_PROXY_TARGET is unset (local dev calls the API directly)', async () => {
    delete process.env.API_PROXY_TARGET;

    await expect(nextConfig.rewrites!()).resolves.toEqual([]);
  });
});

describe('middleware matcher', () => {
  const matches = (path: string) =>
    middlewareConfig.matcher.some((m) => new RegExp(`^${m}$`).test(path));

  it('skips proxied API calls so an anonymous login request is not redirected to /login', () => {
    expect(matches('/backend/auth/user/login')).toBe(false);
  });

  it('still guards app pages', () => {
    expect(matches('/events')).toBe(true);
    expect(matches('/login')).toBe(true);
  });
});
