// Read sidebar.yaml of a project: the sections, the groups, the reading order, previous and next.
import fs from 'node:fs/promises';
import path from 'node:path';
import {parse as parseYaml} from 'yaml';
import {pageUrl} from './paths';

/** One page in reading order. `group` is the title of its group in the section, or undefined. */
export type SidebarPage = {title: string; path: string; url: string; depth: number; group?: string};
export type SidebarSection = {section: string; pages: SidebarPage[]};

type RawPage = {title?: unknown; path?: unknown; pages?: unknown};

// An item with `path` is a page; its nested `pages` are children one level deeper (the old nested form).
// An item with `title` and `pages` and no `path` is a group: its pages stay at the same depth and carry the group title.
function flattenPages(project: string, raw: unknown, depth: number, group: string | undefined): SidebarPage[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((item: RawPage) => {
    if (!item || typeof item !== 'object') return [];
    if (typeof item.path !== 'string' && typeof item.title === 'string' && Array.isArray(item.pages)) {
      return flattenPages(project, item.pages, depth, group ?? item.title);
    }
    const own =
      typeof item.path === 'string' && typeof item.title === 'string'
        ? [{title: item.title, path: item.path, url: pageUrl(project, path.posix.normalize(item.path)), depth, group}]
        : [];
    return [...own, ...flattenPages(project, item.pages, depth + 1, group)];
  });
}

export async function readSidebar(projectReal: string, project: string): Promise<SidebarSection[]> {
  try {
    const file = path.join(projectReal, 'sidebar.yaml');
    const real = await fs.realpath(/*turbopackIgnore: true*/ file);
    if (!real.startsWith(projectReal + path.sep)) return [];
    // A FIFO or a folder named sidebar.yaml is no sidebar: readFile on a FIFO waits forever.
    if (!(await fs.stat(/*turbopackIgnore: true*/ real)).isFile()) return [];
    const data = parseYaml(await fs.readFile(/*turbopackIgnore: true*/ real, 'utf8'));
    if (!Array.isArray(data)) return [];
    return data.flatMap((s: {section?: unknown; pages?: unknown}) =>
      s && typeof s.section === 'string' ? [{section: s.section, pages: flattenPages(project, s.pages, 0, undefined)}] : [],
    );
  } catch {
    return [];
  }
}

/** The top bar links: Learn, Features, Tutorial, Implementation, Reference and Blog, each only when the sidebar has that section. */
export function topLinks(sections: SidebarSection[]): {label: string; url: string}[] {
  return ['Learn', 'Features', 'Tutorial', 'Implementation', 'Reference', 'Blog'].flatMap((label) => {
    const section = sections.find((s) => s.section.trim().toLowerCase() === label.toLowerCase());
    const first = section?.pages[0];
    return first ? [{label, url: first.url}] : [];
  });
}

/** Previous and next pages, in the order of sidebar.yaml, over all sections and groups. Each one carries its section name. */
export function neighbours(sections: SidebarSection[], rel: string) {
  const order = sections.flatMap((s) => s.pages.map((p) => ({...p, section: s.section})));
  const index = order.findIndex((p) => path.posix.normalize(p.path) === rel);
  if (index < 0) return {previous: undefined, next: undefined};
  return {previous: order[index - 1], next: order[index + 1]};
}

/** The pages of a section, cut into runs: each run is a group with its title, or a run of pages outside every group. */
export function groupRuns(pages: SidebarPage[]): {group?: string; pages: SidebarPage[]}[] {
  const runs: {group?: string; pages: SidebarPage[]}[] = [];
  for (const p of pages) {
    const last = runs[runs.length - 1];
    if (last && last.group === p.group) last.pages.push(p);
    else runs.push({group: p.group, pages: [p]});
  }
  return runs;
}
