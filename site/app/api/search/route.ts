// GET /api/search?q=<words>. The search of all projects in the registry.
// The proxy lets this route through with no login: it reads only the `.md` files of the registry folders.
import {NextResponse, type NextRequest} from 'next/server';
import {search} from '@/lib/search';

export const dynamic = 'force-dynamic';

const QUERY_MAX = 200;

const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  NextResponse.json(body, {status, headers: {'Cache-Control': 'no-store', ...headers}});

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get('q');
  if (q === null || q.length < 1 || q.length > QUERY_MAX) {
    return json({error: `q must have 1 to ${QUERY_MAX} characters`}, 400);
  }
  try {
    return json({results: await search(q)});
  } catch {
    return json({error: 'the search index is not available'}, 503);
  }
}

const notAllowed = () => json({error: 'method not allowed'}, 405, {Allow: 'GET'});

export {notAllowed as POST, notAllowed as PUT, notAllowed as PATCH, notAllowed as DELETE};
