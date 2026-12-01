// Path safety: every project folder sits under one docs base folder.
import fs from 'node:fs/promises';
import path from 'node:path';

/** The docs base folder inside the container. The stack mounts it read only. */
export function docsBase(): string {
  return process.env.DOCS_BASE || '/docs';
}

function inside(root: string, target: string): boolean {
  return target === root || target.startsWith(root + path.sep);
}

/** Check the form of a registry folder. Returns an error text, or null when the form is good. */
export function folderFormError(folder: unknown): string | null {
  if (typeof folder !== 'string' || folder.trim() === '') return 'folder is empty';
  if (folder.length > 400) return 'folder is too long';
  if (folder.includes('\0') || folder.includes('\\')) return 'folder holds a bad character';
  if (path.isAbsolute(folder) || folder.startsWith('/') || folder.startsWith('~')) return 'folder is absolute';
  if (folder.split('/').some((part) => part === '..')) return 'folder holds a .. part';
  if (folder.split('/').some((part) => part === '.')) return 'folder holds a . part';
  return null;
}

/**
 * Resolve a registry folder to its real path under the docs base.
 * Returns null when the folder has a bad form, does not exist, is not a folder,
 * or resolves (after realpath) outside the base.
 */
export async function resolveProjectFolder(folder: string): Promise<string | null> {
  if (folderFormError(folder)) return null;
  try {
    const base = await fs.realpath(/*turbopackIgnore: true*/ docsBase());
    const real = await fs.realpath(/*turbopackIgnore: true*/ path.join(base, folder));
    if (!inside(base, real)) return null;
    if (!(await fs.stat(/*turbopackIgnore: true*/ real)).isDirectory()) return null;
    return real;
  } catch {
    return null;
  }
}

/** Check one URL segment of a page. Refuses `..`, `.`, separators and any encoded form of them. */
function segmentOk(segment: string): boolean {
  let s = segment;
  // Decode up to three times, so that a double-encoded `..` is refused too.
  for (let i = 0; i < 3; i++) {
    let next: string;
    try {
      next = decodeURIComponent(s);
    } catch {
      return false;
    }
    if (next === s) break;
    s = next;
  }
  if (s === '' || s === '.' || s === '..') return false;
  if (/[\/\\\0]/.test(s)) return false;
  if (s.includes('..')) return false;
  return true;
}

/** The largest page that the docs route serves. */
export const PAGE_MAX_BYTES = 1024 * 1024;

/**
 * Map the URL segments of a page to a `.md` file in the project folder.
 * `[]` maps to `index.md`. `a/b` maps to `a/b.md`, else to `a/b/index.md`.
 * Returns the real path and the path relative to the project, or null (the caller gives 404).
 */
export async function resolvePage(
  projectReal: string,
  segments: string[],
): Promise<{file: string; rel: string} | null> {
  if (!segments.every(segmentOk)) return null;
  const parts = segments.map((s) => decodeURIComponent(s));
  const candidates =
    parts.length === 0 ? ['index.md'] : [parts.join('/') + '.md', [...parts, 'index.md'].join('/')];
  for (const rel of candidates) {
    const joined = path.join(projectReal, rel);
    if (!inside(projectReal, joined)) return null;
    try {
      const real = await fs.realpath(/*turbopackIgnore: true*/ joined);
      // A symbolic link that leaves the project folder counts as outside.
      if (!inside(projectReal, real)) return null;
      const stat = await fs.stat(/*turbopackIgnore: true*/ real);
      if (stat.isFile() && stat.size <= PAGE_MAX_BYTES) return {file: real, rel};
    } catch {
      // Try the next candidate.
    }
  }
  return null;
}

/** The site URL of a page, from its path relative to the project folder. */
export function pageUrl(project: string, rel: string): string {
  let p = rel.replace(/\.md$/, '');
  if (p === 'index') p = '';
  else if (p.endsWith('/index')) p = p.slice(0, -'/index'.length);
  const tail = p ? '/' + p.split('/').map(encodeURIComponent).join('/') : '';
  return `/docs/${encodeURIComponent(project)}${tail}`;
}

/** The largest recording that the cast route serves. */
export const CAST_MAX_BYTES = 10 * 1024 * 1024;

/**
 * Map the URL segments of a recording to a `.cast` file in the project folder.
 * The same rules as a page: no `..`, no `.`, no separator, no encoded form of them, and the real path
 * stays inside the project folder. The last segment must end with `.cast` and must not start with a dot.
 * Returns the real path, or null (the caller gives 404).
 */
export async function resolveCast(projectReal: string, segments: string[]): Promise<string | null> {
  return resolveFile(projectReal, segments, ['.cast'], CAST_MAX_BYTES);
}

/**
 * Map URL segments to one file of the project folder whose name ends with one of the given extensions.
 * The extensions are lower case and start with a dot. The name must not start with a dot.
 * The real path stays inside the project folder and keeps one of the extensions.
 * Returns the real path, or null.
 */
async function resolveFile(
  projectReal: string,
  segments: string[],
  extensions: string[],
  maxBytes: number,
): Promise<string | null> {
  if (segments.length === 0 || !segments.every(segmentOk)) return null;
  const parts = segments.map((s) => decodeURIComponent(s));
  const name = parts[parts.length - 1];
  const hasExtension = (file: string) => extensions.some((ext) => file.toLowerCase().endsWith(ext));
  if (!hasExtension(name) || name.startsWith('.')) return null;
  const joined = path.join(projectReal, ...parts);
  if (!inside(projectReal, joined)) return null;
  try {
    const real = await fs.realpath(/*turbopackIgnore: true*/ joined);
    // A symbolic link that leaves the project folder counts as outside.
    if (!inside(projectReal, real) || !hasExtension(real)) return null;
    const stat = await fs.stat(/*turbopackIgnore: true*/ real);
    if (!stat.isFile() || stat.size > maxBytes) return null;
    return real;
  } catch {
    return null;
  }
}

/** The site URL of a recording, from its path relative to the project folder. */
export function castUrl(project: string, rel: string): string {
  return `/cast/${encodeURIComponent(project)}/${rel.split('/').map(encodeURIComponent).join('/')}`;
}

/** The largest picture that the image route serves. */
export const IMAGE_MAX_BYTES = 5 * 1024 * 1024;

/**
 * The picture types of the image route, by extension. Each one is a raster format.
 * SVG is not in the list: an SVG file can hold a script.
 */
export const IMAGE_TYPES: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
};

/** The content type of a picture file name, or null when the image route does not serve it. */
export function imageType(name: string): string | null {
  const dot = name.lastIndexOf('.');
  if (dot <= 0) return null;
  return IMAGE_TYPES[name.slice(dot).toLowerCase()] ?? null;
}

/**
 * Map the URL segments of a picture to a file in the project folder.
 * The same rules as a recording: no `..`, no `.`, no separator, no encoded form of them, and the real path
 * stays inside the project folder. The name must end with an extension of IMAGE_TYPES.
 * Returns the real path and the content type, or null (the caller gives 404).
 */
export async function resolveImage(
  projectReal: string,
  segments: string[],
): Promise<{file: string; type: string} | null> {
  const file = await resolveFile(projectReal, segments, Object.keys(IMAGE_TYPES), IMAGE_MAX_BYTES);
  if (!file) return null;
  const type = imageType(file);
  return type ? {file, type} : null;
}

/** The site URL of a picture, from its path relative to the project folder. */
export function imageUrl(project: string, rel: string): string {
  return `/image/${encodeURIComponent(project)}/${rel.split('/').map(encodeURIComponent).join('/')}`;
}
