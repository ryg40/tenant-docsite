// Compile each .md file under a folder as MDX 3 with GFM and frontmatter.
// Usage: node scripts/mdx-check.mjs <folder> [<folder> ...]
// Prints one line for each failure (file:line:column message) and a count.
// Exits 1 when a page fails, 2 on a usage error or when no folder holds a .md file.
import {compile} from '@mdx-js/mdx';
import remarkFrontmatter from 'remark-frontmatter';
import remarkGfm from 'remark-gfm';
import fs from 'node:fs';
import path from 'node:path';

const roots = process.argv.slice(2);
if (roots.length === 0) {
  console.error('usage: node scripts/mdx-check.mjs <folder> [<folder> ...]');
  process.exit(2);
}

const walk = (dir) =>
  fs.readdirSync(dir, {withFileTypes: true}).flatMap((entry) => {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === 'node_modules' ? [] : walk(p);
    return entry.name.endsWith('.md') ? [p] : [];
  });

let pages = 0;
let failures = 0;
for (const root of roots) {
  if (!fs.existsSync(root) || !fs.statSync(root).isDirectory()) {
    console.error(`not a folder: ${root}`);
    process.exit(2);
  }
  for (const file of walk(root).sort()) {
    pages++;
    try {
      await compile(fs.readFileSync(file, 'utf8'), {
        remarkPlugins: [remarkFrontmatter, remarkGfm],
      });
    } catch (error) {
      failures++;
      const line = error.line ?? error.place?.line ?? error.place?.start?.line ?? '?';
      const column = error.column ?? error.place?.column ?? error.place?.start?.column ?? '?';
      const reason = String(error.reason ?? error.message).split('\n')[0];
      console.log(`${file}:${line}:${column} ${reason}`);
    }
  }
}
if (pages === 0) {
  console.error(`no .md file in: ${roots.join(' ')}`);
  process.exit(2);
}
console.log(`${pages - failures}/${pages} pages compile as MDX`);
process.exit(failures === 0 ? 0 : 1);
