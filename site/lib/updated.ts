// The date of the last update of a docs page.
// It is the committer date of the last git commit that changed the file. A file with no commit,
// or a failed git call, uses the modified time of the file.
// The site never reads the config of a docs repository.
import {execFile} from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import {docsBase} from './paths';

export type Updated = {
  /** The day as YYYY-MM-DD, for the dateTime attribute. */
  day: string;
  /** The day in words, for example "November 15, 2026". */
  text: string;
  /** True when the day comes from git, false when it comes from the file time. */
  fromGit: boolean;
};

/** A git call that takes longer than this gives up. The page then uses the file time. */
const GIT_TIMEOUT_MS = 3000;
/** An answer stays in the cache this long, so that a new commit of an unchanged file shows. */
const CACHE_MS = 10 * 60_000;
/** The most files in the cache. The oldest entry goes first. */
const CACHE_MAX = 5000;
/** The largest small git metadata file (.git, commondir, HEAD, loose ref) we read. */
const META_MAX_BYTES = 4096;
/** The largest packed-refs file we read. */
const PACKED_REFS_MAX_BYTES = 16 * 1024 * 1024;
/** The largest shallow file we read. */
const SHALLOW_MAX_BYTES = 1024 * 1024;
const HASH_RE = /^[0-9a-f]{40}$/;

const cache = new Map<string, {key: string; at: number; value: Updated}>();
const words = new Intl.DateTimeFormat('en-US', {dateStyle: 'long', timeZone: 'UTC'});

let cleanGitDirPromise: Promise<string | null> | null = null;

function inside(root: string, target: string): boolean {
  return target === root || target.startsWith(root + path.sep);
}

function fromDay(day: string, fromGit: boolean): Updated {
  const [y, m, d] = day.split('-').map(Number);
  return {day, text: words.format(Date.UTC(y, m - 1, d)), fromGit};
}

function baseGitEnv(): NodeJS.ProcessEnv {
  // NODE_ENV only satisfies the ProcessEnv type of Next.js. git does not read it.
  return {
    NODE_ENV: process.env.NODE_ENV,
    PATH: process.env.PATH ?? '/usr/bin:/bin',
    HOME: '/tmp',
    GIT_CONFIG_NOSYSTEM: '1',
    GIT_CONFIG_GLOBAL: '/dev/null',
    GIT_OPTIONAL_LOCKS: '0',
    GIT_LITERAL_PATHSPECS: '1',
    GIT_TERMINAL_PROMPT: '0',
    GIT_NO_LAZY_FETCH: '1',
    GIT_ALLOW_PROTOCOL: 'none',
    LC_ALL: 'C',
  };
}

/** Read a small text file whose real path stays inside baseReal. */
async function readBoundedText(target: string, baseReal: string, maxBytes: number): Promise<string | null> {
  try {
    const real = await fs.realpath(/*turbopackIgnore: true*/ target);
    if (!inside(baseReal, real)) return null;
    const stat = await fs.stat(/*turbopackIgnore: true*/ real);
    if (!stat.isFile() || stat.size > maxBytes) return null;
    return await fs.readFile(/*turbopackIgnore: true*/ real, 'utf8');
  } catch {
    return null;
  }
}

type RepoDirs = {
  workTree: string;
  gitDir: string;
  commonDir: string;
  objectsDir: string;
};

/**
 * Walk up from the page folder to baseReal and take the first folder with a `.git` entry.
 * Ignores bare repositories. Returns null when the git, common or objects directory leaves baseReal.
 */
