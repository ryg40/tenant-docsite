// The data of the home page: for each registry row, the title, the first paragraph and the sections of the project.
// It reads only index.md and sidebar.yaml inside the registry folder, through the path rules of lib/paths.ts.
// It does not compile the page: the description is plain text, and no code of a page runs.
import fs from 'node:fs/promises';
import {parse as parseYaml} from 'yaml';
import {listProjects, type RegistryRow} from './db';
import {readLogoSvg} from './logos';
import {orderSites} from './order';
import {pageUrl, resolvePage, resolveProjectFolder} from './paths';
import {readSidebar} from './sidebar';

/** The part of index.md that the home page reads. A larger file gives only its start. */
const INDEX_MAX_BYTES = 64 * 1024;
/** The longest Markdown text that plainText reads. A cap keeps the regular expressions fast on hostile input. */
const PARAGRAPH_MAX_CHARS = 1000;
/** The longest title of a card. */
const TITLE_MAX_CHARS = 120;

export type SiteLink = {name: string; url: string; title: string};
export type ProjectSection = {label: string; url: string};
export type ProjectCard = {
  id: number;
  name: string;
  url: string;
  title: string;
  description: string | null;
  sections: ProjectSection[];
  logoSvg: string | null;
};

/** Split the YAML frontmatter from the body. Returns the title of the frontmatter, when it is a string. */
function splitFrontmatter(text: string): {title: string | null; body: string} {
  const match = /^---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/.exec(text);
  if (!match) return {title: null, body: text};
  let title: string | null = null;
  try {
    const data = parseYaml(match[1]);
    if (data && typeof data === 'object' && typeof data.title === 'string' && data.title.trim()) {
      title = data.title.trim().slice(0, TITLE_MAX_CHARS);
    }
  } catch {
    // A bad frontmatter gives no title. The card then shows the row name.
  }
  return {title, body: text.slice(match[0].length)};
}

/**
 * Turn Markdown inline syntax into plain text: no emphasis, no code marks, no link syntax, no HTML tags.
 * It reads only the first PARAGRAPH_MAX_CHARS characters: the link rules are quadratic on many unclosed `[`.
 */
export function plainText(markdown: string): string {
  return markdown
    .slice(0, PARAGRAPH_MAX_CHARS)
    .replace(/<[^>]*>/g, '')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]*)\]\[[^\]]*\]/g, '$1')
    .replace(/`+([^`]*)`+/g, '$1')
    .replace(/(\*\*|__)(.+?)\1/g, '$2')
    .replace(/(^|[^\w*])[*_]([^*_\s][^*_]*?)[*_](?=[^\w*]|$)/g, '$1$2')
    .replace(/\\([\\`*_{}\[\]()#+\-.!>])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Drop the first sentence when it ends with "start here.".
 * The landing template of the docsite skills starts each index.md with "If you want X, start here.".
 * On a card that sentence points nowhere; the next sentence says what the product is.
 * When nothing is left, the whole text stays.
 */
function dropStartHere(text: string): string {
  const first = /^[\s\S]*?[.!?](?=\s|$)/.exec(text);
  if (!first || !first[0].endsWith('start here.')) return text;
  return text.slice(first[0].length).trim() || text;
}

/** Read at most INDEX_MAX_BYTES of a file, as UTF-8 text. */
async function readStart(file: string): Promise<string> {
  const handle = await fs.open(/*turbopackIgnore: true*/ file, 'r');
  try {
    const buffer = Buffer.alloc(INDEX_MAX_BYTES);
    const {bytesRead} = await handle.read(buffer, 0, INDEX_MAX_BYTES, 0);
    return buffer.subarray(0, bytesRead).toString('utf8');
  } finally {
    await handle.close();
  }
}

/** The first paragraph of the body after the H1, as plain text. Lists, quotes, tables, code and headings are no paragraph. */
export function firstParagraph(body: string): string | null {
  const lines = body.split(/\r?\n/);
  const h1 = lines.findIndex((line) => /^#\s/.test(line));
  const blocks: string[][] = [];
  let current: string[] = [];
  for (const line of lines.slice(h1 + 1)) {
    if (line.trim() === '') {
      if (current.length) blocks.push(current);
      current = [];
    } else current.push(line);
  }
  if (current.length) blocks.push(current);
  const paragraph = blocks.find((block) => !/^\s*(#|>|[-*+]\s|\d+[.)]\s|\||```|~~~|<|!\[)/.test(block[0]));
  if (!paragraph) return null;
  const text = dropStartHere(plainText(paragraph.join(' ')));
  return text || null;
}

async function readCard(row: RegistryRow): Promise<ProjectCard> {
  const logoSvg = row.name === 'tenant-docsite' ? null : await readLogoSvg(row.name);
  const card: ProjectCard = {
    id: row.id,
    name: row.name,
    url: pageUrl(row.name, 'index.md'),
    title: row.name,
    description: null,
    sections: [],
    logoSvg,
  };
  const projectReal = await resolveProjectFolder(row.folder);
  if (!projectReal) return card;
  const [page, sidebar] = await Promise.all([resolvePage(projectReal, []), readSidebar(projectReal, row.name)]);
  card.sections = sidebar.flatMap((s) => (s.pages[0] ? [{label: s.section, url: s.pages[0].url}] : []));
  if (!page) return card;
  try {
    const {title, body} = splitFrontmatter(await readStart(page.file));
    if (title) card.title = title;
    card.description = firstParagraph(body);
  } catch {
    // An unreadable index.md gives the card without a description.
  }
  return card;
}

/** One card for each registry row, in the order of the rows. The files of all rows are read in parallel. */
export function readProjectCards(rows: RegistryRow[]): Promise<ProjectCard[]> {
  return Promise.all(rows.map(readCard));
}

/** The link of one site in the header: the landing page and the title of index.md, as the card shows it. */
async function readSiteLink(row: RegistryRow): Promise<SiteLink> {
  const link: SiteLink = {name: row.name, url: pageUrl(row.name, 'index.md'), title: row.name};
  const projectReal = await resolveProjectFolder(row.folder);
  if (!projectReal) return link;
  const page = await resolvePage(projectReal, []);
  if (!page) return link;
  try {
    const {title} = splitFrontmatter(await readStart(page.file));
    if (title) link.title = title;
  } catch {
    // An unreadable index.md gives the registry name.
  }
  return link;
}

/** One header link for each registry row, in the order of the site (lib/order.ts). */
export async function readSiteLinks(): Promise<SiteLink[]> {
  return Promise.all(orderSites(await listProjects()).map(readSiteLink));
}
