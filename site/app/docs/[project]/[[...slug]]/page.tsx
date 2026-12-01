// A docs page: one URL maps to one .md file of the project folder. Each request compiles the page from disk.
import Link from 'next/link';
import {notFound} from 'next/navigation';
import type {Metadata} from 'next';
import CastPlayers from '@/components/CastPlayers';
import TopBar from '@/components/TopBar';
import {getProject} from '@/lib/db';
import {renderPage} from '@/lib/mdx';
import {resolvePage, resolveProjectFolder, pageUrl} from '@/lib/paths';
import {groupRuns, neighbours, readSidebar, topLinks} from '@/lib/sidebar';
import {pageUpdated} from '@/lib/updated';
import '../../../sidebar.css';

export const dynamic = 'force-dynamic';

type Props = {params: Promise<{project: string; slug?: string[]}>};

async function load(params: Props['params']) {
  const {project, slug = []} = await params;
  const name = decodeURIComponent(project);
  const row = await getProject(name);
  if (!row) return null;
  const projectReal = await resolveProjectFolder(row.folder);
  if (!projectReal) return null;
  const page = await resolvePage(projectReal, slug);
  if (!page) return null;
  return {name, projectReal, page};
}

export async function generateMetadata({params}: Props): Promise<Metadata> {
  const loaded = await load(params);
  return {title: loaded ? `${loaded.page.rel} - ${loaded.name}` : 'Not found'};
}

export default async function DocsPage({params}: Props) {
  const loaded = await load(params);
  if (!loaded) notFound();
  const {name, projectReal, page} = loaded;
  const [{content, info}, sections, updated] = await Promise.all([
    renderPage(page.file, name, page.rel),
    readSidebar(projectReal, name),
    pageUpdated(page.file),
  ]);
  const links = topLinks(sections);
  const url = pageUrl(name, page.rel);
  const kind = typeof info.frontmatter.kind === 'string' ? info.frontmatter.kind : '';
  const isBlog = page.rel.startsWith('blog/');
  const layout = kind === 'blog-index' ? 'blog-index' : isBlog ? 'blog-post' : 'doc';
  const activeSection = sections.find((s) => s.pages.some((p) => p.url === url))?.section;
  const active = links.find((l) => l.label.toLowerCase() === activeSection?.toLowerCase())?.label;
  const {previous, next} = neighbours(sections, page.rel);
  // A pager target in another section names its section, so that "Next: Overview" says which Overview.
  const pagerTitle = (p: {title: string; section: string}) => (p.section === activeSection ? p.title : `${p.section}: ${p.title}`);
  const title = typeof info.frontmatter.title === 'string' ? info.frontmatter.title : page.rel;

  return (
    <>
      <TopBar site={name} landing={page.rel === 'index.md'} sections={links} activeSection={active} />
      <div className={`docs-shell layout-${layout}`}>
        <nav className="sidebar" aria-label="Pages">
          {sections.map((s) => (
            // A native disclosure for each section. The server opens the section of the current page, or the only section.
            // A page in no section (the project landing) opens every section, so that the reader sees all pages.
            <details
              key={s.section}
              className="sidebar-section"
              open={sections.length === 1 || activeSection === undefined || s.section === activeSection}
            >
              <summary className="sidebar-heading">{s.section}</summary>
              {groupRuns(s.pages).map((run, i) => (
                <div key={`${run.group ?? ''}-${i}`} className={run.group ? 'sidebar-group' : undefined}>
                  {run.group ? <div className="sidebar-group-heading">{run.group}</div> : null}
                  <ul>
                    {run.pages.map((p) => (
                      <li key={p.url + p.path} style={{paddingLeft: `${p.depth * 0.75}rem`}}>
                        <Link href={p.url} className={p.url === url ? 'current' : undefined} aria-current={p.url === url ? 'page' : undefined}>
                          {p.title}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </details>
          ))}
        </nav>
        <main className="content">
          {isBlog && layout === 'blog-post' ? (
            <div className="eyebrow">
              <Link href={links.find((l) => l.label === 'Blog')?.url ?? pageUrl(name, 'blog/index.md')}>Blog</Link>
            </div>
          ) : null}
          <article className="prose" data-kind={kind || undefined} aria-label={title}>
            {content}
          </article>
          <CastPlayers />
          {previous || next ? (
            <nav className="pager" aria-label="Previous and next">
              {previous ? (
                <Link href={previous.url} className="pager-card prev">
                  <span className="pager-label">Previous</span>
                  <span className="pager-title">{pagerTitle(previous)}</span>
                </Link>
              ) : (
                <span />
              )}
              {next ? (
                <Link href={next.url} className="pager-card next">
                  <span className="pager-label">Next</span>
                  <span className="pager-title">{pagerTitle(next)}</span>
                </Link>
              ) : null}
            </nav>
          ) : null}
          {updated ? (
            // The date of the last update: the last git commit of the file, or its file time.
            <p className="page-updated">
              Last updated on <time dateTime={updated.day}>{updated.text}</time>
            </p>
          ) : null}
        </main>
        <aside className="toc" aria-label="On this page">
          {info.toc.length > 0 ? (
            <>
              <div className="toc-heading">On this page</div>
              <ul>
                {info.toc.map((t) => (
                  <li key={t.id} className={`toc-${t.depth}`}>
                    <a href={`#${t.id}`}>{t.text}</a>
                  </li>
                ))}
              </ul>
            </>
          ) : null}
        </aside>
      </div>
    </>
  );
}
