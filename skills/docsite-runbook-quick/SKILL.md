---
name: docsite-runbook-quick
description: Write or refresh end-user guides for a project in plain Markdown, in the style of the react.dev Learn section - a quick start, an install page, a lesson on one concept, a task guide, an upgrade page, a troubleshooting page, a chapter overview. Use when the user asks for docs, a guide, a runbook, a tutorial, a getting-started page or a docs site for people (not agents), or asks to refresh these pages after a release.
---

# docsite-runbook-quick

This skill writes Learn pages: each page teaches a reader one thing, in reading order.
The pages go to `docs/site/` of the target project. The reference pages come from `docsite-techdocs-quick`.

`<skill>` is the real path of this skill directory. The skill is often loaded through a link, so resolve the link first: `realpath <path of this SKILL.md>`, then take its directory. `<repo>` is two levels up from `<skill>`. The stored example is `<repo>/example/react-dev/`.

## Write a page

1. **Read the facts.** Read the README, `AGENTS.md`, the `--help` output of each command, the config files, the templates and examples of the project, and the `.okf/` bundle when present. Run only commands that print, for example `--help` or a version check. Note the source path of each fact. The step is done when each section of the page has a source.
2. **Choose the page type.**

   | The reader wants to | Page type | Template | File |
   | --- | --- | --- | --- |
   | Find the right page of the whole site | Site landing | `landing.md` | `index.md` |
   | Find the right page of a section | Section landing | `landing.md` | `learn/<section>.md` |
   | Do the daily basics, fast | Quick start | `quick-start.md` | `learn/index.md` |
   | Install and check the tool | Install | `install.md` | `learn/install.md` |
   | Understand one concept and use it | Lesson | `lesson.md` | `learn/<concept>.md` |
   | Do one of several everyday tasks | Task guide | `task-guide.md` | `learn/<area>-tasks.md` |
   | Move to a new version | Upgrade | `upgrade.md` | `learn/upgrade-<version>.md` |
   | Fix a failure | Troubleshoot | `troubleshoot.md` | `learn/troubleshoot.md` |
   | Survey a group of lessons | Chapter overview | `chapter.md` | `learn/<chapter>.md` |

   `<repo>/example/react-dev/learn-types.md` has the purpose, the skeleton and the size of each type.
3. **Fill the template** from `<skill>/templates/`. Replace each `[...]` placeholder that is not an alert or a link with a fact. Delete an optional part that has no fact. A lesson keeps `## Try it` only when the reader can check the answer on the page, for example a choice question or a shown output; else drop the section. A landing keeps `## Next steps` only when one page is the clear first step. For the site landing, that page is the first page of `sidebar.yaml`. For a section landing, it is the first child page. Drop it when the reader picks from parallel pages, for example a set of task guides. Keep the order of the sections.
4. **Write the page** with this frontmatter:

   ```yaml
   ---
   title: <title of the H1>
   kind: <page type: landing, quick-start, install, lesson, task-guide, upgrade, troubleshoot, chapter>
   sources: [<repo paths and commands that the page uses>]
   updated: "<short commit id of the target project; a version only when a tag of that name exists>"
   ---
   ```

   Write `sources` as repository paths relative to the root, and a command as `"help: <command>"`. Quote that entry: an unquoted `help: x` is a YAML mapping.
5. **Add the page to the order.** Add it to `docs/site/sidebar.yaml` under `Learn`, in reading order, and add a link to `docs/site/index.md`. Create both files when they do not exist: `index.md` from `landing.md` (one `##` for each section of `sidebar.yaml` that has a page; link no page that does not exist), `sidebar.yaml` in the form below. The order depends on the project. When the reader can do the quick start without an install, put the quick start first and the install page second; the quick start intro says that no install is needed. Else put the install page first and the quick start second; the quick start intro names the install page as the step before it. Leave `index.md` out of `sidebar.yaml`. The site gives it as the root page `/docs/<project>`. The project name in the top bar links to it. A section landing goes into `sidebar.yaml`, before its child pages, with the title `Overview`. A group is an item with `title` and `pages` and no `path`: the sidebar shows its title as a heading over its pages, in the same reading order. Groups do not nest: a group inside a group loses its title. The step is done when each `path` of `sidebar.yaml` names a file that exists.

