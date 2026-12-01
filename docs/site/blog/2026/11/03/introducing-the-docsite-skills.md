---
title: "Introducing the docsite skills"
author: The tenant-docsite team
date: 2026/11/03
description: Today we announce the docsite skills, agent skills that write docs for people in plain Markdown. In this post, we explain what they are and how to install and run them.
kind: announcement
sources: ["README.md", "AGENTS.md", "install.sh", "scripts/mdx-check.mjs", "example/react-dev/CREDITS.md", "git: log --oneline d151064..1e6d7e1"]
updated: "1e6d7e1"
---

# Introducing the docsite skills

November 3, 2026 by The tenant-docsite team

---

Today we announce the docsite skills. An agent session can now write the end-user docs of a project in plain Markdown, in the structure of the react.dev docs.

---

## tl;dr

- Three agent skills write guides, reference pages and blog posts. The `README.md` file of the repository lists them.
- One script, `install.sh`, links the skills into the skill folders of Claude Code and Pi.
- Each page is GitHub Markdown that also compiles as MDX. `scripts/mdx-check.mjs` checks it.

## What are the docsite skills?

A *skill* is a folder with a `SKILL.md` file that tells an agent how to do one job. This repository holds three of them:

| Skill | Writes | Model on react.dev |
| --- | --- | --- |
| `docsite-runbook-quick` | Guides: quick start, install, lessons, tasks, upgrade, troubleshooting | The Learn section |
| `docsite-techdocs-quick` | The map of the surface and one page for each command, config key, endpoint, environment variable or skill | The Reference section |
| `docsite-blog-quick` | Blog posts: release, upgrade guide, progress update, announcement | The Blog |

The skills write into `docs/site/` of the target project. They do not change the `.okf/` bundle of the target project.

## Why we built this

The README states the goal: human docs for the end users of a project. The react.dev docs give the model: page types, a section order and a reading order.
The folder `example/react-dev/` stores that structure in condensed form. It copies the structure, not the text. The react.dev docs text is under CC BY 4.0.

Each page is a plain `.md` file, so that a reader can read it on the Git host. Each page also compiles as MDX, so that a later react.dev-style site can render it with no change.

## Getting started

Clone the repository, then install the packages of the MDX check in the clone:

```sh
npm ci
```

Run the link script from the main checkout. A link to a worktree breaks when the worktree goes.

```sh
./install.sh
```

The script links each skill into `~/.claude/skills/` when `~/.claude` exists. It also links each skill into the `skills/` folder of the Pi agent directory when that directory exists: `$PI_CODING_AGENT_DIR`, else `~/.pi/agent`.

Open an agent session in the target project and name the skill:

```text
Use docsite-runbook-quick: write the quick start, the install page and the troubleshoot page.
Use docsite-techdocs-quick: write the reference map and the page of the main command.
Use docsite-blog-quick: write a release post for the last tag.
```

Each skill ends with the MDX check on the new pages:

```sh
node scripts/mdx-check.mjs <target project>/docs/site
```

The check prints one line for each page that fails, and exits 0 when each page compiles.

## What's next

No source gives a plan for a docs site that renders these pages. The skills keep the pages ready for one.
