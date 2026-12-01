// The image route: one picture of a project folder, for a `![alt](path)` link of a page.
// It uses the same path safety as the pages: only a picture file inside the project folder. Else 404.
// It serves raster formats only (`IMAGE_TYPES` in `lib/paths.ts`). An SVG file can hold a script, so it gives 404.
import fs from 'node:fs/promises';
import {getProject} from '@/lib/db';
import {resolveImage, resolveProjectFolder} from '@/lib/paths';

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
  const image = await resolveImage(projectReal, path);
  if (!image) return notFound();
  const body = await fs.readFile(/*turbopackIgnore: true*/ image.file);
  return new Response(body, {
    headers: {
      // The type comes from the extension of the file, never from its bytes, and the browser must not guess another.
      'Content-Type': image.type,
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; sandbox",
      'Cache-Control': 'no-cache',
    },
  });
}
