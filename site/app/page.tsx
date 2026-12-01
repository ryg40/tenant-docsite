import Link from 'next/link';
import ProductLogo from '@/components/ProductLogo';
import TopBar from '@/components/TopBar';
import {basicAuthConfigured} from '@/lib/auth';
import {listProjects} from '@/lib/db';
import {orderSites} from '@/lib/order';
import {readProjectCards} from '@/lib/projects';
import './home.css';

export const dynamic = 'force-dynamic';

const DEFAULT_LEAD = 'This site holds the docs of these projects, one card for each project.';

export default async function Home() {
  const cards = await readProjectCards(orderSites(await listProjects()));
  const lead = process.env.SITE_LEAD?.trim() || DEFAULT_LEAD;
  return (
    <>
      <TopBar sites={cards.map((c) => ({name: c.name, url: c.url, title: c.title}))} />
      <main className="home">
        <header className="home-hero">
          <h1>Docs</h1>
          <p className="home-lead">{lead}</p>
        </header>
        <ul className="home-cards">
          {cards.map((card) => (
            <li key={card.id} className="home-card">
              <div className="home-card-name">
                <ProductLogo name={card.name} svg={card.logoSvg} />
                <code>{card.name}</code>
              </div>
              <h2 className="home-card-title">
                <Link href={card.url}>{card.title}</Link>
              </h2>
              {card.description ? <p className="home-card-text">{card.description}</p> : null}
              {card.sections.length > 0 ? (
                <nav className="home-card-sections" aria-label={`Sections of ${card.title}`}>
                  {card.sections.map((s, i) => (
                    <Link key={`${s.label}-${i}`} href={s.url}>
                      {s.label}
                    </Link>
                  ))}
                </nav>
              ) : null}
            </li>
          ))}
        </ul>
        {/* Without the Basic Auth values the proxy refuses /registry, so the link would lead to an error. */}
        {basicAuthConfigured() ? (
          <p className="home-foot">
            <Link href="/registry">Registry</Link> (needs a login)
          </p>
        ) : null}
      </main>
    </>
  );
}
