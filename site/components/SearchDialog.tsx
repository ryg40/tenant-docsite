'use client';
// The search palette: a button in the top bar and a dialog (cmdk) over the page.
// It opens with the button, with Cmd+K or Ctrl+K, and with `/` when no input has the focus. Escape closes it.
// The server ranks the results. The dialog shows each field as text only.
import {Command} from 'cmdk';
import {useRouter} from 'next/navigation';
import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import '@/app/search.css';

type Result = {
  project: string;
  section: string;
  group: string;
  title: string;
  url: string;
  heading: string;
  anchor: string;
  snippet: string;
};

const PAUSE_MS = 150;
const QUERY_MAX = 200;

function typing(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName);
}

export default function SearchDialog() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Result[]>([]);
  const [state, setState] = useState<'idle' | 'busy' | 'done' | 'error'>('idle');
  const [mac, setMac] = useState(false);
  // The element that had the focus when the dialog opened. The focus goes back to it on close.
  const returnTo = useRef<HTMLElement | null>(null);
  // True from an open to the next close: the close then sets the focus.
  const restore = useRef(false);
  const button = useRef<HTMLButtonElement>(null);
  const isOpen = useRef(false);

  const changeOpen = useCallback((next: boolean) => {
    if (next && !isOpen.current) {
      returnTo.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      restore.current = true;
    }
    isOpen.current = next;
    setOpen(next);
  }, []);

  useEffect(() => {
    if (open || !restore.current) return;
    const target = returnTo.current;
    returnTo.current = null;
    restore.current = false;
    // The dialog sets the focus on close in a timer. This timer runs after it.
    const timer = setTimeout(() => {
      // When no element had the focus (BODY), or the element left the page, the focus goes to the Search button.
      if (target && target !== document.body && target.isConnected) target.focus({preventScroll: true});
      else button.current?.focus({preventScroll: true});
    }, 0);
    return () => clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    setMac(/Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent));
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && !event.altKey && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        changeOpen(!isOpen.current);
      } else if (event.key === '/' && !event.metaKey && !event.ctrlKey && !event.altKey && !typing(event.target)) {
        event.preventDefault();
        changeOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [changeOpen]);

  useEffect(() => {
    const q = query.trim().slice(0, QUERY_MAX);
    if (q === '') {
      setResults([]);
      setState('idle');
      return;
    }
    const abort = new AbortController();
    const timer = setTimeout(async () => {
      setState('busy');
      try {
        const response = await fetch(`/api/search?q=${encodeURIComponent(q)}`, {signal: abort.signal});
        if (!response.ok) throw new Error(String(response.status));
        const body = (await response.json()) as {results?: Result[]};
        setResults(Array.isArray(body.results) ? body.results : []);
        setState('done');
      } catch {
        if (abort.signal.aborted) return;
        setResults([]);
        setState('error');
      }
    }, PAUSE_MS);
    return () => {
      clearTimeout(timer);
      abort.abort();
    };
  }, [query]);

  // Group the results by project. The groups and the items keep the rank order of the server.
  const groups = useMemo(() => {
    const map = new Map<string, {result: Result; key: string}[]>();
    results.forEach((result, i) => {
      const list = map.get(result.project) ?? [];
      list.push({result, key: `${i}:${result.url}#${result.anchor}`});
      map.set(result.project, list);
    });
    return [...map.entries()];
  }, [results]);

  const go = (result: Result) => {
    changeOpen(false);
    router.push(result.anchor ? `${result.url}#${result.anchor}` : result.url);
  };

  const emptyText =
    query.trim() === '' ? 'Type to search all projects' : state === 'error' ? 'The search failed' : state === 'done' ? 'No result' : 'Searching…';

  return (
    <>
      <button ref={button} type="button" className="search-button" onClick={() => changeOpen(true)} aria-keyshortcuts="Control+K Meta+K /">
        <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
          <circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" strokeWidth="2" />
          <path d="M15.5 15.5 20.5 20.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
        <span className="search-label">Search</span>
        <kbd className="search-kbd">{mac ? '⌘K' : 'Ctrl K'}</kbd>
      </button>
      <Command.Dialog
        open={open}
        onOpenChange={changeOpen}
        label="Search all projects"
        shouldFilter={false}
        loop
        overlayClassName="search-overlay"
        contentClassName="search-dialog"
      >
        <Command.Input
          value={query}
          onValueChange={setQuery}
          placeholder="Search all projects"
          maxLength={QUERY_MAX}
          className="search-input"
        />
        <Command.List className="search-list">
          <Command.Empty className="search-empty">{emptyText}</Command.Empty>
          {groups.map(([project, items]) => (
            <Command.Group key={project} heading={project} className="search-group">
              {items.map(({result, key}) => (
                <Command.Item key={key} value={key} onSelect={() => go(result)} className="search-item">
                  {/* Where the result is: the section of the sidebar, and the group of the page in it. */}
                  {result.section ? (
                    <span className="search-place">
                      {result.group && result.group !== result.section ? `${result.section} › ${result.group}` : result.section}
                    </span>
                  ) : null}
                  <span className="search-title">{result.title}</span>
                  {result.heading && result.heading !== result.title ? (
                    <span className="search-heading">{result.heading}</span>
                  ) : null}
                  {result.snippet ? <span className="search-snippet">{result.snippet}</span> : null}
                </Command.Item>
              ))}
            </Command.Group>
          ))}
        </Command.List>
      </Command.Dialog>
    </>
  );
}
