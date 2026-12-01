---
title: "[Project] [tag, or: at [commit]]"
author: "[Author, or: The [project] team]"
date: [YYYY/MM/DD]
description: "[Project] [tag or commit] is out. In this post, we give an overview of what it adds and how to upgrade."
kind: release
sources: ["git: log --oneline [previous]..[commit]", "[changelog path]", "[repo path]"]
updated: "[commit or tag]"
---

# [Project] [tag, or: at [commit]]

[Month D, YYYY] by [Author, or: The [project] team]

---

[Project] [tag, or: at commit [commit] on branch [branch]] is out. [One sentence: the main news of the release.]

[Optional: In the [upgrade guide]([YYYY/MM/DD/slug].md), we give the steps to upgrade.] In this post, we give an overview of what is new.

- [What's new](#whats-new-in-project-tag)
- [Improvements](#improvements)
- [Optional: How to upgrade](#how-to-upgrade)
- [Changelog](#changelog)

---

## What's new in [project] [tag]

### [Feature name]

[The problem that the feature solves. What the reader can do now.]

For more information, see [the docs of [feature]]([path of the doc]).

### [Feature name]

[Description.]

---

## Improvements

- [Improvement, one sentence.]
- [Improvement, one sentence.]

---

## [Optional: How to upgrade]

[One paragraph: the command or the steps, or a link to the upgrade guide. For a first release, drop this section and its contents entry, and put the install steps under a `## Getting started` section in its place.]

---

## Changelog

- [Add | Fix | Remove | Change] [thing]. ([#[issue]] or [commit])
- [Verb] [thing]. ([#[issue]] or [commit])

---

*[Optional: Thanks to [names] for their work on this release.]*
