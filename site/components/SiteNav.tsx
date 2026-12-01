'use client';
// The site links of the header row. The row shows the links that fit whole, in the order of the site.
// A "More" button at the end of the row opens a list of the other links. No link is ever cut.
// The link of the current site always shows in the row: when it does not fit at its own place,
// it takes the last place of the row, and the links from that place go into the list.
// Before the first measure, and without JavaScript, the row shows each link and scrolls sideways, as before.
import Link from 'next/link';
import {usePathname} from 'next/navigation';
import {useCallback, useEffect, useId, useLayoutEffect, useRef, useState} from 'react';

export type NavItem = {
  key: string;
  href: string;
  title: string;
  /** The link has the active style. */
  active: boolean;
  /** The link is the page itself: it gets `aria-current="page"`. */
  current: boolean;
  /** An app link (Knowledge), not a site. In the list, a line sets it apart from the sites. */
  app?: boolean;
};

type Split = {visible: string[]; hidden: string[]};

/**
 * Split the links into the row and the list. `widths` holds the width of each link in the order of `keys`.
 * `available` is the room of the row, `gap` the space between two links, `more` the width of the button.
 * Returns null when each link fits: the row then needs no button.
 */
export function splitLinks(
  keys: string[],
  widths: number[],
  available: number,
  gap: number,
  more: number,
  activeKey: string | null,
): Split | null {
  const total = widths.reduce((sum, w) => sum + w, 0) + gap * Math.max(0, keys.length - 1);
  if (total <= available) return null;
  // The links that fit in front of the button, in order.
  const room = available - more;
  let used = 0;
  let count = 0;
  for (let i = 0; i < keys.length; i++) {
    const next = used + widths[i] + gap;
    if (next > room) break;
    used = next;
    count = i + 1;
  }
  const activeIndex = activeKey === null ? -1 : keys.indexOf(activeKey);
  let visible = keys.slice(0, count);
  if (activeIndex >= count) {
    // The current site does not fit at its own place. Free room for it from the end of the row.
    const need = widths[activeIndex] + gap;
    while (count > 0 && used + need > room) {
      count -= 1;
      used -= widths[count] + gap;
    }
    visible = [...keys.slice(0, count), keys[activeIndex]];
  }
  return {visible, hidden: keys.filter((k) => !visible.includes(k))};
}

