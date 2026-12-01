---
title: "[format name]"
kind: format
sources: ["[schema, loader or writer path]", "[example file]"]
updated: "[commit or version]"
---

# `[format name]`

`[format name]` is a [JSON, YAML or other] file that [what it holds]. [Which command reads or writes it.]

```[lang]
[a small complete example file]
```

**Contents:** [Reference](#reference) · [Usage](#usage) · [Troubleshooting](#troubleshooting)

## Reference

[One sentence: the top-level shape, for example "The file is one JSON object with these fields."]

### `[field]`

- **Type:** [type]. [Allowed values, when the source names them.]
- **Required:** [yes or no].
- **Default:** `[default]`. [Or: "None."]
- **Meaning:** [What the field controls, in one or two sentences.]

### `[parent].[child]`

- **Type:** [type].
- **Required:** [yes or no].
- **Default:** `[default]`.
- **Meaning:** [What the field controls.]

[One `###` for each field, in the order of the example. Name a nested field with its full path.]

## Usage

### [Writing a file for goal A, in gerund form]

[Lead-in sentence that ends with a colon:]

```[lang]
[example file]
```

[One sentence: the result.]

## Troubleshooting

### "[validation error, quoted]"

[Cause. Fix.]
