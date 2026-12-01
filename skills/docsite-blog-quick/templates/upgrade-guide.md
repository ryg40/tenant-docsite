---
title: "[Project] [tag] Upgrade Guide"
author: "[Author, or: The [project] team]"
date: [YYYY/MM/DD]
description: "[Project] [tag] has [N] breaking changes. In this post, we give the steps to upgrade."
kind: upgrade-guide
sources: ["git: log --oneline [previous]..[commit]", "[changelog path]", "[repo path]"]
updated: "[commit or tag]"
---

# [Project] [tag] Upgrade Guide

[Month D, YYYY] by [Author, or: The [project] team]

---

[One to three sentences: what the release changes, who must act, and what this guide covers.]

> [!NOTE]
> **[Optional: Upgrade to [stepping-stone release] first.]** [One sentence: what it warns about.]

In this post, we give the steps to upgrade:

- [Installing](#installing)
- [Breaking changes](#breaking-changes)
- [New deprecations](#new-deprecations)

---

## Installing

Run this command to install [tag]:

```sh
[install command]
```

## Breaking changes

### Removed: `[name]`

[Since when it was deprecated, and what replaces it.]

```text
# Before
[old form]

# After
[new form]
```

## New deprecations

### Deprecated: `[name]`

[What to use instead. When the removal comes, only when a source says it.]

## [Optional: Notable changes]

### [Change]

[Description.]

---

*[Optional: Thanks to [names] for reviewing this post.]*
