// The remark steps that map plain Markdown to the site: frontmatter, alerts, deep dives, links, pictures, heading ids.
import type {Root} from 'mdast';
import GithubSlugger from 'github-slugger';
import {toString} from 'mdast-util-to-string';
import {parse as parseYaml} from 'yaml';
import path from 'node:path';
import {imageType, imageUrl, pageUrl} from './paths';

type AnyNode = {type: string; children?: AnyNode[]; data?: Record<string, unknown>; [key: string]: unknown};

export type TocItem = {depth: 2 | 3; id: string; text: string};
export type PageInfo = {frontmatter: Record<string, unknown>; toc: TocItem[]};

function walk(node: AnyNode, fn: (node: AnyNode, parent: AnyNode | null) => void, parent: AnyNode | null = null) {
  fn(node, parent);
  for (const child of node.children ?? []) walk(child, fn, node);
}

const ALERTS: Record<string, {className: string; label: string}> = {
  NOTE: {className: 'callout note', label: 'Note'},
  TIP: {className: 'callout note', label: 'Note'},
  IMPORTANT: {className: 'callout note', label: 'Note'},
  WARNING: {className: 'callout pitfall', label: 'Pitfall'},
  CAUTION: {className: 'callout deprecated', label: 'Deprecated'},
};

/** `> [!NOTE]` and its kin become a box with a label. */
function alerts(tree: AnyNode) {
  walk(tree, (node) => {
    if (node.type !== 'blockquote') return;
    const first = node.children?.[0];
    const text = first?.type === 'paragraph' ? first.children?.[0] : undefined;
    if (!text || text.type !== 'text' || typeof text.value !== 'string') return;
    const match = /^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\][ \t]*(\r?\n)?/.exec(text.value);
    if (!match) return;
    const alert = ALERTS[match[1]];
    text.value = text.value.slice(match[0].length);
    if (text.value === '') first!.children!.shift();
    if (first!.children!.length === 0) node.children!.shift();
    node.data = {...node.data, hName: 'aside', hProperties: {className: alert.className, 'data-label': alert.label}};
    node.children!.unshift({
      type: 'paragraph',
      data: {hName: 'div', hProperties: {className: 'callout-title'}},
      children: [{type: 'text', value: alert.label}],
    });
  });
}

/** `<details>` becomes a Deep Dive box (or a Hint or Solution box). */
function deepDives(tree: AnyNode) {
  walk(tree, (node) => {
    if (!(node.type === 'mdxJsxFlowElement' || node.type === 'mdxJsxTextElement') || node.name !== 'details') return;
    const summary = (node.children ?? []).find(
      (c) => (c.type === 'mdxJsxFlowElement' || c.type === 'mdxJsxTextElement') && c.name === 'summary',
    );
    const label = summary ? toString(summary as never).trim() : '';
    const kind = /^hint\b/i.test(label) ? 'hint' : /^solution\b/i.test(label) ? 'solution' : 'deepdive';
    (node.attributes as AnyNode[]).push({type: 'mdxJsxAttribute', name: 'className', value: `callout ${kind}`});
  });
}

/** A relative link to a `.md` file becomes the site URL of that page. */
function links(tree: AnyNode, project: string, rel: string) {
  const dir = path.posix.dirname(rel);
  walk(tree, (node) => {
    if (node.type !== 'link' && node.type !== 'definition') return;
    const url = node.url;
    if (typeof url !== 'string' || /^[a-z][a-z0-9+.-]*:/i.test(url) || url.startsWith('/') || url.startsWith('#')) return;
    const match = /^([^?#]+\.md)([?#].*)?$/.exec(url);
    if (!match) return;
    let target: string;
    try {
      target = path.posix.normalize(path.posix.join(dir, decodeURI(match[1])));
    } catch {
      return;
    }
    if (target.startsWith('../') || target === '..' || path.posix.isAbsolute(target)) return;
    node.url = pageUrl(project, target) + (match[2] ?? '');
  });
}

/** A relative link of a picture (`![alt](images/a.png)`) becomes the URL of the image route. */
function images(tree: AnyNode, project: string, rel: string) {
  const dir = path.posix.dirname(rel);
  walk(tree, (node) => {
    if (node.type !== 'image') return;
    const url = node.url;
    if (typeof url !== 'string' || /^[a-z][a-z0-9+.-]*:/i.test(url) || url.startsWith('/') || url.startsWith('#')) return;
    // A query or a fragment has no meaning for a file of the folder, so such a link stays as written.
    if (/[?#]/.test(url)) return;
    let target: string;
    try {
      target = path.posix.normalize(path.posix.join(dir, decodeURI(url)));
    } catch {
      return;
    }
    if (target.startsWith('../') || target === '..' || path.posix.isAbsolute(target)) return;
    if (!imageType(target)) return;
    node.url = imageUrl(project, target);
  });
}

/** Heading ids follow the GitHub rule (github-slugger). `##` and `###` go into the "On this page" list. */
function headings(tree: AnyNode, toc: TocItem[]) {
  const slugger = new GithubSlugger();
  walk(tree, (node) => {
    if (node.type !== 'heading') return;
    const text = toString(node as never);
    const id = slugger.slug(text);
    node.data = {...node.data, hProperties: {...((node.data?.hProperties as object) ?? {}), id}};
    const depth = node.depth;
    if (depth === 2 || depth === 3) toc.push({depth, id, text});
  });
}

export default function remarkSite(options: {project: string; rel: string; info: PageInfo}) {
  return (tree: Root) => {
    const root = tree as unknown as AnyNode;
    const yaml = root.children?.find((c) => c.type === 'yaml');
    if (yaml && typeof yaml.value === 'string') {
      try {
        const data = parseYaml(yaml.value);
        if (data && typeof data === 'object') options.info.frontmatter = data as Record<string, unknown>;
      } catch {
        // A bad frontmatter block gives no fields.
      }
    }
    alerts(root);
    deepDives(root);
    links(root, options.project, options.rel);
    images(root, options.project, options.rel);
    headings(root, options.info.toc);
  };
}
