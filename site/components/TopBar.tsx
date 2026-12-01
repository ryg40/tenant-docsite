// The header of every page. Row 1: the logo, the sites of the registry, Knowledge, search and the theme toggle.
// The site links are in components/SiteNav.tsx: the links that do not fit go into a "More" list.
// Row 2, on docs pages only: the name of the current site and its section links.
import Link from 'next/link';
import SearchDialog from './SearchDialog';
import SiteNav, {type NavItem} from './SiteNav';
import TdsMark from './TdsMark';
import ThemeToggle from './ThemeToggle';
import {knowledgeUrl} from '@/lib/knowledge';
import {readSiteLinks, type SiteLink} from '@/lib/projects';
import '@/app/topbar.css';

type Section = {label: string; url: string};

export default async function TopBar({
  sites,
  site,
  landing = false,
  sections,
  activeSection,
  active,
}: {
  /** The site links. The page passes them when it has them already; else the header reads them. */
  sites?: SiteLink[];
  /** The registry name of the current site, on a docs page. */
  site?: string;
  /** True on the landing page (index.md) of the current site. */
  landing?: boolean;
  /** The section links of the current site. A docs page passes them, and the header then shows row 2. */
  sections?: Section[];
  activeSection?: string;
  /** The current app page of row 1, for example 'Knowledge'. */
  active?: string;
}) {
  const links = sites ?? (await readSiteLinks());
  const current = links.find((l) => l.name === site);
  // The Knowledge link shows on every page when OPENKNOWLEDGE_URL is set.
  const knowledge = knowledgeUrl() !== null;
  // The links of row 1 in the order of the site, then the Knowledge link. SiteNav puts the ones that do not fit into "More".
  const items: NavItem[] = links.map((l) => ({
    key: l.name,
    href: l.url,
    title: l.title,
    active: l.name === site,
    current: l.name === site && landing,
  }));
  if (knowledge) {
    items.push({key: '/knowledge', href: '/knowledge', title: 'Knowledge', active: active === 'Knowledge', current: active === 'Knowledge', app: true});
  }
  return (
    <header className={sections ? 'topbar topbar-two' : 'topbar'}>
      <div className="topbar-row topbar-main">
        <Link href="/" className="brand" aria-label="Tenant-DocSite home">
          <TdsMark className="brand-mark" cutId="tds-mark-cut" />
          <span className="brand-word" aria-hidden="true">
            <span className="brand-word-strong">Tenant</span>-DocSite
          </span>
        </Link>
        <SiteNav items={items} />
        <SearchDialog />
        <ThemeToggle />
      </div>
      {sections ? (
        <div className="topbar-row topbar-sub">
          <span className="topbar-site">{current?.title ?? site}</span>
          <nav className="topnav" aria-label="Sections">
            {sections.map((l) => (
              <Link key={l.label} href={l.url} className={l.label === activeSection ? 'active' : undefined}>
                {l.label}
              </Link>
            ))}
          </nav>
        </div>
      ) : null}
    </header>
  );
}
