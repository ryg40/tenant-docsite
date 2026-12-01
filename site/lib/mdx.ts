// Compile one page from disk at request time, with the same compiler and plugins as scripts/mdx-check.mjs.
import {evaluate} from '@mdx-js/mdx';
import remarkFrontmatter from 'remark-frontmatter';
import remarkGfm from 'remark-gfm';
import * as runtime from 'react/jsx-runtime';
import fs from 'node:fs/promises';
import type {ReactNode} from 'react';
import remarkSafe from './remark-safe';
import remarkSite, {type PageInfo} from './remark-site';
import remarkTerminal from './remark-terminal';

export async function renderPage(file: string, project: string, rel: string): Promise<{content: ReactNode; info: PageInfo}> {
  const source = await fs.readFile(/*turbopackIgnore: true*/ file, 'utf8');
  const info: PageInfo = {frontmatter: {}, toc: []};
  const {default: Content} = await evaluate(source, {
    ...runtime,
    development: false,
    // remarkSafe runs first: it removes all code before any other step and before evaluation.
    // remarkTerminal then turns `terminal` blocks and `.cast` links into terminal windows and players.
    remarkPlugins: [remarkFrontmatter, remarkGfm, remarkSafe, [remarkTerminal, {project, rel}], [remarkSite, {project, rel, info}]],
  });
  return {content: Content({}), info};
}
