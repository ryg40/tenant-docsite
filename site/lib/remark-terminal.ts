// The remark step of the terminal blocks and the recordings. It runs after remark-safe.
// - A fenced code block with the language `terminal` becomes a terminal window (lib/terminal.ts).
// - A paragraph that holds only a link to a `.cast` file next to the page becomes a player block.
//   A `terminal` block right after it becomes the transcript of the player.
// - Every other relative link to a `.cast` file points to the cast route.
// The step builds hast with fixed tag names and class names. The page text goes only into text nodes
// and into the URL that the site computes, so no page text becomes code.
import type {Root} from 'mdast';
import {toString} from 'mdast-util-to-string';
import path from 'node:path';
import {castUrl} from './paths';
import {metaTitle, terminalWindow, type HastElement, type HastNode} from './terminal';

type AnyNode = {type: string; children?: AnyNode[]; data?: Record<string, unknown>; [key: string]: unknown};

/** The project path of a relative link to a `.cast` file, or null. */
export function castTarget(url: unknown, rel: string): string | null {
  if (typeof url !== 'string' || /^[a-z][a-z0-9+.-]*:/i.test(url) || url.startsWith('/') || url.startsWith('#')) return null;
  if (!/^[^?#]+\.cast$/.test(url)) return null;
  let target: string;
  try {
    target = path.posix.normalize(path.posix.join(path.posix.dirname(rel), decodeURI(url)));
  } catch {
    return null;
  }
  if (target.startsWith('../') || target === '..' || path.posix.isAbsolute(target)) return null;
  return target;
}

const text = (value: string): HastNode => ({type: 'text', value});
const el = (tagName: string, className: string[], children: HastNode[], extra: Record<string, unknown> = {}): HastElement => ({
  type: 'element',
  tagName,
  properties: className.length > 0 ? {className, ...extra} : {...extra},
  children,
});

/** A node that becomes the given hast element: a paragraph with `hName`, `hProperties` and `hChildren`. */
function asElement(element: HastElement): AnyNode {
  return {
    type: 'paragraph',
    children: [],
    data: {hName: element.tagName, hProperties: element.properties, hChildren: element.children},
  };
}

function isTerminal(node: AnyNode | undefined): boolean {
  return node?.type === 'code' && node.lang === 'terminal';
}

/** The link of a paragraph that holds only one link to a `.cast` file (spaces around it are fine). */
function castLink(node: AnyNode, rel: string): {target: string; label: string} | null {
  if (node.type !== 'paragraph') return null;
  const children = (node.children ?? []).filter((c) => !(c.type === 'text' && String(c.value).trim() === ''));
  if (children.length !== 1 || children[0].type !== 'link') return null;
  const target = castTarget(children[0].url, rel);
  return target ? {target, label: toString(children[0] as never).trim()} : null;
}

function playerBlock(project: string, target: string, label: string, transcript: AnyNode | undefined): HastElement {
  const url = castUrl(project, target);
  const file = path.posix.basename(target);
  const title = label || file;
  const children: HastNode[] = [
    el('div', ['cast-mount'], []),
    el('figcaption', ['cast-caption'], [
      el('span', ['cast-badge'], [text('Recording')]),
      el('span', ['cast-title'], [text(title)]),
      el('a', ['cast-link'], [text(`Download ${file}`)], {href: url}),
    ]),
  ];
  if (transcript) {
    // Open by default: a reader without JavaScript sees the transcript. The player closes it when it starts.
    children.push(
      el('details', ['cast-transcript'], [
        el('summary', [], [text('Transcript')]),
        terminalWindow(String(transcript.value ?? ''), metaTitle(transcript.meta) || title),
      ], {open: true}),
    );
  }
  return el('figure', ['cast'], children, {dataCast: url, dataCastTitle: title});
}

function transform(parent: AnyNode, project: string, rel: string) {
  const children = parent.children;
  if (!children) return;
  const out: AnyNode[] = [];
  for (let i = 0; i < children.length; i++) {
    const node = children[i];
    const cast = castLink(node, rel);
    if (cast) {
      const transcript = isTerminal(children[i + 1]) ? children[i + 1] : undefined;
      if (transcript) i++;
      out.push(asElement(playerBlock(project, cast.target, cast.label, transcript)));
      continue;
    }
    if (isTerminal(node)) {
      out.push(asElement(terminalWindow(String(node.value ?? ''), metaTitle(node.meta))));
      continue;
    }
    if ((node.type === 'link' || node.type === 'definition') && typeof node.url === 'string') {
      const target = castTarget(node.url, rel);
      if (target) node.url = castUrl(project, target);
    }
    transform(node, project, rel);
    out.push(node);
  }
  parent.children = out;
}

export default function remarkTerminal(options: {project: string; rel: string}) {
  return (tree: Root) => {
    transform(tree as unknown as AnyNode, options.project, options.rel);
  };
}
