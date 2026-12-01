# react.dev: Reference page types

Condensed from the react.dev source (see [CREDITS.md](CREDITS.md)).
The templates of `skills/docsite-techdocs-quick/templates/` are the plain-Markdown form of these skeletons.

## Three levels

| Level | react.dev example | Skeleton | Size |
| --- | --- | --- | --- |
| Section header | `react@19.3` in the sidebar | A name and a version | - |
| Overview or category index | `/reference/react`, `/reference/react/hooks` | Intro; one `##` per group with a framing sentence; bullets "`name` lets you ..." | 120-740 words |
| Item page | `/reference/react/useState` | Intro and signature; Contents; Reference; Usage; Troubleshooting | 770-10300 words |

## Item page (the standard skeleton)

1. Intro: one sentence "`X` is a [kind] that lets you ...", then a one-line signature block.
2. Contents: links to the `##` sections.
3. `## Reference`
   - `### name(params)`: one for each callable or overload.
   - One call sentence, a short code block, "See more examples below".
   - `#### Parameters`: one bullet "`name`: ..." each. Type first. **optional** marked. Or the sentence "`X` does not take any parameters."
   - `#### Returns`.
   - `#### Caveats`: limits, the hard part in **bold**.
4. `## Usage`: one `###` for each use case. The heading is a task in gerund form ("Adding state to a component").
5. `## Troubleshooting` (optional): headings quote the error or the symptom in the voice of the reader ("I'm getting an error: ...").

A variant drops a section. It does not leave a section empty.

Short quote from `/reference/react/useState`:

```text
#### Parameters
* `initialState`: The value you want the state to be initially. ...
#### Returns
`useState` returns an array with exactly two values:
```

## Item-page variants on react.dev

| Variant | Example | Change to the standard skeleton |
| --- | --- | --- |
| Component | `/reference/react-dom/components/input` | `#### Props` replaces Parameters and Returns |
| Server API | `/reference/react-dom/server/renderToPipeableStream` | A Note names the environment; Usage reads as a deployment story |
| Configuration option | `/reference/react-compiler/configuration` | `#### Type`, `#### Default value`, `#### Options` |
| Directive | `/reference/rsc/use-client` | A Note banner; Reference with Caveats only; concept sections |
| Rule | `/reference/rules/rules-of-hooks` | One `##` per imperative rule; a bold rule; Do and Don't bullets |
| Lint rule | `/reference/eslint-plugin-react-hooks/lints/exhaustive-deps` | Rule details; Common violations (Invalid, Valid); Troubleshooting; Options |

## The map page

react.dev has no single page that lists all of a project. The sidebar does that. The nearest pages are the package overviews.
Our map page lists the whole surface of a project on one page:

- one `##` for each surface kind (commands, config, formats, endpoints, variables, skills);
- a table where items have a type or a default;
- bullets "`name` lets you ..." otherwise;
- a version line at the top.

## Mapping to our surfaces

| react.dev part | CLI command | Config key | HTTP endpoint | Env variable | Agent skill |
| --- | --- | --- | --- | --- | --- |
| Intro and signature | synopsis line | file path and a short snippet | `METHOD /path` | `NAME=value` | trigger sentence and invocation |
| Signature heading | one per subcommand | one per key or section | one per method | one per variable | one per mode |
| Parameters | options, arguments | type, default, allowed values | path, query, body, headers | value format, default | inputs |
| Returns | stdout, files, exit codes | effect | status codes, body | effect when set | outputs, files, final message |
| Caveats | side effects, permissions | precedence, reload | limits, auth | precedence | limits, forbidden tools |
| Usage | task recipes | example configs | request and response | scenarios | example prompts |
| Troubleshooting | quoted error | validation error | error status and body | "not taking effect" | failure messages |
| Deprecated | renamed flag | renamed key | old version | old name | old skill name |
| Category index | command list | section list | resource list | variable table | skill catalog |

A data format (for example a JSON source file) uses the config-key variant: one `###` for each field.

## Voice of Reference

- Technical and assertive. State the fact, not the benefit.
- Second person in Usage ("Run `x` in ..."). Third person about the item in the intro ("`x` lets you ...").
- Short sentences in Parameters.
- `Avoid:` and `Good:` (react.dev: "Wrong" and "Correct") in code comments.
- Link to the Learn page for the concept.
