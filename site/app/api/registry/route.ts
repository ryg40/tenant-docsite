// GET and POST /api/registry. The proxy puts Basic Auth in front of this route.
import {NextResponse, type NextRequest} from 'next/server';
import {listProjects, saveProject} from '@/lib/db';
import {folderFormError, resolveProjectFolder} from '@/lib/paths';

export const dynamic = 'force-dynamic';

const NAME = /^[a-z0-9][a-z0-9._-]{0,62}$/;
const BRANCH = /^[A-Za-z0-9._\/-]{0,200}$/;

const bad = (error: string, status = 400) => NextResponse.json({error}, {status});

export async function GET() {
  return NextResponse.json({rows: await listProjects()});
}

export async function POST(request: NextRequest) {
  // A JSON body only: a plain cross-site form cannot send it without a preflight.
  if (!(request.headers.get('content-type') ?? '').toLowerCase().startsWith('application/json')) {
    return bad('the body must be application/json', 415);
  }
  const origin = request.headers.get('origin');
  if (origin && origin !== 'null') {
    try {
      if (new URL(origin).host !== request.headers.get('host')) return bad('cross-origin request', 403);
    } catch {
      return bad('bad origin', 403);
    }
  }
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return bad('the body is not JSON');
  }
  if (!body || typeof body !== 'object') return bad('the body is not an object');

  const {id, name, folder, branch} = body as {id?: unknown; name?: unknown; folder?: unknown; branch?: unknown};
  if (id !== undefined && id !== null && !(Number.isInteger(id) && (id as number) > 0)) return bad('id is not a positive integer');
  if (typeof name !== 'string' || !NAME.test(name)) return bad('name must match ' + NAME.source);
  const branchText = branch === undefined || branch === null ? '' : branch;
  if (typeof branchText !== 'string' || !BRANCH.test(branchText)) return bad('branch must match ' + BRANCH.source);
  const formError = folderFormError(folder);
  if (formError) return bad(formError);
  if (!(await resolveProjectFolder(folder as string))) {
    return bad('folder is not a folder under the docs base');
  }

  try {
    const row = await saveProject({
      id: typeof id === 'number' ? id : undefined,
      name,
      folder: (folder as string).replace(/\/+$/, ''),
      branch: branchText,
    });
    if (!row) return bad('no row with this id', 404);
    return NextResponse.json({row});
  } catch (error) {
    if ((error as {code?: string}).code === '23505') return bad('a row with this name exists', 409);
    throw error;
  }
}
