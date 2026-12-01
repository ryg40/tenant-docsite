// The terminal block: a fenced code block with the language `terminal` becomes a styled terminal window.
// The block text is plain text with a small style markup. It never becomes HTML or code:
// each piece of text goes into a hast text node, and each style becomes a class name from a fixed list.
//
// Markup, one line at a time:
// - `$ command` at the start of a line: the prompt and the command.
// - `[green]text[/]` or `[bold red on-black]text[/]`: a style span. Each word must be a known style.
//   A `[...]` with an unknown word stays as text, for example `[y/N]` or `[1]`.
// - `[/]` or `[/<style words>]` closes the innermost style. Open styles close at the end of the line.
// - `\[` gives a literal `[`. `\$` at the start of a line gives a literal `$` with no prompt style.

export type HastText = {type: 'text'; value: string};
export type HastElement = {
  type: 'element';
  tagName: string;
  properties: Record<string, unknown>;
  children: HastNode[];
};
export type HastNode = HastText | HastElement;

const COLORS = ['black', 'red', 'green', 'yellow', 'blue', 'magenta', 'cyan', 'white', 'gray'];
const BRIGHT = ['red', 'green', 'yellow', 'blue', 'magenta', 'cyan', 'white'].map((c) => `bright-${c}`);
const ATTRIBUTES = ['bold', 'dim', 'italic', 'underline', 'inverse', 'strike'];

/** Every style word of the markup. Each word maps to the class name `t-<word>`. */
export const STYLE_WORDS: ReadonlySet<string> = new Set([
  ...COLORS,
  ...BRIGHT,
  ...[...COLORS, ...BRIGHT].map((c) => `on-${c}`),
  ...ATTRIBUTES,
]);

const text = (value: string): HastText => ({type: 'text', value});
const el = (tagName: string, className: string[] | undefined, children: HastNode[], extra: Record<string, unknown> = {}): HastElement => ({
  type: 'element',
  tagName,
  properties: className ? {className, ...extra} : {...extra},
  children,
});

/** The style words of a tag body, or null when the body is not a style tag. */
function styleWords(body: string): string[] | null {
  const words = body.trim().split(/\s+/);
  if (words.length === 0 || words[0] === '') return null;
  return words.every((w) => STYLE_WORDS.has(w)) ? words : null;
}

/** The most characters searched after `[` for the closing `]` of one style tag. */
const TAG_MAX_LEN = 200;

/** Parse the markup of one line (without the prompt) into hast nodes. */
export function parseMarkup(line: string): HastNode[] {
  // A stack of open spans. The root collects the nodes outside any span.
  const root: HastNode[] = [];
  const stack: HastNode[][] = [root];
  let buffer = '';
  const flush = () => {
    if (buffer) stack[stack.length - 1].push(text(buffer));
    buffer = '';
  };
  let i = 0;
  while (i < line.length) {
    const ch = line[i];
    if (ch === '\\' && line[i + 1] === '[') {
      buffer += '[';
      i += 2;
      continue;
    }
    if (ch === '[') {
      const limit = Math.min(line.length, i + 1 + TAG_MAX_LEN);
      let end = -1;
      for (let j = i + 1; j < limit; j++) {
        const code = line.charCodeAt(j);
        if (code === 93) {
          end = j;
          break;
        }
        if (code === 91) break;
      }
      if (end > i) {
        const body = line.slice(i + 1, end);
        if (body.startsWith('/') && (body === '/' || styleWords(body.slice(1)))) {
          flush();
          if (stack.length > 1) stack.pop();
          i = end + 1;
          continue;
        }
        const words = styleWords(body);
        if (words) {
          flush();
          const span = el('span', words.map((w) => `t-${w}`), []);
          stack[stack.length - 1].push(span);
          stack.push(span.children);
          i = end + 1;
          continue;
        }
      }
    }
    buffer += ch;
    i++;
  }
  flush();
  return root;
}

/** The hast children of one line: the prompt and the command, or the styled output. */
export function renderLine(line: string): HastNode[] {
  if (line.startsWith('\\$')) return parseMarkup(line.slice(1));
  if (line === '$' || line.startsWith('$ ')) {
    const command = line.slice(2);
    return [el('span', ['t-prompt'], [text('$')]), text(' '), el('span', ['t-cmd'], parseMarkup(command))];
  }
  return parseMarkup(line);
}

/** The `title="..."` value of the info string of a fenced block, or an empty text. */
export function metaTitle(meta: unknown): string {
  if (typeof meta !== 'string') return '';
  const match = /(?:^|\s)title=(?:"([^"]*)"|'([^']*)')/.exec(meta);
  return (match?.[1] ?? match?.[2] ?? '').trim();
}

/** The terminal window: a figure with a title bar and the screen. */
export function terminalWindow(value: string, title: string): HastElement {
  const lines = value.replace(/\r\n?/g, '\n').split('\n');
  const screen: HastNode[] = [];
  lines.forEach((line, index) => {
    if (index > 0) screen.push(text('\n'));
    screen.push(...renderLine(line));
  });
  return el('figure', ['terminal'], [
    el('figcaption', ['terminal-bar'], [
      el('span', ['terminal-dots'], [], {ariaHidden: 'true'}),
      el('span', ['terminal-title'], [text(title || 'Terminal')]),
    ]),
    el('pre', ['terminal-screen'], [el('code', undefined, screen)], {tabIndex: 0}),
  ]);
}
