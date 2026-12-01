---
name: docsite-techdocs-quick
description: Write or refresh end-user reference pages for a project in plain Markdown, in the style of the react.dev Reference section - a map page of the whole surface, category indexes, and one item page for each command, config key or file format, HTTP endpoint, environment variable or agent skill. Use when the user asks for reference docs, a command reference, a CLI reference, an API reference, a config reference or a map of the surface of a project for people (not agents), or asks to refresh these pages after a release.
---

# docsite-techdocs-quick

This skill writes Reference pages: each page gives the full contract of one item, then its use cases.
The pages go to `docs/site/reference/` of the target project. The guides come from `docsite-runbook-quick`.

`<skill>` is the real path of this skill directory. The skill is often loaded through a link, so resolve the link first: `realpath <path of this SKILL.md>`, then take its directory. `<repo>` is two levels up from `<skill>`. The stored example is `<repo>/example/react-dev/`.

## Write the pages

1. **Read the facts.** Read the README, `AGENTS.md`, the `--help` output of each command and subcommand, the config files and schemas, the route files, the code that reads environment variables, each `SKILL.md`, and the `.okf/` bundle when present. Run only commands that print, for example `--help`. Note the source path of each fact. The step is done when you have a list of each item of the surface with its source.
2. **Write the map page** first, from `<skill>/templates/map.md`, to `reference/index.md`. One `##` for each kind of surface, a table where items have a type or a default, bullets otherwise. Drop each section that the project does not have.
3. **Choose the page type** of each item that a reader looks up.

   | Item | Template | File |
   | --- | --- | --- |
   | A group of more than about 8 items | `category-index.md` | `reference/<group>/index.md` |
   | A command; its subcommands go on the same page, one `###` each | `item-command.md` | `reference/commands/<cmd>.md` |
   | A config key | `item-config.md` | `reference/config/<key>.md` |
   | A data format with fields, such as a JSON file; one `###` for each field with Type, Required, Default and Meaning | `format.md` | `reference/formats/<format>.md` |
   | An HTTP endpoint | `item-endpoint.md` | `reference/endpoints/<name>.md` |
   | An environment variable | `item-env.md` | `reference/env/<var>.md` |
   | An agent skill | `item-skill.md` | `reference/skills/<skill>.md` |

   `<repo>/example/react-dev/reference-types.md` has the skeletons and the mapping table from react.dev parts to these surfaces.
4. **Fill the template.** Replace each `[...]` placeholder that is not an alert or a link with a fact. Keep the order: intro and signature, Reference, Usage, Troubleshooting. A variant drops a section that has no fact; it does not leave a section empty. Write "`x` takes no options." when that is the fact.
5. **Write the page** with this frontmatter:

   ```yaml
   ---
   title: <title of the H1>
   kind: <map, category-index, command, config, format, endpoint, env, skill>
   sources: [<repo paths>, "help: <command>"]   # quote the help entry
   updated: "<short commit id of the target project; a version only when a tag of that name exists>"
   ---
   ```

6. **Add the page to the order.** Add it to `docs/site/sidebar.yaml` under `Reference`, after the map page, and link it from the map page. Create `sidebar.yaml` and `docs/site/index.md` when they do not exist (the form is in `docsite-runbook-quick`, step 5, and below). The step is done when each `path` of `sidebar.yaml` names a file that exists.

```yaml
- section: Reference
  pages:
    - title: Overview
      path: reference/index.md
    - title: <cmd>
      path: reference/commands/<cmd>.md
```

7. **Check the MDX form.** Run the compile check on the pages:

   ```sh
   node <repo>/scripts/mdx-check.mjs <target project>/docs/site
   ```

   The script needs the packages once: run `npm ci` in `<repo>`. It prints one line `file:line:column reason` for each page that fails. Fix each failure with the MDX-safe rule, then run the check again. The step is done when the check prints no failure and exits 0. When Node or the packages are missing, tell the user that the check did not run. Do not skip the rule: check each page by hand.

## Facts and proof

- Write only what a source says. A default, a type or an exit code needs a source line or a help output.
- Mark each claim that no source or check proves: start the sentence with "Not verified:".
- Copy an error message exactly from the source. Do not make up a message.

## Style

- Technical and assertive. State the fact, not the benefit. No hedging.
- The intro is one sentence: "`<name>` lets you ..." or "`<name>` is a `<kind>` that ...".
- Parameters and options as bullets "`name`: `<type>`. `<meaning>`." Mark **optional** items.
- Usage headings are tasks in gerund form ("Building a page"). Troubleshooting headings quote the error or the symptom ("I'm getting an error: ...").
- Second person in Usage. Present tense, active voice. One idea per sentence, at most 20 words in an instruction, 25 in a description.
- One lead-in sentence before each code block, and one sentence after it.
- Code comments mark bad and good forms with `Avoid:` and `Good:`.
- Leave out "just", "simple", "easy" and time estimates. No emoji.
- Callouts: `> [!NOTE]`, `> [!WARNING]`, `> [!CAUTION]` (deprecated). `<details>` for a deep dive. `<repo>/example/react-dev/markdown-map.md` has the full table.
- Link each concept to its Learn page when one exists.
- Link only to pages inside `docs/site/`. Name a file outside it as a code span, with no link.

## MDX-safe rule

A page is a `.md` file in GitHub Markdown, and it also compiles as MDX. A react.dev-style site can then render it with no change.

- In prose and in headings, put `<`, `>`, `{` and `}` inside a code span, for example `` `<file>` `` or `` `{{name}}` ``. MDX reads a bare `<x>` as a tag and a bare `{x}` as an expression.
- Use no HTML comment.
- Keep GitHub alerts and `<details>` with `<summary>`. Put a blank line after `</summary>` and before `</details>`.
- A template placeholder is `[text in square brackets]`. Replace each placeholder that is not an alert or a link with a fact.

`<repo>/example/react-dev/markdown-map.md` has the rule and how a later site maps alerts and `<details>` to react.dev boxes.

## Refresh after a release

1. For each page in `docs/site/reference/`, read `sources` and `updated` from the frontmatter. `updated` is a commit id. It is a version only when a tag of that name exists in the target project.
2. Run `git diff --name-only <updated>..HEAD -- <the path entries of sources>` in the target project. A page with output is stale. For a `help: <command>` entry, use the path of the script that the command runs.
3. Read the help output and the sources again. Rewrite only the stale pages. Set `updated` to the new commit.
4. Add a page for each new item, add it to `docs/site/sidebar.yaml` under `Reference`, and update the map page. Mark a removed item with `> [!CAUTION]` on the map page.
5. Run the MDX check of step 7 of "Write the pages" on `docs/site/`.
6. Give the user the list of rewritten, new and unchanged pages.

## Report

Give the user the path of each page, the sources that it uses, each "Not verified:" item and the last line of the MDX check (or that the check did not run).
