// The search index of all projects in the registry, and its ranking.
// The index reads only `.md` files with a real path inside a registry folder. It lives in memory.
import fs from 'node:fs/promises';
import path from 'node:path';
import GithubSlugger from 'github-slugger';
import {parse as parseYaml} from 'yaml';
import {listProjects} from './db';
import {pageUrl, resolveProjectFolder} from './paths';
import {readSidebar} from './sidebar';

export type SearchResult = {
  project: string;
  /** The section of the page in sidebar.yaml, or '' for a page that is not in it. */
  section: string;
  /** The group of the page in its section, or ''. */
  group: string;
  title: string;
  url: string;
  heading: string;
  anchor: string;
  snippet: string;
};

/** One part of a page: the text from one heading to the next. */
type Part = {
  project: string;
  section: string;
  group: string;
  title: string;
  url: string;
  heading: string;
  anchor: string;
  text: string;
  titleLower: string;
  headingLower: string;
  textLower: string;
};

type FileEntry = {project: string; real: string; rel: string; mtimeMs: number; size: number};

/** The place of a page in sidebar.yaml. */
type Place = {section: string; group: string};

/** The index waits this long before it looks for a change on disk or in the registry. */
const CHECK_AFTER_MS = 60_000;
/** The largest file that the index reads. */
const FILE_MAX_BYTES = 2 * 1024 * 1024;
/** The most `.md` files that the index reads in one project. */
const FILES_MAX = 5000;
/** The most results of one query. */
const RESULTS_MAX = 20;
/** The most results of one page in one query. */
const PER_PAGE_MAX = 3;
/** The length of a snippet, in characters. */
const SNIPPET_CHARS = 160;
/** The index reads this many characters of one line. It cuts the rest before any regular expression runs. */
const LINE_MAX_CHARS = 2000;
/** The index reads this many characters of one file. It skips the rest. */
const FILE_TEXT_MAX = 256 * 1024;
/** The most lines of one file. The index skips the rest of the file. */
const LINES_MAX = 10_000;
/** The most parts (headings) of one file. The index skips the rest of the file. */
const PARTS_MAX = 2000;
/** The most characters of all files in the index. The index skips the files after this limit. */
const INDEX_TEXT_MAX = 16 * 1024 * 1024;
/** The most parts of all files in the index. The index skips the parts and the files after this limit. */
const INDEX_PARTS_MAX = 200_000;
/** The longest frontmatter block that the index parses. The YAML parse of a longer block can take seconds. */
const FRONTMATTER_MAX = 4096;

function inside(root: string, target: string): boolean {
  return target === root || target.startsWith(root + path.sep);
}

/**
 * Walk a project folder. Keep each `.md` file whose real path is inside the folder.
 * Skip `node_modules`, a hidden file or folder, and a symbolic link that leaves the folder.
 */
async function walkProject(project: string, root: string): Promise<FileEntry[]> {
  const files: FileEntry[] = [];
  const seen = new Set<string>([root]);
  const queue: {dir: string; rel: string}[] = [{dir: root, rel: ''}];
  while (queue.length > 0 && files.length < FILES_MAX) {
    const {dir, rel} = queue.shift()!;
    let entries;
    try {
      entries = await fs.readdir(/*turbopackIgnore: true*/ dir, {withFileTypes: true});
    } catch {
      continue;
    }
    entries.sort((a, b) => a.name.localeCompare(b.name));
    for (const entry of entries) {
      if (entry.name.startsWith('.') || entry.name === 'node_modules') continue;
      const isDir = entry.isDirectory();
      const isLink = entry.isSymbolicLink();
      // A symbolic link can point to a folder or a file: the real path decides below.
      if (!isDir && !isLink && !(entry.isFile() && entry.name.endsWith('.md'))) continue;
      const joined = path.join(dir, entry.name);
      const childRel = rel ? `${rel}/${entry.name}` : entry.name;
      let real: string;
      let stat;
      try {
        real = await fs.realpath(/*turbopackIgnore: true*/ joined);
        // A symbolic link that leaves the project folder counts as outside.
        if (!inside(root, real)) continue;
        stat = await fs.stat(/*turbopackIgnore: true*/ real);
      } catch {
        continue;
      }
      if (stat.isDirectory()) {
        if (seen.has(real)) continue;
        seen.add(real);
        queue.push({dir: real, rel: childRel});
      } else if (stat.isFile() && entry.name.endsWith('.md') && real.endsWith('.md') && stat.size <= FILE_MAX_BYTES) {
        files.push({project, real, rel: childRel, mtimeMs: stat.mtimeMs, size: stat.size});
        if (files.length >= FILES_MAX) break;
      }
    }
  }
  return files;
}

