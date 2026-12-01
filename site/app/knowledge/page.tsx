// The OpenKnowledge page: the top bar and an iframe of OPENKNOWLEDGE_URL. A login is the task of the server at that URL.
import {notFound} from 'next/navigation';
import TopBar from '@/components/TopBar';
import {knowledgeUrl} from '@/lib/knowledge';

export const dynamic = 'force-dynamic';
export const metadata = {title: 'Knowledge'};

export default function KnowledgePage() {
  const url = knowledgeUrl();
  if (!url) notFound();
  return (
    <>
      <TopBar active="Knowledge" />
      <div className="frame-page">
        <div className="frame-bar">
          <span>OpenKnowledge</span>
          <a href={url} target="_blank" rel="noopener noreferrer">
            Open in a new tab
          </a>
        </div>
        <iframe
          className="frame-view"
          src={url}
          title="OpenKnowledge"
          referrerPolicy="no-referrer"
          allow="clipboard-read; clipboard-write; fullscreen"
        />
      </div>
    </>
  );
}
