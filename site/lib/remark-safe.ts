// The remark step that runs first: no code from a page runs.
// - It drops each ESM node (import, export) and each expression node ({...}).
// - It keeps only the JSX elements `details` and `summary`; it drops every other JSX element with its content.
// - It drops every JSX attribute except a literal `open` on `details`.
// - It drops a link or image URL with a `javascript:`, `data:` or `vbscript:` scheme.
import type {Root} from 'mdast';

type AnyNode = {type: string; children?: AnyNode[]; [key: string]: unknown};

const DROP_TYPES = new Set(['mdxjsEsm', 'mdxFlowExpression', 'mdxTextExpression']);
const JSX_TYPES = new Set(['mdxJsxFlowElement', 'mdxJsxTextElement']);
const ALLOWED_JSX = new Set(['details', 'summary']);

/** True when the URL has a scheme that can run code. Control characters and spaces are ignored, as a browser does. */
export function unsafeUrl(url: unknown): boolean {
  if (typeof url !== 'string') return false;
  // eslint-disable-next-line no-control-regex
  const plain = url.replace(/[\u0000- \u007f-\u009f]/g, '').toLowerCase();
  let decoded = plain;
  try {
    decoded = decodeURIComponent(plain).replace(/[\u0000- ]/g, '');
  } catch {
    // Keep the plain form.
  }
  return [plain, decoded].some((u) => /^(javascript|data|vbscript):/.test(u));
}

function clean(node: AnyNode): AnyNode[] {
  if (DROP_TYPES.has(node.type)) return [];
  if (JSX_TYPES.has(node.type)) {
    const name = node.name;
    if (typeof name !== 'string' || !ALLOWED_JSX.has(name)) return [];
    const attributes = Array.isArray(node.attributes) ? (node.attributes as AnyNode[]) : [];
    node.attributes = attributes.filter(
      (a) =>
        name === 'details' &&
        a.type === 'mdxJsxAttribute' &&
        a.name === 'open' &&
        (a.value === null || a.value === undefined || typeof a.value === 'string'),
    );
  }
  if (node.type === 'definition' && unsafeUrl(node.url)) return [];
  if (node.type === 'image' && unsafeUrl(node.url)) return [];
  if (node.type === 'link' && unsafeUrl(node.url)) {
    // Keep the link text, drop the link.
    return (node.children ?? []).flatMap(clean);
  }
  if (node.children) node.children = node.children.flatMap(clean);
  return [node];
}

export default function remarkSafe() {
  return (tree: Root) => {
    const root = tree as unknown as AnyNode;
    root.children = (root.children ?? []).flatMap(clean);
  };
}
