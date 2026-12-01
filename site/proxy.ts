// The request gate of the site (the Next.js 16 name of middleware).
// - Basic Auth on /registry and on all of /api/ except /api/search. Docs pages and the search stay open.
// - When the user or the password is not set, the protected routes refuse every request.
// - A docs URL, a cast URL or an image URL that holds `..`, in plain or encoded form, gives 404.
import {NextResponse, type NextRequest} from 'next/server';
import {basicAuthValues} from '@/lib/auth';

const encoder = new TextEncoder();

async function digest(text: string): Promise<Uint8Array> {
  return new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(text)));
}

/** Compare two texts in constant time: both go through SHA-256, then every byte is compared. */
async function sameText(a: string, b: string): Promise<boolean> {
  const [x, y] = await Promise.all([digest(a), digest(b)]);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}

function parseBasic(header: string | null): {user: string; password: string} | null {
  if (!header || !/^basic /i.test(header)) return null;
  let decoded: string;
  try {
    // The value is base64 of UTF-8 bytes, so that a non-ASCII user or password can match.
    const bytes = Uint8Array.from(atob(header.slice(6).trim()), (c) => c.charCodeAt(0));
    decoded = new TextDecoder('utf-8', {fatal: true}).decode(bytes);
  } catch {
    return null;
  }
  const colon = decoded.indexOf(':');
  if (colon < 0) return null;
  return {user: decoded.slice(0, colon), password: decoded.slice(colon + 1)};
}

const challenge = () =>
  new NextResponse('Authentication required\n', {
    status: 401,
    headers: {'WWW-Authenticate': 'Basic realm="docsite", charset="UTF-8"', 'Content-Type': 'text/plain'},
  });

export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  // The raw path part of the URL only: a `%2e` in the query is not a path segment.
  const raw = request.url.replace(/^[a-z][a-z0-9+.-]*:\/\/[^/]*/i, '').split(/[?#]/)[0];

  if (pathname.startsWith('/docs') || pathname === '/cast' || pathname.startsWith('/cast/') ||
    pathname === '/image' || pathname.startsWith('/image/')) {
    if (/(^|\/)\.\.?(\/|$)/.test(pathname) || /%2e|%252e/i.test(raw) || raw.includes('/../')) {
      return new NextResponse('Not found\n', {status: 404, headers: {'Content-Type': 'text/plain'}});
    }
    return NextResponse.next();
  }

  // The search route is open, as the docs pages are: it returns only text of the docs pages.
  // Only this exact path is open. Every other /api/ route keeps Basic Auth.
  if (pathname === '/api/search') return NextResponse.next();

  const expected = basicAuthValues();
  if (!expected) {
    // Never fall open: no configured credentials means no access.
    return new NextResponse('Authentication is not configured\n', {status: 503, headers: {'Content-Type': 'text/plain'}});
  }
  const given = parseBasic(request.headers.get('authorization'));
  if (!given) return challenge();
  const [userOk, passwordOk] = await Promise.all([
    sameText(given.user, expected.user),
    sameText(given.password, expected.password),
  ]);
  if (!(userOk && passwordOk)) return challenge();
  return NextResponse.next();
}

export const config = {
  matcher: ['/registry', '/registry/:path*', '/api/:path*', '/docs/:path*', '/cast/:path*', '/image/:path*'],
};
