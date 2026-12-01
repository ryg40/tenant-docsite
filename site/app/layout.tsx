import type {Metadata} from 'next';
import type {ReactNode} from 'react';
import 'asciinema-player/dist/bundle/asciinema-player.css';
import './globals.css';
import './terminal.css';
import './themes.css';

export const metadata: Metadata = {title: 'Docs', description: 'Project docs'};

// Set the theme and the palette before the first paint. A stored theme wins, else the system setting holds.
// Only a stored palette of 'torch' sets data-palette. Any other value, and a storage error, give Lavender.
// When the page is parsed, the picker shows Torch too, before React runs. A choice made in the meantime wins.
const themeScript = `try{var s=localStorage,d=document.documentElement.dataset,t=s.getItem('theme');if(t==='dark'||t==='light')d.theme=t;if(s.getItem('palette')==='torch'){d.palette='torch';document.addEventListener('DOMContentLoaded',function(){var e=document.querySelector('select.palette-select');if(e&&d.palette==='torch')e.value='torch'})}}catch(e){}`;

export default function RootLayout({children}: {children: ReactNode}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{__html: themeScript}} />
      </head>
      <body>{children}</body>
    </html>
  );
}
