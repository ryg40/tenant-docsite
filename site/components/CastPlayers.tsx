'use client';
// The asciinema players of a page. This is site code, not page code: it starts a player in each
// player block that the remark step made (`figure.cast` with `data-cast`). It loads only a URL of the
// cast route of this site. Without JavaScript, the block shows its transcript and a download link.
import {useEffect} from 'react';
import {usePathname} from 'next/navigation';

type Player = {dispose(): void};

/** Only a same-site path of the cast route, with no `..`, no query and no fragment. */
function castPath(value: string | undefined): string | null {
  if (!value || !/^\/cast\/[^?#]+\.cast$/.test(value)) return null;
  if (value.split('/').some((s) => s === '.' || s === '..' || /%2e/i.test(s))) return null;
  return value;
}

export default function CastPlayers() {
  const pathname = usePathname();
  useEffect(() => {
    let cancelled = false;
    const players: Player[] = [];
    (async () => {
      const blocks = Array.from(document.querySelectorAll<HTMLElement>('figure.cast[data-cast]'));
      if (blocks.length === 0) return;
      const {create} = await import('asciinema-player');
      for (const block of blocks) {
        if (cancelled) break;
        const url = castPath(block.dataset.cast);
        const mount = block.querySelector<HTMLElement>(':scope > .cast-mount');
        if (!url || !mount || block.classList.contains('cast-live')) continue;
        mount.replaceChildren();
        players.push(
          create({url}, mount, {
            theme: 'docsite',
            fit: 'width',
            preload: true,
            idleTimeLimit: 2,
            poster: 'npt:0:3',
            terminalFontFamily: 'ui-monospace, "SFMono-Regular", Menlo, Consolas, "Liberation Mono", monospace',
          }),
        );
        block.classList.add('cast-live');
        const transcript = block.querySelector<HTMLDetailsElement>(':scope > details.cast-transcript');
        if (transcript) transcript.open = false;
      }
    })().catch(() => {
      // The transcript and the download link stay as the fallback.
    });
    return () => {
      cancelled = true;
      for (const p of players) p.dispose();
      document.querySelectorAll('figure.cast.cast-live').forEach((b) => b.classList.remove('cast-live'));
    };
  }, [pathname]);
  return null;
}
