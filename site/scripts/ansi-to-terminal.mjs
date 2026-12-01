#!/usr/bin/env node
// Convert terminal output with ANSI colours to the markup of a `terminal` block (see site/README.md).
// Usage: tmux capture-pane -p -e -t <pane> | node scripts/ansi-to-terminal.mjs > screen.txt
// It reads standard input and writes standard output. It keeps the 16 named colours and the attributes
// bold, dim, italic, underline, inverse and strike. A 256-colour or a 24-bit colour becomes the nearest
// named colour by hue. A dark background becomes `on-black`. Other escape sequences are dropped.
import fs from 'node:fs';

const NAMES = ['black', 'red', 'green', 'yellow', 'blue', 'magenta', 'cyan', 'white',
  'gray', 'bright-red', 'bright-green', 'bright-yellow', 'bright-blue', 'bright-magenta', 'bright-cyan', 'bright-white'];
const STYLE_WORDS = new Set([...NAMES, ...NAMES.map((n) => `on-${n}`), 'bold', 'dim', 'italic', 'underline', 'inverse', 'strike']);

/** The RGB value of a colour of the 256-colour table. */
function rgb256(n) {
  const base = [[0, 0, 0], [205, 0, 0], [0, 205, 0], [205, 205, 0], [0, 0, 238], [205, 0, 205], [0, 205, 205], [229, 229, 229],
    [127, 127, 127], [255, 0, 0], [0, 255, 0], [255, 255, 0], [92, 92, 255], [255, 0, 255], [0, 255, 255], [255, 255, 255]];
  if (n < 16) return base[n];
  if (n >= 232) { const v = 8 + (n - 232) * 10; return [v, v, v]; }
  const i = n - 16; const step = (x) => (x === 0 ? 0 : 55 + x * 40);
  return [step(Math.floor(i / 36)), step(Math.floor(i / 6) % 6), step(i % 6)];
}

/** The nearest named colour of an RGB value, by hue, saturation and lightness. */
function nearest([r, g, b], background) {
  const max = Math.max(r, g, b) / 255, min = Math.min(r, g, b) / 255;
  const l = (max + min) / 2, d = max - min;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  if (background && l < 0.3) return 'black';
  if (s < 0.2 || d < 0.08) return l < 0.2 ? 'black' : l < 0.6 ? 'gray' : l < 0.88 ? 'white' : 'bright-white';
  let h;
  const R = r / 255, G = g / 255, B = b / 255;
  if (max === R) h = ((G - B) / d) % 6; else if (max === G) h = (B - R) / d + 2; else h = (R - G) / d + 4;
  h = (h * 60 + 360) % 360;
  const hue = ['red', 'yellow', 'green', 'cyan', 'blue', 'magenta'][Math.round(h / 60) % 6];
  return l > 0.72 ? `bright-${hue}` : hue;
}

const fresh = () => ({fg: null, bg: null, bold: false, dim: false, italic: false, underline: false, inverse: false, strike: false});

function applySgr(state, params) {
  const p = params.length ? params : [0];
  for (let i = 0; i < p.length; i++) {
    const n = p[i];
    if (n === 0) Object.assign(state, fresh());
    else if (n === 1) state.bold = true;
    else if (n === 2) state.dim = true;
    else if (n === 3) state.italic = true;
    else if (n === 4) state.underline = true;
    else if (n === 7) state.inverse = true;
    else if (n === 9) state.strike = true;
    else if (n === 22) state.bold = state.dim = false;
    else if (n === 23) state.italic = false;
    else if (n === 24) state.underline = false;
    else if (n === 27) state.inverse = false;
    else if (n === 29) state.strike = false;
    else if (n >= 30 && n <= 37) state.fg = NAMES[n - 30];
    else if (n >= 90 && n <= 97) state.fg = NAMES[n - 90 + 8];
    else if (n >= 40 && n <= 47) state.bg = NAMES[n - 40];
    else if (n >= 100 && n <= 107) state.bg = NAMES[n - 100 + 8];
    else if (n === 39) state.fg = null;
    else if (n === 49) state.bg = null;
    else if ((n === 38 || n === 48) && p[i + 1] === 5) {
      const c = p[i + 2] ?? 0;
      const name = c < 16 ? NAMES[c] : nearest(rgb256(c), n === 48);
      if (n === 38) state.fg = name; else state.bg = name;
      i += 2;
    } else if ((n === 38 || n === 48) && p[i + 1] === 2) {
      const name = nearest([p[i + 2] ?? 0, p[i + 3] ?? 0, p[i + 4] ?? 0], n === 48);
      if (n === 38) state.fg = name; else state.bg = name;
      i += 4;
    }
  }
}

function words(state) {
  const w = [];
  if (state.fg) w.push(state.fg);
  if (state.bg) w.push(`on-${state.bg}`);
  for (const a of ['bold', 'dim', 'italic', 'underline', 'inverse', 'strike']) if (state[a]) w.push(a);
  return w;
}

/** Escape a `[` that the markup would read as a tag. */
function escapeText(t) {
  return t.replace(/\[([^\]]*)\]/g, (m, body) => {
    const b = body.startsWith('/') ? body.slice(1) : body;
    const tag = body === '/' || (b.trim() !== '' && b.trim().split(/\s+/).every((x) => STYLE_WORDS.has(x)));
    return tag ? `\\${m}` : m;
  });
}

function convert(input) {
  const state = fresh();
  const lines = [];
  let runs = [];
  let current = {key: '', words: [], text: ''};
  const flushRun = () => { if (current.text) runs.push(current); current = {key: words(state).join(' '), words: words(state), text: ''}; };
  const flushLine = () => {
    flushRun();
    // Drop trailing spaces that carry no background.
    while (runs.length && !runs[runs.length - 1].words.some((w) => w.startsWith('on-') || w === 'inverse')) {
      const last = runs[runs.length - 1];
      last.text = last.text.replace(/[ \t]+$/, '');
      if (last.text) break;
      runs.pop();
    }
    lines.push(runs.map((r) => (r.words.length ? `[${r.words.join(' ')}]${escapeText(r.text)}[/]` : escapeText(r.text))).join(''));
    runs = [];
  };
  const re = /\x1b\[([0-9;:]*)([A-Za-z])|\x1b\][^\x07\x1b]*(?:\x07|\x1b\\)|\x1b[()][A-Za-z0-9]|\x1b./g;
  let last = 0;
  const addText = (t) => {
    for (const ch of t) {
      if (ch === '\n') { flushLine(); current = {key: words(state).join(' '), words: words(state), text: ''}; continue; }
      if (ch === '\r') continue;
      const key = words(state).join(' ');
      if (key !== current.key) flushRun();
      current.text += ch;
    }
  };
  for (let m; (m = re.exec(input)); ) {
    addText(input.slice(last, m.index));
    last = re.lastIndex;
    if (m[2] === 'm') {
      // The next character starts a new run only when the style words change.
      applySgr(state, m[1] === '' ? [] : m[1].split(/[;:]/).map((x) => Number(x || 0)));
    }
  }
  addText(input.slice(last));
  flushLine();
  while (lines.length && lines[lines.length - 1] === '') lines.pop();
  return lines.join('\n') + '\n';
}

process.stdout.write(convert(fs.readFileSync(0, 'utf8')));