/**
 * Remove each element `<script ...>...</script>` and `<style ...>...</style>`, and each comment `<!-- ... -->`.
 * An element or a comment without an end removes the rest of the text. One pass from left to right: linear time.
 */
function dropRawParts(s: string): string {
  const lower = s.toLowerCase();
  let out = '';
  let at = 0;
  while (at < s.length) {
    const lt = lower.indexOf('<', at);
    if (lt < 0) break;
    let end = -1;
    if (lower.startsWith('<!--', lt)) {
      const close = lower.indexOf('-->', lt + 4);
      end = close < 0 ? s.length : close + 3;
    } else {
      const name = lower.startsWith('<script', lt) ? 'script' : lower.startsWith('<style', lt) ? 'style' : '';
      const next = lower[lt + 1 + name.length] ?? '';
      if (name && !/[a-z0-9-]/.test(next)) {
        const close = lower.indexOf(`</${name}`, lt);
        const gt = close < 0 ? -1 : lower.indexOf('>', close);
        end = gt < 0 ? s.length : gt + 1;
      }
    }
    if (end < 0) {
      out += s.slice(at, lt + 1);
      at = lt + 1;
    } else {
      out += s.slice(at, lt) + ' ';
      at = end;
    }
  }
  return out + s.slice(at);
}

/** Remove each HTML tag `<name ...>` or `</name ...>`. A tag ends at the next `>`. Linear time. */
function dropTags(s: string): string {
  let out = '';
  let at = 0;
  while (at < s.length) {
    const lt = s.indexOf('<', at);
    if (lt < 0) break;
    const first = s[lt + 1] === '/' ? s[lt + 2] : s[lt + 1];
    if (!first || !/[A-Za-z]/.test(first)) {
      out += s.slice(at, lt + 1);
      at = lt + 1;
      continue;
    }
    const gt = s.indexOf('>', lt + 1);
    // No `>` after this point: no later tag can end either.
    if (gt < 0) break;
    out += s.slice(at, lt) + ' ';
    at = gt + 1;
  }
  return out + s.slice(at);
}

/** The end of a link address `(...)` that starts at `open`, or -1. One level of `(...)` inside is allowed. */
function addressEnd(s: string, open: number): number {
  let depth = 0;
  for (let k = open + 1; k < s.length; k++) {
    const c = s[k];
    // The scan stops at a bracket: so two scans never read the same characters (linear time).
    if (c === '[' || c === ']') return -1;
    if (c === '(') {
      if (depth === 1) return -1;
      depth = 1;
    } else if (c === ')') {
      if (depth === 0) return k;
      depth = 0;
    }
  }
  return -1;
}

/**
 * Replace each link `[text](address)`, image `![text](address)` and reference link `[text][label]` by its text.
 * The text holds no `[` or `]`. One pass from left to right: linear time.
 */
