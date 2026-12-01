import type {NextConfig} from 'next';
import path from 'node:path';

const root = path.dirname(new URL(import.meta.url).pathname);

const config: NextConfig = {
  output: 'standalone',
  poweredByHeader: false,
  // The site folder is the root; the repository root has its own package-lock.json.
  outputFileTracingRoot: root,
  turbopack: {root},
  // The MDX compiler and the Postgres client load on the server at request time; keep them out of the bundle.
  serverExternalPackages: ['@mdx-js/mdx', 'pg'],
};

export default config;