```yaml
# docs/site/sidebar.yaml: the reading order; previous and next follow it.
- section: Learn
  pages:
    - title: Quick start
      path: learn/index.md
- section: Reference
  pages:
    - title: Overview
      path: reference/index.md
    - {title: Commands, pages: [{title: <cmd>, path: reference/commands/<cmd>.md}]}
```

6. **Check the MDX form.** Run the compile check on the pages:

   ```sh
   node <repo>/scripts/mdx-check.mjs <target project>/docs/site
   ```

   The script needs the packages once: run `npm ci` in `<repo>`. It prints one line `file:line:column reason` for each page that fails. Fix each failure with the MDX-safe rule, then run the check again. The step is done when the check prints no failure and exits 0. When Node or the packages are missing, tell the user that the check did not run. Do not skip the rule: check each page by hand.

## Facts and proof

- Write only what a source says. Ask the user for a fact that no source gives.
- Mark each claim that no source or check proves: start the sentence with "Not verified:".
- Show an output block only when a source shows that output. Do not make up output.

## Style

- Friendly second person ("you"), present tense, active voice. A patient teacher.
- Explain the behavior first, then give its name.
- One idea per sentence. At most 20 words in an instruction, 25 in a description.
- The simplest common word, one meaning for each word. Keep code names, paths and commands as written.
- A new term in *italics*, defined in the same sentence. The key rule of a paragraph in **bold**.
- One lead-in sentence before each code block, and one sentence after it.
- Code comments mark bad and good forms with `Avoid:` and `Good:`.
- Headings in sentence case. Usage headings as tasks in gerund form. Troubleshooting headings quote the error.
- Words that the reader trusts: write "this step" or "the command"; leave out "just", "simple", "easy" and time estimates. No emoji.
- Callouts: `> [!NOTE]`, `> [!WARNING]`, `> [!CAUTION]`, at most one in a screen. `<details>` for a deep dive, a hint and a solution. `<repo>/example/react-dev/markdown-map.md` has the full table.
- No look-ahead: a page uses only terms that it or an earlier page defines. Link to the reference page at the first mention of a command.
- Link only to pages inside `docs/site/`. Name a file outside it as a code span, with no link.

## MDX-safe rule

A page is a `.md` file in GitHub Markdown, and it also compiles as MDX. A react.dev-style site can then render it with no change.

- In prose and in headings, put `<`, `>`, `{` and `}` inside a code span, for example `` `<file>` `` or `` `{{name}}` ``. MDX reads a bare `<x>` as a tag and a bare `{x}` as an expression.
- Use no HTML comment.
- Keep GitHub alerts and `<details>` with `<summary>`. Put a blank line after `</summary>` and before `</details>`.
- A template placeholder is `[text in square brackets]`. Replace each placeholder that is not an alert or a link with a fact.

`<repo>/example/react-dev/markdown-map.md` has the rule and how a later site maps alerts and `<details>` to react.dev boxes.

## Refresh after a release

1. For `docs/site/index.md` and each page in `docs/site/learn/`, read `sources` and `updated` from the frontmatter. `updated` is a commit id. It is a version only when a tag of that name exists in the target project.
2. Run `git diff --name-only <updated>..HEAD -- <the path entries of sources>` in the target project. A page with output is stale.
3. Rewrite only the stale pages, from the facts of step 1 of "Write a page". Set `updated` to the new commit.
4. Run the MDX check of step 6 of "Write a page" on `docs/site/`.
5. Give the user the list of rewritten pages and the list of unchanged pages.

## Report

Give the user the path of each page, the sources that it uses, each "Not verified:" item and the last line of the MDX check (or that the check did not run).
