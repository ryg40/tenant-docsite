// The cast route: one asciinema recording (`.cast`) of a project folder, as plain text.
// It uses the same path safety as the pages: only a `.cast` file inside the project folder. Else 404.
import fs from 'node:fs/promises';
import {getProject} from '@/lib/db';
import {resolveCast, resolveProjectFolder} from '@/lib/paths';

export const dynamic = 'force-dynamic';

type Context = {params: Promise<{project: string; path: string[]}>};

const notFound = () => new Response('Not found\n', {status: 404, headers: {'Content-Type': 'text/plain'}});

export async function GET(_request: Request, {params}: Context) {
  const {project, path = []} = await params;
  let name: string;
  try {
    name = decodeURIComponent(project);
  } catch {
    return notFound();
  }
  const row = await getProject(name);
  if (!row) return notFound();
  const projectReal = await resolveProjectFolder(row.folder);
  if (!projectReal) return notFound();
  const file = await resolveCast(projectReal, path);
  if (!file) return notFound();
  const body = await fs.readFile(/*turbopackIgnore: true*/ file);
  return new Response(body, {
    headers: {
      // Plain text: a browser shows the file and never runs it.
      'Content-Type': 'text/plain; charset=utf-8',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; sandbox",
      'Cache-Control': 'no-cache',
    },
  });
}
