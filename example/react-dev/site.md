# react.dev: site construction and design

Condensed from the react.dev source (see [CREDITS.md](CREDITS.md)). Read 2026-11-03.

## Information architecture

| Part | Value |
| --- | --- |
| Top navigation | Learn, Reference, Community, Blog, Search, dark mode, versions |
| Sections that matter here | Learn (52 pages), Reference (129 pages) |
| Order | Sidebar files (`sidebarLearn.json`, `sidebarReference.json`) hold the tree and the reading order. Folders do not. |
| URL | The file path under `src/content/` without `.md`. `index.md` maps to the folder URL. |
| Learn slugs | Flat. The sidebar gives the hierarchy. |
| Reference groups | Section headers with a version (`react@19.3`), then category pages, then item pages |

Learn sidebar: "Get started" (Quick start, Installation, Setup, a tool chapter), then four chapters of 7 to 9 lessons.

## The two sections

| Section | Job | Reader | Order |
| --- | --- | --- | --- |
| Learn | Teach one idea at a time, from a small case to the real case | A new user who reads in order | Fixed reading order |
| Reference | Give the full contract of one item, then its use cases | A user who knows the name | Looked up |

Learn links to Reference at the first mention of an item. Reference links back to Learn for the concept.

## Content format

- One `.md` file with MDX syntax for each page.
- Frontmatter: `title` only in 177 of 181 pages.
- Heading IDs are explicit (`## Name {/*id*/}`).
- Build: Next.js 15, React 19, Tailwind 3.4, Sandpack (live code), Algolia DocSearch.

## Page layout

- Three columns: sidebar, content, "On this page". The third column shows only on wide screens.
- Below the large breakpoint, the sidebar is a menu.
- Each page ends with Previous and Next cards. They come from the sidebar order.
- No feedback widget and no edit link on the live site.

## Design tokens

| Token | Light | Dark |
| --- | --- | --- |
| Text (`primary`) | `#23272F` | (dark pair) |
| Secondary text | `#404756` | |
| Link | `#087EA4` | `#58C4DC` |
| Page (`wash`) | `#FFFFFF` | `#23272F` |
| Card | `#F6F7F9` | |
| Border | `#EBECF0` | |
| Brand blue | `#149ECA` | |

- Fonts: Optimistic Display (headings), Optimistic Text (body), Source Code Pro (code).
- Body line height 30px. Heading sizes 52/40/32/28/24 px.
- Callout colors: Note green, Pitfall yellow, Deprecated red, status callouts gray or blue.
- Not verified: the rendered look of each component. The researchers read the source, not the pages.

## Written rules of the site

From `CONTRIBUTING.md` (short quote):

```text
**Different sections intentionally have different styles.**
... the reader can start with the first article and work their way to the last
Learn React article without ever having to "look ahead" for a definition.
API Reference is organized by APIs rather than concepts. It is intended to be
exhaustive.
```

| Rule | Learn | Reference |
| --- | --- | --- |
| Order | No look-ahead: each term is defined before a later page uses it | Exhaustive, ordered by item |
| Voice | Conversational, a patient teacher | Technical, assertive, no hedging |
| Shared | Explain the behavior first, then name it. Avoid "simple", "easy", "just" and time estimates. | same |

## Agent skills of the site

The source has agent skills in `.claude/skills/`: `docs-voice`, `docs-writer-learn`, `docs-writer-reference`, `docs-components`, `docs-sandpack`, `review-docs` and more.

| Their skill | Our counterpart |
| --- | --- |
| `docs-voice` | The style rules in each of our `SKILL.md` files |
| `docs-writer-learn` | `docsite-runbook-quick` steps and templates |
| `docs-writer-reference` (types: function, component, configuration, directive, lint rule, index) | `docsite-techdocs-quick` steps and templates |
| `docs-components` | [markdown-map.md](markdown-map.md) |
| `docs-sandpack` | None: we have no live code. A fenced block and an `Output` block replace it. |

We copy the structure of those skills, not their text.

## Map to our `docs/site/` folder

| react.dev | `docs/site/` |
| --- | --- |
| `src/content/learn/` | `learn/` |
| `src/content/reference/` | `reference/` |
| Sidebar JSON | `sidebar.yaml` (reading order, previous and next) |
| Home page | `index.md` (what the tool is, links to Learn and Reference) |
| Frontmatter `title` | `title`, `kind`, `sources`, `updated` |
| MDX components | Plain Markdown, GitHub alerts, `<details>` |
| Sandpack | A fenced block for each file, then an `Output` block |
| Search, dark mode, live code | Out of scope |

```text
docs/site/
  index.md
  sidebar.yaml
  learn/
    index.md          quick start or section landing
    install.md
    <concept>.md
    troubleshoot.md
  reference/
    index.md          the map page
    commands/<cmd>.md
    config/<key>.md
    formats/<format>.md
    skills/<skill>.md
```

The `.okf/` bundle of a project is for agents. `docs/site/` is for people. A page can name an `.okf/` file in `sources`. It does not change the bundle.