export default function SiteNav({items}: {items: NavItem[]}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLUListElement>(null);
  const [split, setSplit] = useState<Split | null>(null);
  const [open, setOpen] = useState(false);
  const [menuRight, setMenuRight] = useState(0);
  const menuId = useId();
  const pathname = usePathname();
  const signature = items.map((i) => `${i.key}:${i.title}:${i.active ? 1 : 0}`).join('|');

  const measure = useCallback(() => {
    const nav = navRef.current;
    const row = measureRef.current;
    if (!nav || !row) return;
    const cells = Array.from(row.children) as HTMLElement[];
    // The last cell of the measure row is a copy of the button.
    const widths = cells.slice(0, items.length).map((c) => Math.ceil(c.getBoundingClientRect().width));
    const more = Math.ceil(cells[items.length]?.getBoundingClientRect().width ?? 0);
    const style = getComputedStyle(nav);
    const gap = parseFloat(style.columnGap) || 0;
    const padding = (parseFloat(style.paddingLeft) || 0) + (parseFloat(style.paddingRight) || 0);
    // One pixel of reserve: a rounded width must never cut a link.
    const available = nav.clientWidth - padding - 1;
    if (available <= 0) return;
    const next = splitLinks(
      items.map((i) => i.key),
      widths,
      available,
      gap,
      more + gap,
      items.find((i) => i.active)?.key ?? null,
    );
    setSplit((previous) =>
      previous === next ||
      (previous !== null &&
        next !== null &&
        previous.visible.join('|') === next.visible.join('|') &&
        previous.hidden.join('|') === next.hidden.join('|'))
        ? previous
        : next,
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature]);

  useLayoutEffect(() => {
    measure();
  }, [measure]);

  useEffect(() => {
    const wrap = wrapRef.current;
    const row = measureRef.current;
    if (!wrap || !row || typeof ResizeObserver === 'undefined') return;
    // The wrapper changes with the window. The measure row changes when a font loads.
    const observer = new ResizeObserver(() => measure());
    observer.observe(wrap);
    observer.observe(row);
    return () => observer.disconnect();
  }, [measure]);

  // A new page closes the list.
  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;
    const wrap = wrapRef.current;
    const onPointer = (event: PointerEvent) => {
      if (wrap && !wrap.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    const onResize = () => setOpen(false);
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    window.addEventListener('resize', onResize);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onResize);
    };
  }, [open]);

  // The open list stays inside the window. When it leaves the window at one side,
  // it moves until that edge is 8 px inside the window. This runs before the paint, so the list never shows outside.
  useLayoutEffect(() => {
    const menu = menuRef.current;
    if (!open || !menu) return;
    const margin = 8;
    const rect = menu.getBoundingClientRect();
    const width = document.documentElement.clientWidth;
    let shift = 0;
    if (rect.left < margin) shift = margin - rect.left;
    else if (rect.right > width - margin) shift = width - margin - rect.right;
    if (shift !== 0) setMenuRight((right) => right - shift);
  }, [open]);

  const toggle = () => {
    const wrap = wrapRef.current;
    const button = buttonRef.current;
    if (wrap && button) {
      // The list hangs below the button, with its right edge on the right edge of the button.
      setMenuRight(Math.max(0, wrap.getBoundingClientRect().right - button.getBoundingClientRect().right));
    }
    setOpen((value) => !value);
  };

  const byKey = new Map(items.map((i) => [i.key, i]));
  const row = split ? split.visible.map((k) => byKey.get(k)).filter((i): i is NavItem => !!i) : items;
  const rest = split ? split.hidden.map((k) => byKey.get(k)).filter((i): i is NavItem => !!i) : [];
  // A changed list of sites can leave a split of the earlier list for one render: then show each link.
  const stale = split !== null && row.length + rest.length !== items.length;
  const shown = stale ? items : row;
  const listed = stale ? [] : rest;

  const link = (item: NavItem, onClick?: () => void) => (
    <Link
      key={item.key}
      href={item.href}
      className={item.active ? 'active' : undefined}
      aria-current={item.current ? 'page' : undefined}
      onClick={onClick}
    >
      {item.title}
    </Link>
  );

  return (
    <div
      className="topnav-wrap"
      ref={wrapRef}
      onBlur={(event) => {
        if (open && !event.currentTarget.contains(event.relatedTarget as Node | null)) setOpen(false);
      }}
    >
      <nav className={listed.length > 0 ? 'topnav topnav-split' : 'topnav'} aria-label="Sites" ref={navRef}>
        {shown.map((item) => link(item))}
        {listed.length > 0 ? (
          <button
            type="button"
            className={open ? 'topnav-more open' : 'topnav-more'}
            aria-expanded={open}
            aria-controls={menuId}
            ref={buttonRef}
            onClick={toggle}
          >
            More
            <MoreArrow />
          </button>
        ) : null}
      </nav>
      {listed.length > 0 ? (
        <ul className="topnav-menu" id={menuId} ref={menuRef} hidden={!open} style={{right: menuRight}} aria-label="More sites">
          {listed.map((item, index) => (
            <li key={item.key} className={item.app && index > 0 ? 'topnav-menu-app' : undefined}>
              {link(item, () => setOpen(false))}
            </li>
          ))}
        </ul>
      ) : null}
      {/* The measure row: a hidden copy of each link and of the button. Only its widths are read. */}
      <div className="topnav-measure" aria-hidden="true" ref={measureRef}>
        {items.map((item) => (
          <span key={item.key} className={item.active ? 'active' : undefined}>
            {item.title}
          </span>
        ))}
        <span className="topnav-more">
          More
          <MoreArrow />
        </span>
      </div>
    </div>
  );
}

function MoreArrow() {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true" focusable="false">
      <path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