async function findRepo(fileReal: string, baseReal: string): Promise<RepoDirs | null> {
  let dir = path.dirname(fileReal);
  while (inside(baseReal, dir)) {
    const dotGit = path.join(dir, '.git');
    let lstat;
    try {
      lstat = await fs.lstat(/*turbopackIgnore: true*/ dotGit);
    } catch {
      if (dir === baseReal) return null;
      const parent = path.dirname(dir);
      if (parent === dir) return null;
      dir = parent;
      continue;
    }

    // Take only the first folder with a `.git` entry.
    try {
      const entryReal = await fs.realpath(/*turbopackIgnore: true*/ dotGit);
      if (!inside(baseReal, entryReal)) return null;
      const entryStat = lstat.isSymbolicLink()
        ? await fs.stat(/*turbopackIgnore: true*/ entryReal)
        : lstat;

      let gitDir: string;
      let commonDir: string;

      if (entryStat.isDirectory()) {
        gitDir = entryReal;
        commonDir = entryReal;
      } else if (entryStat.isFile()) {
        if (entryStat.size > META_MAX_BYTES) return null;
        const content = await fs.readFile(/*turbopackIgnore: true*/ entryReal, 'utf8');
        const firstLine = content.split(/\r?\n/, 1)[0] ?? '';
        const match = /^gitdir:\s*(.+)$/.exec(firstLine);
        if (!match) return null;
        const resolvedGitDir = path.resolve(dir, match[1].trim());
        gitDir = await fs.realpath(/*turbopackIgnore: true*/ resolvedGitDir);
        if (!inside(baseReal, gitDir)) return null;
        if (!(await fs.stat(/*turbopackIgnore: true*/ gitDir)).isDirectory()) return null;

        const commonFile = path.join(gitDir, 'commondir');
        let hasCommonFile = false;
        try {
          await fs.lstat(/*turbopackIgnore: true*/ commonFile);
          hasCommonFile = true;
        } catch {
          hasCommonFile = false;
        }

        if (hasCommonFile) {
          const commonText = await readBoundedText(commonFile, baseReal, META_MAX_BYTES);
          if (!commonText) return null;
          const commonTarget = commonText.trim();
          if (!commonTarget) return null;
          commonDir = await fs.realpath(/*turbopackIgnore: true*/ path.resolve(gitDir, commonTarget));
          if (!inside(baseReal, commonDir)) return null;
          if (!(await fs.stat(/*turbopackIgnore: true*/ commonDir)).isDirectory()) return null;
        } else {
          commonDir = gitDir;
        }
      } else {
        return null;
      }

      const objectsPath = path.join(commonDir, 'objects');
      const objectsLstat = await fs.lstat(/*turbopackIgnore: true*/ objectsPath);
      if (objectsLstat.isSymbolicLink() || !objectsLstat.isDirectory()) return null;
      const objectsDir = await fs.realpath(/*turbopackIgnore: true*/ objectsPath);
      if (!inside(baseReal, objectsDir)) return null;

      return {workTree: dir, gitDir, commonDir, objectsDir};
    } catch {
      return null;
    }
  }
  return null;
}

/** Check that a symbolic ref name starts with `refs/` and holds no `..`, `.` or empty part. */
function refNameOk(ref: string): boolean {
  if (!ref.startsWith('refs/')) return false;
  if (ref.includes('\0') || ref.includes('\\')) return false;
  return !ref.split('/').some((part) => part === '' || part === '.' || part === '..');
}

/** Resolve HEAD by hand to a 40-hex commit hash, without running git against the docs repo. */
async function resolveHead(gitDir: string, commonDir: string, baseReal: string): Promise<string | null> {
  const headText = await readBoundedText(path.join(gitDir, 'HEAD'), baseReal, META_MAX_BYTES);
  if (!headText) return null;
  const head = headText.trim();
  if (HASH_RE.test(head)) return head;
  if (!head.startsWith('ref:')) return null;

  const ref = head.slice(4).trim();
  if (!refNameOk(ref)) return null;

  const looseGit = await readBoundedText(path.join(gitDir, ref), baseReal, META_MAX_BYTES);
  if (looseGit) {
    const hash = looseGit.trim();
    if (HASH_RE.test(hash)) return hash;
  }

  if (commonDir !== gitDir) {
    const looseCommon = await readBoundedText(path.join(commonDir, ref), baseReal, META_MAX_BYTES);
    if (looseCommon) {
      const hash = looseCommon.trim();
      if (HASH_RE.test(hash)) return hash;
    }
  }

  const packed = await readBoundedText(path.join(commonDir, 'packed-refs'), baseReal, PACKED_REFS_MAX_BYTES);
  if (packed) {
    for (const rawLine of packed.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith('#') || line.startsWith('^')) continue;
      if (line.length > 41 && line[40] === ' ' && line.slice(41) === ref) {
        const hash = line.slice(0, 40);
        if (HASH_RE.test(hash)) return hash;
      }
    }
  }

  return null;
}

