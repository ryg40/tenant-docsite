// The logo of a product on its home card.
// tenant-docsite shows the TDS mark. Any other project shows its validated operator SVG inline, else the bead.
import TdsMark from './TdsMark';

export default function ProductLogo({name, svg}: {name: string; svg?: string | null}) {
  if (name === 'tenant-docsite') {
    return <TdsMark className="home-card-logo home-card-logo-wide logo-tds" cutId="tds-card-cut" />;
  }
  if (svg) {
    return <span className="home-card-logo" aria-hidden="true" dangerouslySetInnerHTML={{__html: svg}} />;
  }
  return <span className="home-card-bead" aria-hidden="true" />;
}
