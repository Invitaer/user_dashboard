import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { SESSION_COOKIE } from '@/lib/session';

const PUBLIC_PATHS = ['/login', '/api/auth/callback'];

function decodeExp(token: string): number | null {
  try {
    const parts = token.split('.');
    if (parts.length < 2) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const pad = base64.length % 4;
    const padded = pad ? base64 + '='.repeat(4 - pad) : base64;
    const payload = JSON.parse(Buffer.from(padded, 'base64').toString('utf8'));
    return typeof payload.exp === 'number' ? payload.exp : null;
  } catch {
    return null;
  }
}

export function middleware(request: NextRequest) {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const { pathname } = request.nextUrl;

  const isPublicPath = PUBLIC_PATHS.some((p) => pathname.startsWith(p));

  // Check for expired token
  if (token) {
    const exp = decodeExp(token);
    if (exp !== null && Date.now() / 1000 > exp) {
      const response = NextResponse.redirect(new URL('/login', request.url));
      response.cookies.set(SESSION_COOKIE, '', { maxAge: 0, path: '/' });
      return response;
    }
  }

  if (!token && !isPublicPath) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  if (token && isPublicPath) {
    return NextResponse.redirect(new URL('/', request.url));
  }

  return NextResponse.next();
}

export const config = {
  // `backend` is the same-origin API proxy (see next.config.ts); it must reach the
  // API untouched, including the anonymous login request.
  matcher: ['/((?!api|backend|_next/static|_next/image|favicon.ico).*)'],
};
