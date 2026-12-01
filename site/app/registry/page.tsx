// The docs registry app page. The proxy puts Basic Auth in front of it.
import TopBar from '@/components/TopBar';
import RegistryTable from '@/components/RegistryTable';
import {listProjects} from '@/lib/db';

export const dynamic = 'force-dynamic';
export const metadata = {title: 'Docs registry'};

export default async function RegistryPage() {
  const rows = await listProjects();
  return (
    <>
      <TopBar />
      <main className="app-page">
        <h1>Docs registry</h1>
        <p className="lead">
          The projects whose <code>docs/site/</code> folder the site renders. The folder is relative to the docs base.
          The branch is information only: the site reads the folder as it is on disk.
        </p>
        <RegistryTable initialRows={rows} />
      </main>
    </>
  );
}
