'use client';
// The theme controls: the palette picker, then the dark mode toggle.
// The toggle overrides the system setting and stores the choice.
// When the browser has view transitions and the user allows motion, the new theme grows as a circle from the toggle.
import type {MouseEvent} from 'react';
import PalettePicker from './PalettePicker';

export default function ThemeToggle() {
  const toggle = (event: MouseEvent<HTMLButtonElement>) => {
    const root = document.documentElement;
    const current =
      root.dataset.theme ?? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    const next = current === 'dark' ? 'light' : 'dark';
    const apply = () => {
      root.dataset.theme = next;
      try {
        localStorage.setItem('theme', next);
      } catch {
        // No storage: the choice holds for this page only.
      }
    };
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (still || typeof document.startViewTransition !== 'function') {
      apply();
      return;
    }
    const box = event.currentTarget.getBoundingClientRect();
    root.style.setProperty('--reveal-x', `${box.left + box.width / 2}px`);
    root.style.setProperty('--reveal-y', `${box.top + box.height / 2}px`);
    document.startViewTransition(apply);
  };
  return (
    <div className="theme-controls">
      <PalettePicker />
      <button type="button" className="theme-toggle" onClick={toggle} aria-label="Toggle dark mode" title="Toggle dark mode">
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
          <g className="sun" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
            <circle cx="12" cy="12" r="4.2" fill="currentColor" stroke="none" />
            <path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.55 1.55M17.15 17.15l1.55 1.55M5.3 18.7l1.55-1.55M17.15 6.85l1.55-1.55" />
          </g>
          <path className="moon" d="M20.2 14.6A8.4 8.4 0 0 1 9.4 3.8a8.4 8.4 0 1 0 10.8 10.8z" fill="currentColor" />
        </svg>
      </button>
    </div>
  );
}
