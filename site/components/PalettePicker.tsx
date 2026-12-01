'use client';
// The palette picker: a native select with the choices Lavender and Torch.
// It sets data-palette on the root element and stores the choice under the key 'palette'.
// The script of app/layout.tsx applies the stored choice before the first paint, and sets the select when the page is parsed.
// The root attribute is the state: the picker reads it, so it shows the right choice at the first render after hydration.
// A change in another tab (the storage event) sets the attribute here too.
import {useSyncExternalStore, type ChangeEvent} from 'react';
import '@/app/picker.css';

export const PALETTES = [
  {value: 'lavender', label: 'Lavender'},
  {value: 'torch', label: 'Torch'},
] as const;
type Palette = (typeof PALETTES)[number]['value'];

function apply(next: Palette) {
  const root = document.documentElement;
  if (next === 'torch') root.dataset.palette = 'torch';
  else delete root.dataset.palette;
}

function subscribe(notify: () => void) {
  const root = document.documentElement;
  const observer = new MutationObserver(notify);
  observer.observe(root, {attributes: true, attributeFilter: ['data-palette']});
  // Another tab stored a new choice. A cleared storage (key null) gives Lavender.
  const onStorage = (event: StorageEvent) => {
    if (event.key === 'palette' || event.key === null) apply(event.newValue === 'torch' ? 'torch' : 'lavender');
  };
  window.addEventListener('storage', onStorage);
  return () => {
    observer.disconnect();
    window.removeEventListener('storage', onStorage);
  };
}

const read = (): Palette => (document.documentElement.dataset.palette === 'torch' ? 'torch' : 'lavender');
// The server does not know the stored choice. It renders Lavender.
const readOnServer = (): Palette => 'lavender';

export default function PalettePicker() {
  const palette = useSyncExternalStore(subscribe, read, readOnServer);

  const change = (event: ChangeEvent<HTMLSelectElement>) => {
    const next: Palette = event.target.value === 'torch' ? 'torch' : 'lavender';
    apply(next);
    try {
      localStorage.setItem('palette', next);
    } catch {
      // No storage: the choice holds for this page only.
    }
  };

  // The wrapper draws the swatch of the compact form (picker.css). The swatch reads the root attribute, not the state.
  return (
    <span className="palette-pick">
      <select className="palette-select" value={palette} onChange={change} aria-label="Colour palette" title="Colour palette">
        {PALETTES.map((p) => (
          <option key={p.value} value={p.value}>
            {p.label}
          </option>
        ))}
      </select>
    </span>
  );
}