/** Make one empty bare git directory in /tmp once per process. */
function getCleanGitDir(): Promise<string | null> {
  if (!cleanGitDirPromise) {
    cleanGitDirPromise = (async () => {
      try {
        const dir = await fs.mkdtemp(/*turbopackIgnore: true*/ path.join('/tmp', 'docsite-git-'));
        const ok = await new Promise<boolean>((resolve) => {
          execFile(
            'git',
            ['init', '--bare', '--template=', dir],
            {
              cwd: '/tmp',
              encoding: 'utf8',
              timeout: GIT_TIMEOUT_MS,
              maxBuffer: 4096,
              env: baseGitEnv(),
            },
            (error: Error | null) => resolve(!error),
          );
        });
        if (!ok) {
          cleanGitDirPromise = null;
          return null;
        }
        return dir;
      } catch {
        cleanGitDirPromise = null;
        return null;
      }
    })();
  }
  return cleanGitDirPromise;
}

/**
 * Return true only when the object store cannot lead out of the docs base:
 * no `info/alternates` entry and no symbolic link in `objects`, `objects/info` or `objects/pack`.
 */
async function objectsStoreSafe(objectsDir: string): Promise<boolean> {
  try {
    const top = await fs.readdir(/*turbopackIgnore: true*/ objectsDir, {withFileTypes: true});
    for (const entry of top) {
      if (entry.isSymbolicLink()) return false;
    }
  } catch {
    return false;
  }

  for (const sub of ['info', 'pack'] as const) {
    const subDir = path.join(/*turbopackIgnore: true*/ objectsDir, sub);
    let st;
    try {
      st = await fs.lstat(/*turbopackIgnore: true*/ subDir);
    } catch (err) {
      if ((err as NodeJS.ErrnoException)?.code === 'ENOENT') continue;
      return false;
    }
    if (st.isSymbolicLink() || !st.isDirectory()) return false;
    try {
      const entries = await fs.readdir(/*turbopackIgnore: true*/ subDir, {withFileTypes: true});
      for (const entry of entries) {
        if (entry.isSymbolicLink()) return false;
        if (sub === 'info' && entry.name === 'alternates') return false;
      }
    } catch {
      return false;
    }
  }

  return true;
}

/**
 * Read and validate `<commonDir>/shallow` when it exists.
 * Returns `{ok: true, lines: null}` when no shallow file exists, `{ok: true, lines}` when valid,
 * or `{ok: false}` when the file is outside baseReal, too large, unreadable or holds a bad line.
 */
async function readShallow(
  commonDir: string,
  baseReal: string,
): Promise<{ok: true; lines: string[] | null} | {ok: false}> {
  const shallowPath = path.join(commonDir, 'shallow');
  try {
    await fs.lstat(/*turbopackIgnore: true*/ shallowPath);
  } catch (err) {
    if ((err as NodeJS.ErrnoException)?.code === 'ENOENT') return {ok: true, lines: null};
    return {ok: false};
  }

  const text = await readBoundedText(shallowPath, baseReal, SHALLOW_MAX_BYTES);
  if (text === null) return {ok: false};
  const body = text.endsWith('\r\n') ? text.slice(0, -2) : text.endsWith('\n') ? text.slice(0, -1) : text;
  if (body === '') return {ok: true, lines: []};
  const lines = body.split(/\r?\n/);
  if (!lines.every((line) => HASH_RE.test(line))) return {ok: false};
  return {ok: true, lines};
}

