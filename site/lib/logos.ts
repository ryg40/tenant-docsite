// The logos of the operator: read <LOGO_DIR>/<name>.svg, rebuild it from allowed parts, and cache it by change time and size.
import {constants} from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';

/** The registry name form of site/app/api/registry/route.ts. It holds no slash, so the file is a direct child of LOGO_DIR. */
const REGISTRY_NAME = /^[a-z0-9][a-z0-9._-]{0,62}$/;
/** The size limit of a logo file: 64 KiB. */
export const LOGO_MAX_BYTES = 64 * 1024;
const CACHE_MAX_ENTRIES = 500;

type CacheEntry = {ctimeMs: number; size: number; svg: string | null};
const cache = new Map<string, CacheEntry>();

/** The elements and the attributes of a logo: shapes, paint and gradients. No link, no style sheet, no script. */
const ELEMENTS = new Set(
  'svg g defs clipPath mask linearGradient radialGradient stop path rect circle ellipse line polyline polygon title desc'.split(' '),
);
const ATTRIBUTES = new Set(
  (
    'xmlns version viewBox preserveAspectRatio focusable id width height x y x1 y1 x2 y2 cx cy r rx ry fx fy d points ' +
    'transform fill fill-rule fill-opacity stroke stroke-width stroke-linecap stroke-linejoin stroke-miterlimit ' +
    'stroke-dasharray stroke-dashoffset stroke-opacity color opacity clip-path clip-rule clipPathUnits mask maskUnits ' +
    'maskContentUnits gradientUnits gradientTransform spreadMethod offset stop-color stop-opacity'
  ).split(' '),
);
// ASCII white space only: HTML does not see another space as white space, so it would read other attributes.
const TAG = /<(\/?)([A-Za-z]+)((?:[ \t\r\n]+[A-Za-z][A-Za-z0-9:-]*[ \t\r\n]*=[ \t\r\n]*(?:"[^"'<>&\\]*"|'[^"'<>&\\]*'))*)[ \t\r\n]*(\/?)>/y;
const ATTRIBUTE = /([A-Za-z][A-Za-z0-9:-]*)[ \t\r\n]*=[ \t\r\n]*(?:"([^"]*)"|'([^']*)')/g;

/** One attribute of the new SVG text, or null. An id and a reference get the prefix of the logo: all logos are on one page.
 *  No registry name and no id of a file holds a colon, so two logos never share an id. */
function cleanAttribute(key: string, value: string, prefix: string): string | null {
  if (!ATTRIBUTES.has(key)) return null;
  if (key === 'id') return /^[\w.-]+$/.test(value) ? ` id="${prefix}${value}"` : null;
  const reference = /^url\(#([\w.-]+)\)$/.exec(value);
  if (reference) return ` ${key}="url(#${prefix}${reference[1]})"`;
  return /url/i.test(value) ? null : ` ${key}="${value}"`;
}

/**
 * A new SVG text for the page, or null when the text is not one `svg` element of allowed elements and attributes.
 * The new text holds only what this function wrote: no comment and no character between two tags of the file.
 */
export function cleanLogoSvg(text: string, prefix: string): string | null {
  const svg = text.replace(/^\uFEFF/, '').replace(/<!--[\s\S]*?-->/g, '').trim();
  const open: string[] = [];
  let out = '';
  let at = 0;
  while (at < svg.length) {
    const next = svg.indexOf('<', at);
    if (next < 0) return null;
    const between = svg.slice(at, next);
    const inText = ['title', 'desc'].includes(open.at(-1) ?? '');
    if (inText ? between.includes('&') : between.trim()) return null;
    TAG.lastIndex = next;
    const tag = TAG.exec(svg);
    if (!tag || !ELEMENTS.has(tag[2])) return null;
    const [whole, close, name, attributes, selfClose] = tag;
    if (inText) out += between;
    if (close) {
      if (attributes || selfClose || open.pop() !== name) return null;
      out += `</${name}>`;
    } else {
      if (inText || (open.length === 0) !== (name === 'svg' && next === 0)) return null;
      out += `<${name}`;
      for (const [, key, double, single] of attributes.matchAll(ATTRIBUTE)) {
        const clean = cleanAttribute(key, (double ?? single).trim(), prefix);
        if (clean === null) return null;
        out += clean;
      }
      out += selfClose ? ' />' : '>';
      if (!selfClose) open.push(name);
    }
    at = next + whole.length;
    if (open.length === 0 && at < svg.length) return null;
  }
  return out && open.length === 0 ? out : null;
}

/** The SVG text of <LOGO_DIR>/<name>.svg for the page, or null when the file is missing or refused. A link is refused. */
export async function readLogoSvg(name: string): Promise<string | null> {
  if (!REGISTRY_NAME.test(name)) return null;
  const file = path.join(/*turbopackIgnore: true*/ process.env.LOGO_DIR || '/logos', `${name}.svg`);
  let handle: fs.FileHandle | undefined;
  try {
    handle = await fs.open(/*turbopackIgnore: true*/ file, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
    const stat = await handle.stat();
    if (!stat.isFile() || stat.size > LOGO_MAX_BYTES) return null;
    const cached = cache.get(file);
    if (cached && cached.ctimeMs === stat.ctimeMs && cached.size === stat.size) return cached.svg;
    const buffer = Buffer.alloc(LOGO_MAX_BYTES + 1);
    const {bytesRead} = await handle.read(buffer, 0, buffer.length, 0);
    if (bytesRead > LOGO_MAX_BYTES) return null;
    const svg = cleanLogoSvg(buffer.toString('utf8', 0, bytesRead), `logo:${name}:`);
    if (cache.size >= CACHE_MAX_ENTRIES) cache.clear();
    cache.set(file, {ctimeMs: stat.ctimeMs, size: stat.size, svg});
    return svg;
  } catch {
    return null;
  } finally {
    await handle?.close();
  }
}
