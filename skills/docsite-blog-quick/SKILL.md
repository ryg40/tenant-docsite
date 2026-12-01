---
name: docsite-blog-quick
description: Write blog posts for a project in plain Markdown, in the style of the react.dev blog - a release post or release notes, an upgrade guide, a progress update on work in progress, an announcement of a new tool or feature ("Introducing X"), and the blog index. Use when the user asks for a blog post, a release post, release notes, an upgrade guide, a progress update, an announcement or a blog for people (not agents).
---

# docsite-blog-quick

This skill writes blog posts: each post tells the readers one piece of news, and the blog index lists the posts, newest first.
The posts go to `docs/site/blog/` of the target project. Guides come from `docsite-runbook-quick`, reference pages from `docsite-techdocs-quick`.

`<skill>` is the real path of this skill directory. The skill is often loaded through a link, so resolve the link first: `realpath <path of this SKILL.md>`, then take its directory. `<repo>` is two levels up from `<skill>`. The stored example is `<repo>/example/react-dev/`.

## Write a post

1. **Read the facts.** Read `git log` and `git tag` of the target project, the changelog when one exists, the README and `AGENTS.md`. Read the closed issues when the user names them. Run only commands that print. Note the source of each fact. The step is done when each section of the post has a source.
2. **Choose the post type.**

   | The news is | Post type | Template | Title |
   | --- | --- | --- | --- |
   | A release is out | Release | `release.md` | `<Project> <tag>`, or `<Project> at <commit>` with no tag |
   | A release needs action from the reader | Upgrade guide | `upgrade-guide.md` | `<Project> <tag> Upgrade Guide` |
   | Work in progress, not released | Progress update | `progress-update.md` | `<Project> Labs: <topic> - <Month Year>` |
   | A new tool, site or feature | Announcement | `announcement.md` | `Introducing <thing>` |

   `<repo>/example/react-dev/blog-types.md` has the purpose, the skeleton and the size of each type. Ask the user when the news fits no row.
3. **Name the release.** Invent no version number. A release post or an upgrade guide names a tag when `git tag --points-at <commit>` prints one. Else it names the short commit id and the branch.
4. **Ask for the author.** The author comes from the user. With no answer, write "The `<project>` team".
5. **Fill the template** from `<skill>/templates/`. Replace each `[...]` placeholder that is not an alert or a link with a fact. Delete an optional part that has no fact. Keep the order of the sections.
6. **Write the post** to `docs/site/blog/<YYYY>/<MM>/<DD>/<slug>.md`. The date is the publish date. The slug is the title in lowercase words joined by `-`, with no punctuation, and without the project name when it is long. Use this frontmatter:

   ```yaml
   ---
   title: "<title of the H1>"
   author: <author>
   date: <YYYY/MM/DD>
   description: <one or two sentences, the news first>
   kind: <post type: release, upgrade-guide, progress-update, announcement>
   sources: [<repo paths, commands and issues that the post uses>]
   updated: "<short commit id of the facts; a version only when a tag of that name exists>"
   ---
   ```

   When a fact comes from work that is not committed yet, ask the user to commit that work, then use its commit id for `updated`. With no commit, start the sentence of that fact with "Not verified:".

   Quote the value of `updated`: an unquoted `1234567` parses as an integer.

   Write `sources` as repository paths relative to the root, a command as `"git: log --oneline"` and an issue as `"issue: #<n>"`. Quote an entry that has a colon: an unquoted `git: x` is a YAML mapping. Under the frontmatter, write the H1, then the byline (`<Month> <D>, <YYYY> by <author>`), a blank line and `---`.
7. **Add the post to the index.** Add it at the top of `docs/site/blog/index.md`: a `###` heading with a link to the post, a line with the date, and one sentence. Two posts with the same date: the post that the user names as the main news goes first. With no answer, the post written last goes first. Create the index from `blog-index.md` when it does not exist.
8. **Add the post to the order.** Add the post to the `Blog` section of `docs/site/sidebar.yaml`, after the index entry, in the order of the blog index. Create the file or the section when it is missing, in the form below. The `Blog` section comes last in `sidebar.yaml`. Add a `## Blog` part with a link to `blog/index.md` to `docs/site/index.md`, and create `index.md` when it is missing. Leave `index.md` out of `sidebar.yaml`: the site gives it as the root page `/docs/<project>`. The step is done when each `path` of `sidebar.yaml` names a file that exists.

```yaml
# docs/site/sidebar.yaml: the reading order; previous and next follow it.
- section: Blog
  pages:
    - title: Blog
      path: blog/index.md
    - title: Introducing the tool
      path: blog/2026/11/03/introducing-the-tool.md
```

9. **Check the MDX form.** Run the compile check on the posts:

   ```sh
   node <repo>/scripts/mdx-check.mjs <target project>/docs/site
   ```

   The script needs the packages once: run `npm ci` in `<repo>`. It prints one line `file:line:column reason` for each page that fails. Fix each failure with the MDX-safe rule, then run the check again. The step is done when the check prints no failure and exits 0. When Node or the packages are missing, tell the user that the check did not run. Do not skip the rule: check each post by hand.

## Facts and proof

- Write only what a source says. Ask the user for a fact that no source gives.
- Mark each claim that no source or check proves: start the sentence with "Not verified:".
- A plan is a plan: write "we plan" or "upcoming", with no date. No time estimates.
- No host name, no absolute host path, no personal name and no credential in a page. The author is a team name ("The `<project>` team") unless the user gives a name to publish.
- Do not rewrite a published post. Add a `> [!NOTE]` with the change and a line `*Updated <date>.*`.

## Style

- The team writes as "we". The news comes first, in the intro. The details follow.
- One idea per sentence. At most 20 words in an instruction, 25 in a description. Active voice.
- The simplest common word, one meaning for each word. Keep code names, paths and commands as written.
- Facts, not marketing: no "revolutionary", "just", "simple" or "easy". No emoji.
- Headings in sentence case. A changelog bullet starts with a verb: Add, Fix, Remove, Change.
- One lead-in sentence before each code block.
- Link only to pages inside `docs/site/`. Name a file outside it as a code span, with no link.
- Callouts: `> [!NOTE]` and `> [!WARNING]`, at most one in a screen. `<repo>/example/react-dev/blog-types.md` maps the blog MDX parts.

## MDX-safe rule

A post is a `.md` file in GitHub Markdown, and it also compiles as MDX. A react.dev-style site can then render it with no change.

- In prose and in headings, put `<`, `>`, `{` and `}` inside a code span, for example `` `<file>` ``. MDX reads a bare `<x>` as a tag and a bare `{x}` as an expression.
- Use no HTML comment and no heading id in `{/*...*/}`.
- Use no `<Intro>` and no `<BlogCard>`: the intro is the first paragraph, an index entry is a `###` heading.
- A template placeholder is `[text in square brackets]`. Replace each placeholder that is not an alert or a link with a fact.

`<repo>/example/react-dev/markdown-map.md` has the full rule.

## Report

Give the user the path of each post, the sources that it uses, each "Not verified:" item and the last line of the MDX check (or that the check did not run).