/**
 * The committer date of the last commit of the file, as git prints it (ISO 8601 with the zone of the committer).
 * Runs git only against the clean bare repository in /tmp, pointing GIT_OBJECT_DIRECTORY at the docs objects.
 */
async function gitDate(file: string): Promise<string | null> {
  let baseReal: string;
  let fileReal: string;
  try {
    baseReal = await fs.realpath(/*turbopackIgnore: true*/ docsBase());
    fileReal = await fs.realpath(/*turbopackIgnore: true*/ file);
  } catch {
    return null;
  }
  if (!inside(baseReal, fileReal)) return null;

  const repo = await findRepo(fileReal, baseReal);
  if (!repo) return null;

  const hash = await resolveHead(repo.gitDir, repo.commonDir, baseReal);
  if (!hash) return null;

  if (!(await objectsStoreSafe(repo.objectsDir))) return null;

  const shallow = await readShallow(repo.commonDir, baseReal);
  if (!shallow.ok) return null;

  const cleanDir = await getCleanGitDir();
  if (!cleanDir) return null;

  const relPath = path.relative(repo.workTree, fileReal).split(path.sep).join('/');
  if (!relPath || relPath === '..' || relPath.startsWith('../')) return null;

  let shallowFile: string | null = null;
  if (shallow.lines !== null) {
    shallowFile = path.join(cleanDir, `shallow-${crypto.randomUUID()}`);
    try {
      const content = shallow.lines.length > 0 ? shallow.lines.join('\n') + '\n' : '';
      await fs.writeFile(/*turbopackIgnore: true*/ shallowFile, content, {encoding: 'utf8', mode: 0o600});
    } catch {
      await fs.unlink(/*turbopackIgnore: true*/ shallowFile).catch(() => {});
      return null;
    }
  }

  const env: NodeJS.ProcessEnv = {
    ...baseGitEnv(),
    GIT_OBJECT_DIRECTORY: repo.objectsDir,
  };
  if (shallowFile) env.GIT_SHALLOW_FILE = shallowFile;

  try {
    return await new Promise((resolve) => {
      execFile(
        'git',
        ['--git-dir=' + cleanDir, 'log', '-1', '--format=%cI', hash, '--', relPath],
        {
          cwd: '/tmp',
          encoding: 'utf8',
          timeout: GIT_TIMEOUT_MS,
          maxBuffer: 4096,
          env,
        },
        (error: Error | null, stdout: string) => {
          const out = stdout.trim();
          resolve(!error && /^\d{4}-\d{2}-\d{2}T/.test(out) ? out : null);
        },
      );
    });
  } finally {
    if (shallowFile) {
      await fs.unlink(/*turbopackIgnore: true*/ shallowFile).catch(() => {});
    }
  }
}

/** The date of the last update of a page file. `file` is the real path that resolvePage gives. */
export async function pageUpdated(file: string): Promise<Updated | null> {
  let stat;
  try {
    stat = await fs.stat(/*turbopackIgnore: true*/ file);
  } catch {
    return null;
  }
  const key = `${stat.mtimeMs}:${stat.size}`;
  const hit = cache.get(file);
  if (hit && hit.key === key && Date.now() - hit.at < CACHE_MS) return hit.value;

  const iso = await gitDate(file);
  // The day of the commit in the zone of the committer: the first ten characters of the ISO date.
  const value = iso ? fromDay(iso.slice(0, 10), true) : fromDay(stat.mtime.toISOString().slice(0, 10), false);
  cache.delete(file);
  cache.set(file, {key, at: Date.now(), value});
  if (cache.size > CACHE_MAX) cache.delete(cache.keys().next().value as string);
  return value;
}
