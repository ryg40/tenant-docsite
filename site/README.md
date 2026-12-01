# The docs site

This folder holds the docs site. It is a Next.js app (App Router, TypeScript, Node 24) with two parts:

- Docs routes. They render the `docs/site/` folder of each project in the registry. The Markdown does not change.
- App routes. The first app route is the docs registry: a data table in Postgres, with a REST POST update, behind Basic Auth.

The site runs as a Docker Compose stack on the LAN only. It has no public route.

## What the site does

- Each request compiles the page from disk with `@mdx-js/mdx` 3.1.1, `remark-gfm` and `remark-frontmatter`. These are the same versions as `scripts/mdx-check.mjs` in the repository root.
- The site parses the frontmatter and does not show it. The page keeps its own H1.
- Heading ids follow the GitHub rule (`github-slugger`). An anchor link works on GitHub and on the site.
- A relative link to a `.md` file becomes the site URL of that page.
- `> [!NOTE]` becomes a Note box. `> [!WARNING]` becomes a Pitfall box. `> [!CAUTION]` becomes a Deprecated box.
- `<details>` with `<summary>` becomes a Deep Dive box. A summary that starts with "Hint" or "Solution" gives a Hint or a Solution box.
- The header has the logo and a link to each site of the registry. On a docs page, a second row shows the sections of the site. See [The header](#the-header).
- The home page shows one card for each project in the registry. `tenant-docsite` shows the built-in TDS mark. Any other project shows `<LOGO_DIR>/<registry name>.svg` inline (`lib/logos.ts`, `components/ProductLogo.tsx`), when it is a regular file in `LOGO_DIR` (default `/logos`), not a link, at most 64 KiB, and one `<svg>` element that holds only the shapes, gradients, masks and attributes of the list in `lib/logos.ts`. `logos/README.md` gives the rules. A registry name with no accepted file keeps the bead. The lead text comes from `SITE_LEAD` (default: `This site holds the docs of these projects, one card for each project.`).
- A fenced code block with the language `terminal` becomes a terminal window. See [Terminal windows](#terminal-windows).
- A paragraph with only a link to a `.cast` file becomes an asciinema player. See [Recordings](#recordings).
- A picture link `![alt](images/name.png)` to a raster picture next to the page shows the picture, through the image route. Write an alt text that tells what the picture shows. Before a commit, look at the picture: it must show no host name, no real name and no secret.
- The left sidebar comes from `sidebar.yaml`. Each section is a disclosure that the reader opens and closes. The section of the current page is open. A group (an item with `title` and `pages` and no `path`) shows as a small heading over its pages. The right column lists the `##` and `###` headings. The previous and next links follow the order of `sidebar.yaml`.
- The site has four themes: Lavender Light, Lavender Night, Torch Light and Torch Dark. See [Themes](#themes).
- The bottom of each docs page shows "Last updated on <date>" (`lib/updated.ts`). The date is the committer date of the last git commit that changed the file, in the zone of the committer. A file with no commit, or a failed git call, uses the modified time of the file. The site finds `.git` and resolves `HEAD` inside the docs base by hand, then runs `git log` against its own empty bare repository in `/tmp` with `GIT_OBJECT_DIRECTORY` and a timeout of 3 s. It never reads the config of a docs repository, and it ignores a bare repository in the docs base. It uses the file time when `objects/info/alternates` exists or when `objects`, `objects/info` or `objects/pack` holds a symbolic link. For a shallow clone, it validates the `shallow` file and passes a clean copy through `GIT_SHALLOW_FILE`. A page reached through a symbolic link shows the date of its target. The image has the `git` package for this call. The answer stays in a cache for 10 minutes, or until the file changes.
- The surfaces are liquid glass: translucent panels with a backdrop blur, a fine light edge and a soft shadow, over a lavender glow. The header, the sidebar, the "On this page" list, the project cards, the registry table, the boxes and the code blocks use it.
- A browser without `backdrop-filter` shows opaque surfaces. A user who asks for less transparency or for more contrast gets opaque surfaces too.
- The toggle shows the new theme as a circle that grows from the toggle. With a request for less motion, the theme changes at once.
- `app/globals.css` holds the theme variables, for example `--bg`, `--text`, `--link`, `--accent`, `--code-bg` and `--border`. Another style file can read them. `app/themes.css` gives them the Torch values.
- Not verified: Safari and Firefox show the glass as Chrome does.

### No code from a page runs

A page can hold MDX code: `import`, `export` and `{...}` expressions. A remark step (`lib/remark-safe.ts`) runs before every other step and before evaluation:

- It drops each ESM node and each expression node.
- It keeps only the JSX elements `details` and `summary`. It drops every other JSX element with its content.
- It drops every JSX attribute except a literal `open` on `details`.
- It drops a link or image URL with a `javascript:`, `data:` or `vbscript:` scheme. The link text stays.

The terminal step (`lib/remark-terminal.ts`) runs after it. It puts the text of a terminal block only into text nodes, and each style only into a class name of a fixed list. The player is site code (`components/CastPlayers.tsx`): a page cannot start it with its own script, and it loads only a URL of the cast route.

### Path safety

All project folders sit under one docs base folder. The stack mounts it read only at `/docs` in the container.

- The registry refuses a folder that is absolute, holds a `..` or a `.` part, or resolves (after `realpath`) outside the base. `POST /api/registry` gives 400 for such a row.
- A page URL that holds `..` or `.` (also in an encoded form, for example `%2e%2e`) gives 404. `server-guard.cjs` reads the raw request path before Next.js normalizes it.
- The container and `npm start` load `server-guard.cjs`. `npm run dev` does not load it, so `/docs/<project>/blog/../index` gives the page there. The page stays inside the project folder.
- A page that resolves outside the project folder gives 404. A symbolic link that leaves the folder counts as outside.
- A page larger than 1 MiB gives 404 (`PAGE_MAX_BYTES` in `lib/paths.ts`).
- The cast route `/cast/<project>/<path>` uses the same rules (`resolveCast` in `lib/paths.ts`). It serves only a file that ends with `.cast`, inside the project folder, of 10 MB or less. Any other file or path gives 404. It sends the file as `text/plain` with `nosniff` and a sandbox policy, so a browser never runs it.
- The image route `/image/<project>/<path>` uses the same rules (`resolveImage` in `lib/paths.ts`). It serves only a raster picture inside the project folder, of 5 MB or less: `.png`, `.jpg`, `.jpeg`, `.webp` or `.gif`. An SVG file gives 404, because it can hold a script. Any other file or path gives 404. The content type comes from the extension, with `nosniff` and a sandbox policy.

## The header

The header (`components/TopBar.tsx`, styles in `app/topbar.css`) sits at the top of every page and stays in view.

Row 1 is on every page:

- The logo, at the top left. It is the TDS mark and the wordmark "Tenant-DocSite": "Tenant" bold, "-DocSite" regular, at 17 px. The mark is a pill with light letters T, D and S cut out of it, so the header background shows through the letters. Both are in the accent colour (`--accent`): violet in Lavender, teal in Torch.
- The logo links to `/`. Its accessible name is "Tenant-DocSite home". It is the first stop of the Tab key.
- A link to the landing page of each site of the registry (`components/SiteNav.tsx`). The row shows only the links that fit whole. A `More` button at the end of the row opens a list of the other links, so no link is ever cut. The link of the current site always shows in the row: when it does not fit at its own place, it takes the last place of the row, and the links from that place go into the list. Escape, a click outside the list and a new page close the list. Before the first measure, and without JavaScript, the row shows each link and scrolls sideways.
- Each site link shows the `title` of the frontmatter of `index.md`, as the home card shows it. Without a title, it shows the registry name.
- The link of the current site has the active style on each page of the site. On the landing page of the site, it also has `aria-current="page"`.
- The `Knowledge` link, when the Knowledge page is on. See [The Knowledge page](#the-knowledge-page).
- The Search button, the palette picker and the theme toggle. See [Themes](#themes).

Row 2 is on docs pages only: the name of the current site, then its sections. A section link shows only when `sidebar.yaml` of the project has that section: Learn, Features, Tutorial, Implementation, Reference or Blog. The section of the current page has the active style. The home, registry and Knowledge pages have no row 2.

- The order of the sites is the same on the home page and in the header. `lib/order.ts` reads `SITE_ORDER` at request time: a comma-separated list of registry names (for example `project-a,project-b`), followed by each other site by registry name. When `SITE_ORDER` is empty or unset, all sites sort by registry name. The `Knowledge` link comes after the sites; in the `More` list, a line sets it apart.
- The variable `--topbar-h` holds the height of the header: 56 px with one row, 100 px with two rows. The sticky sidebar, the "On this page" list, the scroll padding of anchors, the docs grid and the Knowledge frame read it. A heading that an anchor link opens stays below the header.
- At a phone width (640 px or less), the logo shows the mark without the wordmark. The Search button shows only its icon, and the palette picker shows only a swatch. Their names stay "Search" and "Colour palette". At 390 px, the site links keep 173 px: the row shows the current site and the `More` button, and the name of the site shortens with an ellipsis when both do not fit. At 320 px, the open `More` list moves right until its left edge is 8 px inside the window. Not verified: Firefox, Safari and touch devices at 320 px. Row 2 scrolls sideways.
- In forced-colors mode, the logo takes the system link colour.
- A browser without the CSS `:has()` selector keeps `--topbar-h` at 56 px on the root of a docs page. The header still sets its own height of 100 px, and the docs grid takes 100 px from the header, its sibling. So the sidebar and the "On this page" list sit below row 2. Each anchor target adds 44 px of scroll margin, so an anchor heading stays below row 2 too. Not verified: a real browser without `:has()`.
- The links of both rows have a padding of 4 px around them inside their scroll box, so the focus ring (2 px, offset 2 px) shows whole.

## URL scheme

| URL | File or route |
| --- | --- |
| `/` | The list of the projects in the registry, in the order of the header |
| `/docs/<project>` | `index.md` of the project folder |
| `/docs/<project>/<path>` | `<path>.md`, else `<path>/index.md` |
| `/registry` | The registry app page (Basic Auth) |
| `/api/registry` | `GET`: the rows as JSON. `POST`: add or change a row (Basic Auth) |
| `/api/search?q=<words>` | `GET`: the search of all projects as JSON. No login. |
| `/knowledge` | The OpenKnowledge page in an iframe. It gives 404 when the switch is off. |
| `/cast/<project>/<path>.cast` | One asciinema recording of the project folder, as plain text |
| `/image/<project>/<path>` | One raster picture of the project folder |

`<project>` is the name of the registry row. For example, `blog/index.md` maps to `/docs/<project>/blog`, and `/docs/<project>/blog/index` gives the same page. A link in a page always uses the short form.

## Themes

A theme has two parts: the palette and the light or dark mode. Each part has its own control in the header and its own attribute on the root element.

| Palette | Light mode | Dark mode |
| --- | --- | --- |
| Lavender (the default) | Lavender Light | Lavender Night |
| Torch | Torch Light | Torch Dark |

- The picker next to the toggle chooses the palette: Lavender or Torch. It is a native `select` with the name "Colour palette". It sets `data-palette="torch"` on the root element, or removes the attribute for Lavender.
- The toggle chooses the mode. It sets `data-theme` to `light` or `dark`. Without the attribute, the system setting picks the mode. Torch Dark follows the system setting too.
- The browser stores the choices in `localStorage`: the key `theme` (`light` or `dark`) and the key `palette` (`lavender` or `torch`).
- A script in `app/layout.tsx` reads both keys before the first paint, so a reload shows no flash of another theme. Only the stored value `torch` sets the Torch palette. Any other value, and a storage error, give Lavender.
- The picker shows the choice of the root attribute. When the page is parsed, the script sets the picker to Torch too, so the picker shows the right choice before React runs.
- A change in another tab (the `storage` event of the key `palette`) sets the palette in each open tab. An unknown value and a cleared storage give Lavender.
- At a phone width (640 px or less), the picker is a round button with a swatch of the current palette: violet for Lavender, teal and yellow for Torch. Its list keeps the full names.
- The picker shows its list as a glass panel in a browser with the customizable select (`appearance: base-select`, Chrome 135 and later). Not verified: another browser shows its own list, and the picker works there.
- The picker styles are in `app/picker.css`. The Torch tokens are in `app/themes.css`. Each Torch rule applies only under `data-palette="torch"`, so Lavender does not change.

### Code blocks

A code block is a glass well. In a light theme, the well is darker than the page, has a firm edge and has no white sheen. So the well stands apart from the page. A dark theme keeps the glass edge and the sheen.

| Theme | Well (92 % opaque) | Edge | Edge on `--bg` | Well on `--bg` | Text on the well |
| --- | --- | --- | --- | --- | --- |
| Lavender Light | `#e6def5` | `#bfb0db` | 1.81:1 | 1.16:1 | 12.98:1 |
| Torch Light | `#d7e9ed` | `#a2c2c8` | 1.81:1 | 1.19:1 | 9.58:1 |

- The tokens are `--glass-code-clear`, `--glass-code-solid`, `--code-line` and `--code-sheen`. Each theme sets all four. `--code-edge` gives `--code-line` to the edge, or `--edge-firm` with a request for more contrast.
- In Chrome at 1280 px, the pixels of a tutorial page gave 1.81:1 for the edge in both themes. The well gave 1.15:1 (Lavender Light) and 1.18:1 (Torch Light). The old well gave 1.04:1 or less at its top and at its edge.
- A terminal screen is a `pre` too. It keeps the glass edge (`app/terminal.css`), so a terminal window does not change.
- Inline code keeps `--code-bg` and its fine edge.

### The Torch palette

The Torch palette is a teal and yellow palette: teal buttons and links `#06748C`, hover teal `#078EAB`, yellow accents `#FFD000`, pale aqua panels `#F2FCFC`, pale yellow cards, charcoal text `#343741`, light aqua details `#D9E8EA` and the navy band `#1A1446`.

- Torch Light has charcoal text on pale aqua glass, teal links, and a glow of aqua and pale yellow behind the glass.
- In Torch Light, a link on a teal tint uses the darker teal `#055f73` (`--link-on-tint`). This is the active pill of both header rows, the current page of the sidebar, the result under the cursor in search, the section pills of a home card, the chosen line of the picker list and the hover of a button or a pager card. The teal `#06748C` gives 4.27:1 or less on a 14 % tint. Torch Dark keeps `#5cc6dc` there.
- Torch Dark puts the palette on the navy band. Its text is pale aqua, and its text and links use the light teal `#5cc6dc`. The teal `#06748C` is 3.15:1 on the navy, so it is only a button fill there.
- The yellow `#FFD000` is an accent, never a text colour. It marks the current page in the sidebar, and it is the line of a Pitfall box on a pale yellow card. The Pitfall title uses a dark gold `#6b5300` in Torch Light (6.76:1) and a pale yellow `#ffe066` in Torch Dark (9.74:1).
- A Note box is teal. A Deep Dive box is navy in Torch Light and light aqua in Torch Dark.
- The terminal screen stays dark, in a cool gray. The prompt is light teal.
- The filled button (the Save button of a changed registry row) is teal with white text: 5.41:1. Its hover teal `#078EAB` gives 3.84:1, below 4.5:1. This is a known limit of the hover state only.

### Torch contrast

The command prints the contrast of each text colour on each ground:

```sh
node -e 'const H=h=>[1,3,5,7].map(i=>parseInt(h.slice(i,i+2)||"ff",16)/255);const O=(t,u)=>{const a=H(t),b=H(u);return"#"+[0,1,2].map(i=>Math.round((a[i]*a[3]+b[i]*(1-a[3]))*255).toString(16).padStart(2,"0")).join("")};const L=h=>{const[r,g,b]=H(h).map(c=>c<=0.03928?c/12.92:((c+0.055)/1.055)**2.4);return 0.2126*r+0.7152*g+0.0722*b};const R=(a,b)=>{const[x,y]=[L(a),L(b)].sort((p,q)=>q-p);return((x+0.05)/(y+0.05)).toFixed(2)};const T=(g,f)=>{console.log(g.join(" "));for(const c of f)console.log(c,g.map(b=>R(c,b)).join(" "))};T(["#f2fcfc","#d6f1f4","#fff2b3","#f9fefe",O("#fbfefe9e","#d6f1f4"),O("#fbfefe9e","#fff2b3"),"#d9eaee"],["#343741","#3f434d","#4d515c","#06748c"]);T(["#1a1446","#0f3756","#2b2472","#221b55",O("#241d5a8c","#0f3756"),O("#241d5a8c","#2b2472"),"#0e0a2a"],["#f2fcfc","#d9e8ea","#a9b6c9","#5cc6dc"]);for(const[f,b]of[["#ffffff","#06748c"],["#ffffff","#078eab"],["#e6e3f0","#44485a"]])console.log(f,"on",b,R(f,b))'
```

The glow peaks are the strongest colours of the glow. The glass on a glow peak is the translucent glass over that colour. A real point of the page is lighter (Torch Light) or darker (Torch Dark) than the peak.

| Torch Light | `--bg` #f2fcfc | Glow peak #d6f1f4 | Glow peak #fff2b3 | Solid glass #f9fefe | Glass on #d6f1f4 | Glass on #fff2b3 | Code glass #d9eaee |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Text `--text` #343741 | 11.37:1 | 10.03:1 | 10.52:1 | 11.67:1 | 11.04:1 | 11.20:1 | 9.58:1 |
| Soft text `--text-soft` #3f434d | 9.48:1 | 8.37:1 | 8.77:1 | 9.73:1 | 9.21:1 | 9.34:1 | 7.99:1 |
| Muted `--muted` #4d515c | 7.60:1 | 6.70:1 | 7.03:1 | 7.80:1 | 7.38:1 | 7.49:1 | 6.40:1 |
| Link `--link` #06748c | 5.18:1 | 4.57:1 | 4.79:1 | 5.31:1 | 5.03:1 | 5.10:1 | 4.36:1 (no link sits in a code block) |

| Torch Dark | `--bg` #1a1446 | Glow peak #0f3756 | Glow peak #2b2472 | Solid glass #221b55 | Glass on #0f3756 | Glass on #2b2472 | Code glass #0e0a2a |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Text `--text` #f2fcfc | 16.31:1 | 11.82:1 | 12.58:1 | 14.83:1 | 13.36:1 | 13.58:1 | 18.35:1 |
| Soft text `--text-soft` #d9e8ea | 13.54:1 | 9.81:1 | 10.44:1 | 12.30:1 | 11.09:1 | 11.27:1 | 15.23:1 |
| Muted `--muted` #a9b6c9 | 8.29:1 | 6.01:1 | 6.40:1 | 7.54:1 | 6.79:1 | 6.90:1 | 9.33:1 |
| Link `--link` #5cc6dc | 8.57:1 | 6.21:1 | 6.61:1 | 7.79:1 | 7.02:1 | 7.14:1 | 9.64:1 |

| Pair | Contrast |
| --- | --- |
| White on the teal button `#06748c` (at rest) | 5.41:1 |
| White on the hover teal `#078eab` | 3.84:1 (the known limit of the hover state) |
| Terminal text `#e6e3f0` on the lightest point of the Torch player screen `#44485a` | 7.16:1 |

In Chrome, pixels of the glass in screenshots at 1280 px gave these values. Torch Light: body text 10.93:1 or more, muted text 7.30:1 or more, links on the glass without a tint 4.98:1 or more. Torch Dark: body text 14.71:1 or more, muted text 7.48:1 or more, links 7.73:1 or more.

#### Links on a tint

An active or selected link sits on a tint of the accent: 14 % for an active pill, the current page and the selected search result, 16 % for the hover of a home card pill. Lower tints give more contrast. The command prints the contrast of the link on these tints, over the ground, the header glass and the glass on each glow peak:

```sh
node -e 'const H=h=>[1,3,5,7].map(i=>parseInt(h.slice(i,i+2)||"ff",16)/255);const O=(t,u)=>{const a=H(t),b=H(u);return"#"+[0,1,2].map(i=>Math.round((a[i]*a[3]+b[i]*(1-a[3]))*255).toString(16).padStart(2,"0")).join("")};const L=h=>{const[r,g,b]=H(h).map(c=>c<=0.03928?c/12.92:((c+0.055)/1.055)**2.4);return 0.2126*r+0.7152*g+0.0722*b};const R=(a,b)=>{const[x,y]=[L(a),L(b)].sort((p,q)=>q-p);return((x+0.05)/(y+0.05)).toFixed(2)};const A=p=>Math.round(p*2.55).toString(16).padStart(2,"0");const T=(acc,g,f)=>{console.log(g.join(" "));for(const p of[14,16])for(const c of f)console.log(p+"%",c,g.map(b=>R(c,O(acc+A(p),b))).join(" "))};T("#06748c",["#f2fcfc",O("#f2fcfcc7","#d6f1f4"),O("#f2fcfcc7","#fff2b3"),O("#fbfefe9e","#d6f1f4"),O("#fbfefe9e","#fff2b3")],["#055f73","#06748c"]);T("#5cc6dc",["#1a1446",O("#150f3ec7","#0f3756"),O("#150f3ec7","#2b2472"),O("#241d5a8c","#0f3756"),O("#241d5a8c","#2b2472")],["#5cc6dc"])'
```

| Torch Light | `--bg` #f2fcfc | Header glass on #d6f1f4 | Header glass on #fff2b3 | Glass on #d6f1f4 | Glass on #fff2b3 |
| --- | --- | --- | --- | --- | --- |
| `--link-on-tint` #055f73 on 14 % | 5.73:1 | 5.60:1 | 5.62:1 | 5.56:1 | 5.62:1 |
| `--link-on-tint` #055f73 on 16 % | 5.56:1 | 5.43:1 | 5.46:1 | 5.44:1 | 5.49:1 |
| `--link` #06748c on 14 % (not used) | 4.27:1 | 4.17:1 | 4.18:1 | 4.14:1 | 4.19:1 |

| Torch Dark | `--bg` #1a1446 | Header glass on #0f3756 | Header glass on #2b2472 | Glass on #0f3756 | Glass on #2b2472 |
| --- | --- | --- | --- | --- | --- |
| `--link-on-tint` #5cc6dc on 14 % | 6.61:1 | 6.45:1 | 6.57:1 | 5.29:1 | 5.49:1 |
| `--link-on-tint` #5cc6dc on 16 % | 6.29:1 | 6.19:1 | 6.25:1 | 5.08:1 | 5.22:1 |

In Chrome at 1280 px, with the text hidden, the painted background of each tinted state gave these values (the lowest point of 15). Torch Light: the active pill of row 1 5.71:1, of row 2 5.66:1, the current page 5.84:1, the selected search result 5.74:1, the chosen line of the picker 5.91:1, a home card pill 6.40:1 and 5.39:1 at hover, the Search button at hover 6.00:1, a pager card at hover 6.49:1. Torch Dark: 5.11:1 or more for each of these states.

## Terminal windows

A fenced code block with the language `terminal` becomes a terminal window: a title bar and a dark screen. The info string can hold a title. On a Git host the block stays a plain code block, and the markup stays readable.

````markdown
```terminal title="Status"
$ tool --version
1.5.2
 [dim]- rules: on (default on, v2, ~477 tokens per turn)[/]
[bold red]Error:[/] the [green]green[/] word, and [y/N] stays text
```
````

The markup works one line at a time:

| Markup | Result |
| --- | --- |
| `$ command` at the start of a line | The prompt and the command, in the prompt style |
| `[green]text[/]` | A style span. Several words are fine: `[bold red on-black]`. |
| `[/]` or `[/green]` | Closes the innermost span. Open spans close at the end of the line. |
| `\[` | A literal `[` |
| `\$` at the start of a line | A literal `$` with no prompt style |

The style words are `black`, `red`, `green`, `yellow`, `blue`, `magenta`, `cyan`, `white`, `gray`, `bright-red`, `bright-green`, `bright-yellow`, `bright-blue`, `bright-magenta`, `bright-cyan`, `bright-white`, the same colours with `on-` for the background, and `bold`, `dim`, `italic`, `underline`, `inverse`, `strike`. A bracket with any other word stays as text, for example `[x]`, `[1]` or `[Skills]`.

The screen stays dark in the light and in the dark theme. The frame follows the page theme. The styles are in `app/terminal.css`.

To turn a real screen into markup, capture it with its colours and convert it:

```sh
tmux capture-pane -p -e -t <pane> | node scripts/ansi-to-terminal.mjs > screen.txt
```

The script keeps the 16 colours and the attributes. It maps a 256-colour or a 24-bit colour to the nearest named colour by hue, and a dark background to `on-black`.

## Recordings

Put a `.cast` file of asciinema next to the page, for example in `casts/`. Then write a paragraph with only a link to it, and a `terminal` block right after it as the transcript:

````markdown
[Recording: check the runtime](casts/check-runtime.cast)

```terminal title="~/project"
$ tool --version
1.5.2
```
````

- On the site, the paragraph becomes a player block. The title bar shows the link text and a download link. The transcript sits below the player in a closed Transcript box.
- Without JavaScript, the block shows the transcript, open, and the download link.
- On a Git host, the reader sees a link to the cast file and the transcript as a code block.
- Every other relative link to a `.cast` file points to the cast route.

The screen of the player has a gradient from a medium gray (`--term-bg-top`) at the top left to the darkest gray (`--term-bg`), in all themes. The terminal text has a contrast of 7.2:1 on the lightest point, and 7.16:1 in the cooler gray of the Torch palette. It does not take the glass of a code block.

The player is the npm package `asciinema-player` (Apache-2.0), a dependency of the site. The site serves it from its own bundle, with no CDN. It plays asciicast v2 and v3 files.

Record in a clean folder with a neutral prompt and a fixed size, for example:

```sh
asciinema rec --window-size 100x28 -i 1.5 -c 'bash --noprofile --rcfile <rc file with PS1="$ ">' casts/<name>.cast
```

Before a commit, read each cast as text (`asciinema convert -f txt <file> /dev/stdout`). It must hold no secret, no token, no host name, no private address, no email address and no absolute host path. The hooks of the repository also scan it.

## Search

The header of every page has a Search button. It opens a search palette over the page. Cmd+K or Ctrl+K opens it too, and so does `/` when no input has the focus. Escape closes it.

- The palette sends the words to `GET /api/search?q=<words>` after a pause of 150 ms. It shows the results in groups by project. Each result shows its place in the sidebar (the section, and the group of the page when it has one, for example "Features › Profile and setup"), the page title, the heading and a short text. A page that is not in `sidebar.yaml` shows no place.
- Enter or a click opens the page. A result of a part of a page opens at its heading.
- The palette shows each field as text. It renders no markup from the server.
- The palette is the npm package `cmdk` (MIT). The styles are in `app/search.css`.

The module `lib/search.ts` keeps an index of all projects in memory:

- It reads each row of the registry. It walks the folder of the row and reads only the `.md` files. It skips `node_modules`, each hidden file or folder, and each path whose real path is outside the project folder. A symbolic link that leaves the folder counts as outside.
- It drops the frontmatter and takes its `title`. It splits the page at each `#` heading. The heading id follows the GitHub rule, as on the page.
- It reads `sidebar.yaml` of each project for the section and the group of each page. A change of `sidebar.yaml` rebuilds the index, as a change of a page does.
- It keeps plain text only. It drops code blocks, `import` and `export` lines, `<script>` and `<style>` elements, HTML tags, and the marks of links, inline code and emphasis. It drops an MDX expression `{...}` only when the expression is on one line. The text of an expression over several lines stays in the index.
- A part of a page matches when each word of the query is in its title, its heading or its text. A match in the title ranks first, then a match in a heading, then a match in the text, then the part with more hits.

The limits:

- The query `q` has 1 to 200 characters. Else the route gives 400. A word of one character does not count.
- The match is a plain substring match, without case. It has no stemming, no typo tolerance and no phrase search.
- A query gives 20 results at most, and 3 results of one page at most. A snippet has about 160 characters.
- The index checks the disk and the registry at most once in 60 seconds. A change shows in the results up to 60 seconds later.
- The index reads 5000 `.md` files of one project at most, and no file larger than 2 MB.
- The index reads the first 256 K characters (262,144) of a file, the first 10,000 lines of a file, the first 2000 characters of a line and the first 2000 headings of a file. It skips the rest.
- The index parses a frontmatter block of 4096 characters at most. A longer block gives no title: the title then comes from the first `#` heading or the file name.
- A link with `[` or `]` in its text or its address, or with two levels of parentheses in its address, stays in the text as Markdown.
- The index holds 16 M characters (16,777,216) of text and 200,000 parts at most. It skips the parts and the files after these limits. The server log counts the skipped files and characters.
- The index build gives the event loop a turn after each file. Other requests get an answer during a build.
- The route answers with `Cache-Control: no-store`. Any method other than `GET` gives 405.
- The route needs no login, as the docs pages need none. `proxy.ts` opens only the exact path `/api/search`.

## The registry

The table `registry` holds one row for each project: name, folder, branch and last refresh.

- The folder is relative to the docs base, for example `tenant-docsite/docs/site`.
- The branch is information only. The site reads the folder as it is on disk.
- The last refresh is the time of the last save of the row.
- The site makes the table on first use. When the table is empty, it adds a seed row `tenant-docsite` with the folder `REGISTRY_SEED_FOLDER` and the branch text `REGISTRY_SEED_BRANCH`.

`POST /api/registry` takes a JSON body `{"id": 1, "name": "...", "folder": "...", "branch": "..."}`. Without `id`, it adds a row. This prototype has no delete.

The route accepts only `Content-Type: application/json`, and it refuses an `Origin` header of another host. A plain cross-site form cannot send a change.

## Auth

`proxy.ts` (the Next.js 16 name of middleware) puts Basic Auth on `/registry` and on all of `/api/` except `/api/search`. Docs pages and the search stay open.

- It decodes the Basic Auth value as UTF-8, so a non-ASCII user or password can match.
- It compares the user and the password in constant time.
- The home page shows the Registry link only when both values are non-empty. `lib/auth.ts` holds this one condition for the proxy and the home page.
- When `BASIC_AUTH_USER` or `BASIC_AUTH_PASSWORD` is empty, the protected routes refuse every request with 503. They never fall open.

## The `.env` keys

Copy `.env.example` to `.env` and fill in each key. Git ignores `.env`.

`.env.example` gives `POSTGRES_PASSWORD`, `BASIC_AUTH_USER` and `BASIC_AUTH_PASSWORD` empty values. An unedited copy does not run with a known password: Postgres refuses to start without a password, and the protected routes give 503 without a user or a password.

| Key | Use |
| --- | --- |
| `SITE_BIND` | The host address of the site port. Use a LAN or a loopback address. |
| `SITE_PORT` | The host port of the site |
| `DOCS_BASE_HOST` | The docs base folder on the host. The stack mounts it read only. |
| `LOGO_DIR_HOST` | The folder with the logo files of the operator (default `./logos`). A relative path starts with `./`. The stack mounts it read only at `/logos`. In development, set `LOGO_DIR` to the folder path. |
| `REGISTRY_SEED_FOLDER` | The folder of the seed row, relative to the docs base |
| `REGISTRY_SEED_BRANCH` | The branch text of the seed row. It is a label only. Empty by default. |
| `SITE_ORDER` | Registry names for the home page and header, separated by commas (for example `project-a,project-b`). Empty or unset: alphabetical order. |
| `SITE_LEAD` | The lead text on the home page, in double quotes in `.env`. Empty or unset: the default sentence. |
| `POSTGRES_DATA_HOST` | The Postgres data folder on the host. Keep it in `data/` (ignored by Git) or outside the repository. |
| `POSTGRES_PASSWORD` | The Postgres password |
| `BASIC_AUTH_USER` | The Basic Auth user of `/registry` and `/api/` |
| `BASIC_AUTH_PASSWORD` | The Basic Auth password of `/registry` and `/api/` |
| `OPENKNOWLEDGE_FRAME` | The switch of the Knowledge page: `on` or `off`. Any other value means off. The default is `off`. |
| `OPENKNOWLEDGE_URL` | The OpenKnowledge URL that the Knowledge page frames |

Postgres publishes no port to the host. The stack uses only its own default network.

## Start and stop the stack

Run each command in this folder.

1. Copy the example file: `cp .env.example .env`. Then set a long random value for `POSTGRES_PASSWORD` and `BASIC_AUTH_PASSWORD`, and a user name for `BASIC_AUTH_USER`. The other keys can stay as they are.
2. Check the file: `docker compose config --quiet`. Without `--quiet`, the command prints the passwords from `.env`. It exits 0 when the file is valid.
3. Make the local docs base with a copy of these docs, readable for the container user:

   ```sh
   mkdir -p docs-base/tenant-docsite/docs/site && cp -r ../docs/site/. docs-base/tenant-docsite/docs/site && chmod -R a+rX docs-base
   ```

4. Start the stack: `IMAGE_REVISION="$(git rev-parse HEAD)" docker compose up -d --build`. The site listens on `SITE_BIND:SITE_PORT`. With the example values, open `http://127.0.0.1:3000/`: the home page shows one card.
   The image label `org.opencontainers.image.revision` names the commit of the build. A build without the variable (unset or empty, in the shell and in `.env`) gives the label `unknown`. A start without a build keeps the label of the image.
   A tree with uncommitted changes gives the base commit only: the label has no mark for the changes.
   A build with another value makes a new image, also when no file changed, and Compose then replaces the site container. So give the same value for each rebuild of one commit, or start an image that exists with `docker compose up -d --no-build`.
5. Stop the stack: `docker compose down`. The Postgres data stays in `POSTGRES_DATA_HOST`.

The site image is a standalone Next.js build. It runs as the non-root user `node`, with a read-only root file system.

## The Knowledge page

The Knowledge page shows OpenKnowledge in an iframe, below the header. Row 1 of the header then has a `Knowledge` item on every page.

- The page shows only when `OPENKNOWLEDGE_FRAME` is `on` and `OPENKNOWLEDGE_URL` is an `http` or `https` URL. Else the item does not show, and `/knowledge` gives 404.
- The site reads both keys at request time. A change needs a new container, not a new image.
- The server at `OPENKNOWLEDGE_URL` controls the login and permits the frame or refuses it. The site does not pass a credential.
- The bar above the frame has a link that opens OpenKnowledge in a new tab.

Turn the page on or off:

1. Set `OPENKNOWLEDGE_FRAME=on` or `OPENKNOWLEDGE_FRAME=off` in `.env`. Set `OPENKNOWLEDGE_URL` too when you turn it on.
2. Run `docker compose up -d site`. Compose makes a new container with the new value.

Not verified: each browser shows a login prompt inside a frame from another site. When it does not, use the new-tab link.

## Develop

```sh
npm ci
npm run build
```

`npm run build` runs the type check. The repository has no test suite.

## Smoke test

`scripts/smoke.sh` checks nine behaviors against a running stack: docs pages, auth, a POST that persists after a restart, folder refusal, `..` refusal, a fixture page that renders no code, a terminal fixture page that renders no code, the path safety of the cast route, and a picture next to a page with the path safety of the image route.

The script pins no markup detail. It reads the expected H1 text from the first `# ` line of each source file in the test docs base. It reads the changed row from `GET /api/registry`. It finds the boxes of the fixture by their text and a `<details` element, and it checks that the raw marker `[!NOTE]` does not show.

1. Make a test docs base with `mktemp -d`. Put a copy of `docs/site` in `tenant-docsite/docs/site`, and a copy of `scripts/fixture/` in `fixture/`. Make the base readable for the container user: `chmod -R a+rX`.
2. Write a test `.env` with a loopback bind address, a free port, test credentials and a Postgres folder from `mktemp -d`.
3. Start the stack: `docker compose -p tenant-docsite-test up -d --build`.
4. Run `scripts/smoke.sh`. It prints one line for each check, and exits 0 when all nine pass.
5. Stop the stack: `docker compose -p tenant-docsite-test down`.

The fixture page holds an `import`, an `export`, a `{...}` expression, a `<script>` element, an `<img>` with an `onError` attribute, `<details open={...}>`, a `javascript:` link, one `> [!NOTE]` and one `<details>` box. The script looks for the marker words `evilimportleak`, `EXPORTLEAK`, `EXPRLEAK`, `SCRIPTLEAK`, `ONERRORLEAK`, `OPENLEAK` and `JSLINKLEAK` in the response.

The terminal fixture page `terminal.md` holds a terminal block with a `<script>` element, an `import`, a `{...}` expression and a `javascript:` link as text, a `<script>` element and a `javascript:` link next to a player, and a player of `casts/demo.cast`. The script checks that the terminal text shows, that no `<script>alert` element and no `javascript:` link reach the response, and that the player links the cast route. It then asks the cast route for the cast, for a `.md` file, and for paths with `..` and `%2e%2e`.

## Out of scope

A git fetch of the branch, S3, OAuth, an SVG picture, and a public route. A `.cast` file and a raster picture next to a page are in scope.