function dropLinkMarks(s: string): string {
  let out = '';
  let at = 0;
  let from = 0;
  // The next `[` and `]` after a position. Each search starts after the last one: linear time.
  let nextClose = -2;
  let nextOpen = -2;
  const closeAfter = (k: number) => (nextClose >= k || nextClose === -1 ? nextClose : (nextClose = s.indexOf(']', k)));
  const openAfter = (k: number) => (nextOpen >= k || nextOpen === -1 ? nextOpen : (nextOpen = s.indexOf('[', k)));
  while (from < s.length) {
    const open = openAfter(from);
    if (open < 0) break;
    const close = closeAfter(open + 1);
    if (close < 0) break;
    const inner = openAfter(open + 1);
    if (inner >= 0 && inner < close) {
      from = inner;
      continue;
    }
    let end = -1;
    if (s[close + 1] === '(') {
      end = addressEnd(s, close + 1);
    } else if (s[close + 1] === '[') {
      const labelEnd = s.indexOf(']', close + 2);
      const labelInner = s.indexOf('[', close + 2);
      if (labelEnd >= 0 && (labelInner < 0 || labelInner > labelEnd)) end = labelEnd;
    }
    if (end < 0) {
      from = close + 1;
      continue;
    }
    const start = open > 0 && s[open - 1] === '!' ? open - 1 : open;
    out += s.slice(at, start) + s.slice(open + 1, close);
    at = end + 1;
    from = end + 1;
  }
  return out + s.slice(at);
}
const EXPRESSION = /\{[^{}]*\}/g;
const HAS_EXPRESSION = /\{[^{}]*\}/;

