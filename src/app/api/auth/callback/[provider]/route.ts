import { NextRequest, NextResponse } from 'next/server';
import { SESSION_COOKIE } from '@/lib/session';

/**
 * Landing point after the API finishes the OAuth dance.
 *
 * The API now sets the httpOnly session cookie itself before redirecting here,
 * so this route neither receives nor sets a token. It used to take the JWT as
 * `?token=`, which parked a 7-day credential in browser history, the Referer
 * header and every proxy log in between.
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ provider: string }> },
) {
  const { provider } = await params;
  const validProviders = ['google', 'facebook'];
  if (!validProviders.includes(provider)) {
    return NextResponse.redirect(new URL('/login?error=oauth_failed', request.url));
  }

  // The cookie is written on the API's origin and shared with this one, so its
  // presence here is what tells us the sign-in actually completed.
  if (!request.cookies.get(SESSION_COOKIE)?.value) {
    return NextResponse.redirect(new URL('/login?error=oauth_failed', request.url));
  }

  return NextResponse.redirect(new URL('/', request.url));
}
