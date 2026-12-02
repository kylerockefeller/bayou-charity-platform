import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { createMiddlewareClient } from '@bayou/supabase/middleware';
import { isStagingHostname } from '@/lib/staging-host';

function withStagingRobots(response: NextResponse, request: NextRequest): NextResponse {
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host') ?? request.nextUrl.hostname;
  if (isStagingHostname(host)) {
    response.headers.set('X-Robots-Tag', 'noindex, nofollow');
  }
  return response;
}

function hasSupabaseAuthCookie(request: NextRequest): boolean {
  return request.cookies.getAll().some(
    (cookie) => cookie.name.startsWith('sb-') && cookie.name.includes('auth-token'),
  );
}

// A redirect here makes the Next.js action client wait on a flight stream that
// never arrives, so the Save button stays on "Saving…" forever.
function isServerAction(request: NextRequest): boolean {
  return request.headers.has('next-action');
}

export async function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host') ?? request.nextUrl.hostname;
  // Public guide chat exists only on the staging Worker. bayoucharity.org gets 404.
  if (path === '/almanac/ask' || path.startsWith('/api/ask')) {
    if (!isStagingHostname(host)) {
      return path.startsWith('/api/ask')
        ? NextResponse.json({ error: 'Not found' }, { status: 404 })
        : new NextResponse('Not found', { status: 404 });
    }
  }

  if (!path.startsWith('/members')) {
    return withStagingRobots(NextResponse.next(), request);
  }

  // No session cookie means there is nothing to refresh. Skip getUser()
  // so an anonymous visit does not round-trip to Supabase Auth.
  if (!hasSupabaseAuthCookie(request)) {
    if (isServerAction(request)) return withStagingRobots(NextResponse.next(), request);
    return withStagingRobots(NextResponse.redirect(new URL('/sign-in', request.url)), request);
  }

  const response = NextResponse.next();
  const supabase = createMiddlewareClient(request, response);

  // getUser() validates with Supabase auth server and refreshes the cookie.
  // Client pages should use getSession() after this so they do not refresh again.
  const { data: { user }, error } = await supabase.auth.getUser();

  if (error || !user) {
    if (isServerAction(request)) return withStagingRobots(response, request);
    return withStagingRobots(NextResponse.redirect(new URL('/sign-in', request.url)), request);
  }

  if (request.nextUrl.pathname.startsWith('/members/admin')) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single();

    if (profile?.role !== 'admin') {
      if (isServerAction(request)) return withStagingRobots(response, request);
      return withStagingRobots(NextResponse.redirect(new URL('/members/feed', request.url)), request);
    }
  }

  return withStagingRobots(response, request);
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|mp4)$).*)'],
};