/** Inline Markdown to plain text: no HTML tags, no link syntax, no code marks, no emphasis marks. */
export function plainText(line: string): string {
  // Each rule below runs in linear time on the length of the line. The caller cuts a line to LINE_MAX_CHARS.
  // An MDX expression `{...}` never shows on the page (lib/remark-safe.ts drops it). Inner braces go first.
  let s = line;
  for (let i = 0; i < 5 && s.includes('}') && HAS_EXPRESSION.test(s); i++) s = s.replace(EXPRESSION, ' ');
  if (s.includes('<')) s = dropTags(dropRawParts(s));
  if (s.includes('](') || s.includes('][')) s = dropLinkMarks(s);
  if (s.includes('[!')) s = s.replace(/\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]/g, ' ');
  // Each rule runs only when its marks are in the text: most lines of a page have none.
  if (s.includes('`')) s = s.replace(/`+/g, '');
  if (s.includes('~')) s = s.replace(/~~/g, '');
  if (s.includes('*') || s.includes('_')) {
    s = s
      .replace(/(\*\*|__)/g, '')
      .replace(/(^|[\s(])[*_]+(?=\S)/g, '$1')
      .replace(/([^\s*_])[*_]+(?=[\s).,;:!?]|$)/g, '$1');
  }
  return s.replace(/\s+/g, ' ').trim();
}

/** A block line to plain text: no quote mark, list mark or table pipe at the start. */
function blockText(line: string): string {
  const first = line.trimStart()[0] ?? '';
  if (first === '[' && /^[ \t]{0,3}\[[^\]]{1,300}\]:[ \t]*\S/.test(line)) return ''; // a link definition
  if (line.includes('---') && /^[\s|:-]+$/.test(line)) return ''; // a table rule or a thematic break
  let stripped = line;
  if (first === '>') stripped = stripped.replace(/^[ \t]*>[\s>]*/, '');
  if (/^\s*([-*+]|\d+[.)])\s/.test(stripped)) stripped = stripped.replace(/^\s*([-*+]|\d+[.)])\s+(\[[ xX]\]\s+)?/, '');
  if (stripped.includes('|')) stripped = stripped.replace(/\|/g, ' ');
  return plainText(stripped);
}

/**
 * The text of an ATX heading line, or null when the line is no heading.
 * The match is bounded; a small loop cuts the closing `#` run and the spaces at the end.
 */
function headingOf(line: string): {level: number; text: string} | null {
  const open = /^ {0,3}(#{1,6})[ \t]+/.exec(line);
  if (!open) return null;
  let end = line.length;
  while (end > open[0].length && (line[end - 1] === ' ' || line[end - 1] === '\t')) end--;
  let hashes = end;
  while (hashes > open[0].length && line[hashes - 1] === '#') hashes--;
  if (hashes < end && (hashes === open[0].length || line[hashes - 1] === ' ' || line[hashes - 1] === '\t')) {
    end = hashes;
    while (end > open[0].length && (line[end - 1] === ' ' || line[end - 1] === '\t')) end--;
  }
  return {level: open[1].length, text: line.slice(open[0].length, end)};
}

const RAW_END = {script: /<\/script\s*>/i, style: /<\/style\s*>/i};

/**
 * Split one Markdown file into parts. Each `#` heading starts a part. Code fences give no text.
 * The function reads FILE_TEXT_MAX characters of the file, LINES_MAX lines, LINE_MAX_CHARS characters of
 * each line and PARTS_MAX parts. `skipped` is the count of characters that it did not read.
 */
export function splitPage(
  source: string,
  project: string,
  rel: string,
  place: Place = {section: '', group: ''},
): {parts: Part[]; skipped: number} {
  let skipped = Math.max(0, source.length - FILE_TEXT_MAX);
  let body = source.slice(0, FILE_TEXT_MAX).replace(/^﻿/, '');
  let fmTitle = '';
  const fm = /^---\r?\n([\s\S]*?)\r?\n---[ \t]*(\r?\n|$)/.exec(body);
  // A frontmatter block over FRONTMATTER_MAX characters gives no title. The title then comes from the first `#` heading or the file name.
  if (fm && fm[1].length <= FRONTMATTER_MAX) {
    try {
      const data = parseYaml(fm[1]);
      if (data && typeof data === 'object' && typeof (data as {title?: unknown}).title === 'string') {
        fmTitle = (data as {title: string}).title.trim();
      }
    } catch {
      // A bad frontmatter block gives no title.
    }
  }
  if (fm) body = body.slice(fm[0].length);

  const slugger = new GithubSlugger();
  const raw: {heading: string; anchor: string; lines: string[]}[] = [{heading: '', anchor: '', lines: []}];
  let fence: string | null = null;
  let firstH1 = '';
  let rawBlock: RegExp | null = null;
  const lines = body.split(/\r?\n/);
  if (lines.length > LINES_MAX) {
    for (let j = LINES_MAX; j < lines.length; j++) skipped += lines[j].length + 1;
    lines.length = LINES_MAX;
  }
  for (let i = 0; i < lines.length; i++) {
    // Cut a long line before any regular expression runs. A snippet needs only 160 characters.
    const line = lines[i].length > LINE_MAX_CHARS ? lines[i].slice(0, LINE_MAX_CHARS) : lines[i];
    skipped += lines[i].length - line.length;
    // Each rule runs only when the first mark of the line can start it: most lines of a page are text.
    const first = line.trimStart()[0] ?? '';
    const open = first === '`' || first === '~' ? /^ {0,3}(`{3,}|~{3,})/.exec(line) : null;
    if (rawBlock) {
      // The text of a `<script>` or `<style>` element that spans lines never shows on the page.
      if (rawBlock.test(line)) rawBlock = null;
      continue;
    }
    if (fence) {
      if (open && open[1][0] === fence[0] && open[1].length >= fence.length && line.trim() === open[1]) fence = null;
      continue;
    }
    if (open) {
      fence = open[1];
      continue;
    }
    // An ESM line (`import` or `export`) of MDX never shows on the page.
    if ((line[0] === 'i' || line[0] === 'e') && /^(import|export)\s/.test(line)) continue;
    const element = line.includes('<') ? /<(script|style)\b/i.exec(line) : null;
    const end = element ? RAW_END[element[1].toLowerCase() as 'script' | 'style'] : null;
    if (element && end && !end.test(line)) {
      rawBlock = end;
      const before = blockText(line.slice(0, element.index));
      if (before) raw[raw.length - 1].lines.push(before);
      continue;
    }
    const heading = first === '#' ? headingOf(line) : null;
    if (heading) {
      if (raw.length > PARTS_MAX) {
        // Skip the rest of the file: the count of parts is at its limit.
        for (let j = i; j < lines.length; j++) skipped += lines[j].length + 1;
        break;
      }
      const text = plainText(heading.text);
      // The same slug sequence as lib/remark-site.ts: one slugger for all headings of the page.
      const anchor = slugger.slug(text);
      if (heading.level === 1 && !firstH1) firstH1 = text;
      raw.push({heading: text, anchor, lines: []});
      continue;
    }
    const text = blockText(line);
    if (text) raw[raw.length - 1].lines.push(text);
  }

  const title = fmTitle || firstH1 || path.posix.basename(rel, '.md');
  const url = pageUrl(project, rel);
  const parts = raw
    .map((part) => ({...part, text: part.lines.join(' ')}))
    .filter((part) => part.heading || part.text)
    .map((part) => ({
      project,
      section: place.section,
      group: place.group,
      title,
      url,
      heading: part.heading,
      anchor: part.anchor,
      text: part.text,
      titleLower: title.toLowerCase(),
      headingLower: part.heading.toLowerCase(),
      textLower: part.text.toLowerCase(),
    }));
  return {parts, skipped};
}

/** The index. `skippedFiles` and `skippedChars` count what the limits kept out of it. */
type Index = {parts: Part[]; signature: string; checkedAt: number; skippedFiles: number; skippedChars: number};

const cache: {index?: Index; pending?: Promise<Index>} = {};

/**
 * The place of each page in sidebar.yaml of a project. The key is the path of the file in the project folder.
 * A page that is in the sidebar more than once keeps its first place.
 */
async function pagePlaces(root: string, project: string): Promise<Map<string, Place>> {
  const places = new Map<string, Place>();
  for (const section of await readSidebar(root, project)) {
    for (const page of section.pages) {
      const rel = path.posix.normalize(page.path);
      if (!places.has(rel)) places.set(rel, {section: section.section, group: page.group ?? ''});
    }
  }
  return places;
}

/**
 * List the files of all registry rows with their places in the sidebar, and a signature of the row set,
 * the places and the file times. A change of sidebar.yaml changes the signature, so the index rebuilds.
 */
async function scan(): Promise<{files: (FileEntry & Place)[]; signature: string}> {
  const rows = await listProjects();
  const files: (FileEntry & Place)[] = [];
  const sig: string[] = [];
  for (const row of rows) {
    sig.push(`row\0${row.name}\0${row.folder}`);
    const root = await resolveProjectFolder(row.folder);
    if (!root) continue;
    const places = await pagePlaces(root, row.name);
    sig.push(`places\0${row.name}\0${JSON.stringify([...places])}`);
    for (const file of await walkProject(row.name, root)) {
      files.push({...file, ...(places.get(file.rel) ?? {section: '', group: ''})});
      sig.push(`${row.name}\0${file.rel}\0${file.mtimeMs}\0${file.size}`);
    }
  }
  return {files, signature: sig.join('\n')};
}

/** Give the event loop a turn, so that other requests get an answer during a build. */
function yieldToLoop(): Promise<void> {
  return new Promise((resolve) => setImmediate(resolve));
}

/**
 * Build the index. It reads INDEX_TEXT_MAX characters and INDEX_PARTS_MAX parts in total,
 * and yields to the event loop after each file.
 */
async function build(files: (FileEntry & Place)[], signature: string): Promise<Index> {
  const parts: Part[] = [];
  let total = 0;
  let skippedFiles = 0;
  let skippedChars = 0;
  for (const file of files) {
    if (total >= INDEX_TEXT_MAX || parts.length >= INDEX_PARTS_MAX) {
      skippedFiles++;
      continue;
    }
    let source: string;
    try {
      source = await fs.readFile(/*turbopackIgnore: true*/ file.real, 'utf8');
    } catch {
      continue;
    }
    const room = INDEX_TEXT_MAX - total;
    if (source.length > room) {
      skippedChars += source.length - room;
      source = source.slice(0, room);
    }
    total += Math.min(source.length, FILE_TEXT_MAX);
    const page = splitPage(source, file.project, file.rel, {section: file.section, group: file.group});
    const partsRoom = INDEX_PARTS_MAX - parts.length;
    for (const part of page.parts.slice(0, partsRoom)) parts.push(part);
    // Count the characters of the parts after the limit as skipped.
    for (const part of page.parts.slice(partsRoom)) skippedChars += part.heading.length + part.text.length;
    skippedChars += page.skipped;
    await yieldToLoop();
  }
  if (skippedFiles > 0 || skippedChars > 0) {
    console.warn(`search index: the limits skipped ${skippedFiles} files and ${skippedChars} characters`);
  }
  return {parts, signature, checkedAt: Date.now(), skippedFiles, skippedChars};
}

/** The index. It looks for a change at most once in 60 seconds, and rebuilds only on a change. */
async function getIndex(): Promise<Index> {
  const current = cache.index;
  if (current && Date.now() - current.checkedAt < CHECK_AFTER_MS) return current;
  if (!cache.pending) {
    cache.pending = (async () => {
      const {files, signature} = await scan();
      if (current && current.signature === signature) {
        current.checkedAt = Date.now();
        return current;
      }
      return build(files, signature);
    })()
      .then((index) => {
        cache.index = index;
        return index;
      })
      .finally(() => {
        cache.pending = undefined;
      });
  }
  return cache.pending;
}

/** The query words: lower case, 2 characters or more. */
export function queryWords(query: string): string[] {
  const words = query.toLowerCase().split(/\s+/).filter((w) => w.length >= 2);
  return [...new Set(words)];
}

function countHits(text: string, word: string): number {
  let n = 0;
  for (let at = text.indexOf(word); at >= 0 && n < 50; at = text.indexOf(word, at + word.length)) n++;
  return n;
}

/** About 160 characters of plain text around the first hit. */
function snippet(part: Part, words: string[]): string {
  const {text, textLower} = part;
  let first = -1;
  for (const w of words) {
    const at = textLower.indexOf(w);
    if (at >= 0 && (first < 0 || at < first)) first = at;
  }
  if (text.length <= SNIPPET_CHARS) return text;
  let start = first < 0 ? 0 : Math.max(0, first - 50);
  let end = Math.min(text.length, start + SNIPPET_CHARS);
  start = Math.max(0, end - SNIPPET_CHARS);
  if (start > 0) {
    const space = text.indexOf(' ', start);
    if (space >= 0 && space < (first < 0 ? end : first)) start = space + 1;
  }
  if (end < text.length) {
    const space = text.lastIndexOf(' ', end);
    if (space > start + SNIPPET_CHARS / 2) end = space;
  }
  return (start > 0 ? '… ' : '') + text.slice(start, end) + (end < text.length ? ' …' : '');
}

/** Rank the parts for one query. A part matches when each word is in its title, its heading or its text. */
export function rank(parts: Part[], query: string): SearchResult[] {
  const words = queryWords(query);
  if (words.length === 0) return [];
  const scored: {part: Part; score: number; order: number}[] = [];
  parts.forEach((part, order) => {
    let inTitle = 0;
    let inHeading = 0;
    let textHits = 0;
    for (const w of words) {
      const t = part.titleLower.includes(w);
      const h = part.headingLower.includes(w);
      const n = countHits(part.textLower, w);
      if (!t && !h && n === 0) return;
      if (t) inTitle++;
      if (h) inHeading++;
      textHits += n;
    }
    const inText = words.filter((w) => part.textLower.includes(w)).length;
    scored.push({part, score: inTitle * 1_000_000 + inHeading * 10_000 + inText * 100 + Math.min(textHits, 99), order});
  });
  scored.sort((a, b) => b.score - a.score || a.order - b.order);

  const perPage = new Map<string, number>();
  const results: SearchResult[] = [];
  for (const {part} of scored) {
    const n = perPage.get(part.url) ?? 0;
    if (n >= PER_PAGE_MAX) continue;
    perPage.set(part.url, n + 1);
    results.push({
      project: part.project,
      section: part.section,
      group: part.group,
      title: part.title,
      url: part.url,
      heading: part.heading,
      anchor: part.anchor,
      snippet: snippet(part, words),
    });
    if (results.length >= RESULTS_MAX) break;
  }
  return results;
}

/** Search all projects of the registry. */
export async function search(query: string): Promise<SearchResult[]> {
  return rank((await getIndex()).parts, query);
}
