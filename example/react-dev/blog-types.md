# react.dev: Blog post types

Condensed from the react.dev source (see [CREDITS.md](CREDITS.md)): the blog rules in `.claude/skills/docs-writer-blog/SKILL.md`, the index `src/content/blog/index.md` and one post of each type.
Sizes are `wc -w` of the MDX, code included.
The templates of `skills/docsite-blog-quick/templates/` are the plain-Markdown form of these skeletons.

## Overview

| Post type | Example on react.dev | Purpose | Title pattern | Size | Our template |
| --- | --- | --- | --- | --- | --- |
| Release | `/blog/2024/12/05/react-19` | Tell that a release is out, then what it adds and how to upgrade | `Project vX.Y` or `Project X.Y` | about 4400 words | `release.md` |
| Upgrade guide | `/blog/2024/04/25/react-19-upgrade-guide` | Steps to move to a release: install, breaking changes, deprecations | `Project X.Y Upgrade Guide` | about 3500 words | `upgrade-guide.md` |
| Progress update | `/blog/2024/02/15/react-labs-what-we-have-been-working-on-february-2024` | Work in progress: the state of each project, no promise of a date | `Project Labs: <topic> - <Month Year>` | about 1900 words | `progress-update.md` |
| Announcement | `/blog/2023/03/16/introducing-react-dev` | A new tool, site or feature: what it is, why, how to start | `Introducing <thing>` | about 3100 words | `announcement.md` |
| Blog index | `/blog` | All posts, newest first | `Project Blog` | one card for each post | `blog-index.md` |

Out of scope in the first iteration: the conference recap and the security post. Our pages aim at a third of these sizes.

## Frontmatter

| Field | react.dev | Our posts |
| --- | --- | --- |
| `title` | Quoted string | Quoted string, the same text as the H1 |
| `author` | Names, comma and "and" | From the user; with no answer, "The `<project>` team" |
| `date` | `YYYY/MM/DD` | `YYYY/MM/DD`, the same |
| `description` | One or two sentences, often the intro | One or two sentences |
| `kind` | (none) | `release`, `upgrade-guide`, `progress-update`, `announcement`, `blog-index` |
| `sources` | (none) | Repository paths and commands that the post uses |
| `updated` | (none) | The short commit id of the facts; a version only when a tag of that name exists |

## Byline

react.dev puts a byline under the frontmatter: the date spelled out, "by", the linked authors, then a horizontal rule.
A team post links to the team page.

| react.dev | Our posts |
| --- | --- |
| `December 05, 2024 by [The React Team](/community/team)` | `November 3, 2026 by The <project> team` |
| Each author linked to a social profile | A link only when the user gives one |
| Then `---` | A blank line, then `---` |

Put a blank line between the byline and `---`. With no blank line, Markdown reads the byline as a heading.

## Skeletons

Each post: frontmatter, byline, `---`, the intro, the sections, a closing line.
react.dev takes the H1 from `title`. Our posts write the H1 above the byline, so that GitHub shows the title.

### Release

1. Intro: one or two sentences. The release is out; name the tag or the commit.
2. One sentence that links to the upgrade guide, when one exists.
3. A short list of links to the `##` sections.
4. `## What's new in <release>`: one `###` for each feature, with a link to its doc.
5. `## Improvements`: one `###` or bullet for each smaller change.
6. `## How to upgrade`: one paragraph and a link.
7. `## Changelog`: one bullet for each change, verb first (Add, Fix, Remove), with the issue or commit.
8. Closing: thanks, when the user names people.

### Upgrade guide

1. Intro: what the release changes, and who must act.
2. An optional note for a stepping-stone release.
3. A list of links to the `##` sections.
4. `## Installing`: one command.
5. `## Breaking changes`: one `###` for each, `Removed: <name>`, with before and after code.
6. `## New deprecations`: one `###` for each, `Deprecated: <name>`, with the way out.
7. `## Notable changes`: optional.

### Progress update

1. Intro: "In these posts, we write about work in progress" and a link to the last update.
2. An optional line: the dates are not promises.
3. One `##` for each project: its state (a note when it is available to try), the reason, the next step.
4. Closing: "Thanks for reading."

### Announcement

1. Intro: "Today we announce `<thing>`", and what it means for the reader.
2. `## tl;dr`: three to five bullets with links.
3. `## What is <thing>?`.
4. `## Why we built this`.
5. `## Getting started`: the install command and a link to the docs.
6. `## What's next`: plans, marked as plans.
7. `## Thank you`: optional.

### Blog index

1. Intro: what the blog is for, and that important news comes here first.
2. One card for each post, newest first: title, date, link, one or two sentences.
3. A link to older posts, when an archive exists.

## Index and URL form

| Part | react.dev | Our posts |
| --- | --- | --- |
| Post file | `src/content/blog/<YYYY>/<MM>/<DD>/<slug>.md` | `docs/site/blog/<YYYY>/<MM>/<DD>/<slug>.md` |
| Post URL | `/blog/<YYYY>/<MM>/<DD>/<slug>` | The same path; a link in Markdown names the `.md` file |
| Slug | Lowercase, words joined by `-` | The same; from the title, without the project name when it is long |
| Index | `src/content/blog/index.md`, `<BlogCard>` for each post | `docs/site/blog/index.md`, a `###` heading for each post |
| Order | Blog sidebar JSON | The `Blog` section of `docs/site/sidebar.yaml` |

## Blog MDX to plain Markdown

The MDX-safe rule of [markdown-map.md](markdown-map.md) applies. The blog adds these parts.

| react.dev MDX | Role | Plain Markdown |
| --- | --- | --- |
| Byline line and `---` | Date and authors | The same text, a blank line, then `---` |
| `<Intro>` | Lead paragraph | The first paragraph after the byline rule |
| `<Note>` | Side fact, status | `> [!NOTE]` |
| `<Note>` with a `####` title | Titled side fact | `> [!NOTE]` and a first line in **bold** |
| `<Pitfall>` | A common mistake | `> [!WARNING]` |
| `<TerminalBlock>` | Shell command | A fenced `sh` block |
| `<BlogCard title date url>` | Index entry | `### [Title](YYYY/MM/DD/slug.md)`, a line with the date, a one-sentence summary |
| `{/*heading-id*/}` after a heading | Heading anchor | Drop. GitHub makes the anchor from the heading text |
| `<YouTubeIframe>` | Video | A link with the video title |
| `<InlineToc />` | Contents | A list of links to the `##` headings |
| Update note in `<Note>` with `_Updated <date>._` | A later change | `> [!NOTE]` with the change and a line `*Updated <date>.*` |

## Voice

| react.dev rule | Our posts |
| --- | --- |
| The team writes as "we" | The same |
| The news first, then the details | The same: the intro says what happened |
| Facts over marketing, no "revolutionary" | The same; also no "just", "simple" or "easy" |
| "Upcoming" for a feature that is not out | The same; and "Not verified:" for a claim with no source |
| No time estimates or predictions | The same |
| Do not rewrite history: add an update note | The same |
