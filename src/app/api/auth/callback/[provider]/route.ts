import { NextRequest, NextResponse } from 'next/server';
import { decodeJwtPayload } from '@/lib/auth';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ provider: string }> }
) {
  const { provider } = await params;
  const validProviders = ['google', 'facebook'];
  if (!validProviders.includes(provider)) {
    return NextResponse.redirect(new URL('/login?error=oauth_failed', request.url));
  }

  const token = request.nextUrl.searchParams.get('token');
  if (!token) {
    return NextResponse.redirect(new URL('/login?error=oauth_failed', request.url));
  }

  const user = decodeJwtPayload(token);
  if (!user) {
    return NextResponse.redirect(new URL('/login?error=oauth_failed', request.url));
  }

  const response = NextResponse.redirect(new URL('/', request.url));
  response.cookies.set('auth_token', token, {
    path: '/',
    maxAge: 60 * 60 * 24 * 7, // 7 days
    sameSite: 'lax',
    httpOnly: false, // client-side reads needed for Bearer header (matches credential flow)
    secure: process.env.NODE_ENV === 'production',
  });
  return response;
}
