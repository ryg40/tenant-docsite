# react.dev: Learn page types

Condensed from the react.dev source (see [CREDITS.md](CREDITS.md)). Sizes are `wc -w` of the MDX, code included.
The templates of `skills/docsite-runbook-quick/templates/` are the plain-Markdown form of these skeletons.

## Overview

| Page type | Example on react.dev | Purpose | Size | Our template |
| --- | --- | --- | --- | --- |
| Section landing | `/learn/installation`, `/learn/setup` | Route the reader to child pages | 140-320 words | `landing.md` |
| Quick start | `/learn` | The daily basics in one tour | about 2200 words | `quick-start.md` |
| Install guide | `/learn/react-compiler/installation` | Prerequisites, install, configure, verify | 900-1700 words | `install.md` |
| Topic guide | `/learn/typescript` | One recipe for each everyday task | 1300-2500 words | `task-guide.md` |
| Adoption guide | `/learn/react-compiler/incremental-adoption` | Why, approaches, steps for each approach | about 900 words | `upgrade.md` |
| Debugging guide | `/learn/react-compiler/debugging` | Tell failures apart and fix them | about 650 words | `troubleshoot.md` |
| Chapter overview | `/learn/describing-the-ui` | A teaser and a link for each lesson | 1900-3100 words | `chapter.md` |
| Lesson | `/learn/your-first-component` | Teach one concept with tasks | 1700-9000 words | `lesson.md` |
| Anti-pattern guide | `/learn/you-might-not-need-an-effect` | Avoid and Good pairs, case by case | about 8200 words | (lesson variant) |
| Tutorial | `/learn/tutorial-tic-tac-toe` | Build one finished thing | about 11800 words | out of scope |
| Method guide | `/learn/thinking-in-react` | A way of thinking in `Step N` sections | about 3000 words | out of scope |

For our pages, aim at a third of these sizes. The react.dev sizes include live examples that we do not have.

## Skeletons

### Section landing

1. Intro: 1-3 sentences, often "If you want to ...".
2. One `##` for each child page: one or two sentences and a link.
3. `## Next steps`: one link to the first child page. Keep it only when one page is the clear first step. Drop it when the reader picks from parallel pages.

### Quick start

1. Intro: what share of daily use the page covers.
2. **You will learn:** bullets "How to ...".
3. About 10 `##` concept sections: one short paragraph, one code block, one sentence after it.
4. `## Next steps`: one link.

### Install guide

1. Intro.
2. **You will learn:**
3. `## Prerequisites`.
4. `## Install`: one command.
5. `## Configure`: one `###` for each choice.
6. `## Verify your setup`: what the reader sees when it works.
7. `## Troubleshooting`: short, with a link to the debugging page.
8. `## Next steps`.

### Topic guide

1. Intro. 2. **You will learn:** 3. One `###` recipe for each task: one explanation and one code block. 4. Further reading (optional).

### Adoption guide

1. Intro. 2. **You will learn:** 3. `## Why ...`. 4. `## Approaches` (a list). 5. One `##` for each approach. 6. `## Troubleshooting`. 7. `## Next steps`.

### Debugging guide

1. Intro. 2. **You will learn:** 3. The failure classes. 4. Common causes (a list). 5. A workflow for each symptom (numbered steps, bold lead words). 6. What to put in a bug report (numbered). 7. `## Next steps`.

Short quote from `/learn/react-compiler/debugging`:

```text
1. **Verify it's not a Rules of React violation** - Check with ESLint
2. **Create a minimal reproduction** - Isolate the issue in a small example
```

### Chapter overview

1. Intro: 2-4 sentences that end with "In this chapter, you will learn ...".
2. `## In this chapter`: links "How to ..." in reading order.
3. One `##` teaser for each lesson: 1-3 paragraphs, one example, a **Learn more** link.
4. `## What's next?`: the first lesson, and the next chapter for readers who know the topic.

No Recap and no challenges in an overview.

### Lesson (concept page with tasks)

1. Intro: 1-3 sentences. The key term is in *italics* and defined in the same sentence.
2. **You will learn:** 3-7 noun-clause bullets, no links.
3. A problem first, or the smallest working case.
4. `### Step N: <action>` sections.
5. Variants and edge cases after the main case.
6. Callouts: Pitfall (0-3), Note (0-2), Deep dive (0-4).
7. `## Recap`: 4-8 bullets, one fact each, in body order.
8. `## Try it` (optional): 2-5 challenges, each with a hint and a solution in `<details>`. Keep it only when the reader can check the answer on the page, for example a choice question or a shown output.

Order of growth: a small or broken case, the fix step by step, the general rule, then the edge cases.

### Anti-pattern guide (lesson variant)

For each `###` case: a scenario sentence ("Suppose ..."), the `Avoid:` code, why it is bad, the `Good:` code, then the general rule in **bold**.

## Plain-Markdown template (one example: install guide)

````markdown
---
title: "Install [tool]"
kind: install
sources: [README.md]
updated: "[commit]"
---

# Install [tool]

[One to three sentences: what this page gets you to.]

**You will learn:**

- How to install [tool]
- How to check that [tool] works

## Prerequisites

- [tool and version]

## Install

Run this command in the root of the project:

```sh
[command]
```

The command [what it does].

## Verify your setup

[What you see when it works.]

## Next steps

- [[Quick start]](index.md)
````

## Voice of Learn

- Second person, present tense, short sentences.
- A new term in *italics*, defined in the same sentence.
- The key rule of a paragraph in **bold**.
- One lead-in sentence before each code block, and one sentence after it.
- Headings in sentence case. Statements, questions or `Step N:` imperatives.
- Link back to earlier pages and to Reference at the first mention of an item.
