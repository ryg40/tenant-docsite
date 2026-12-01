# MDX components to plain Markdown

The skills use GitHub alerts for callouts, `<details>` for a deep dive, a hint and a solution, `sidebar.yaml` for the order.
Not verified: Forgejo renders the GitHub alerts. Another renderer shows a plain blockquote, which is still readable.

## The MDX-safe rule

A page is a `.md` file in GitHub Markdown, and it also compiles as MDX 3 with GFM and frontmatter.
A react.dev-style site then renders the page with no change to the Markdown.

- In prose and in headings, put `<`, `>`, `{` and `}` inside a code span. MDX reads a bare `<x>` as a JSX tag and a bare `{x}` as an expression.
- Code blocks and code spans can hold any character.
- Use no HTML comment (`<!-- -->`). MDX does not accept it.
- Keep the GitHub alerts (`> [!NOTE]`, `> [!WARNING]`, `> [!CAUTION]`) and `<details>` with `<summary>`.
- Put a blank line after `<summary>...</summary>` and before `</details>`, so that the content inside `<details>` stays Markdown.
- A template placeholder is `[text in square brackets]`. MDX and GitHub show it as text. Replace each one with a fact.
- `scripts/mdx-check.mjs` in this repository proves the rule: `node scripts/mdx-check.mjs <folder>`.

## How a later site maps the parts

The site turns the plain parts into react.dev boxes. The page does not change.

| Plain Markdown | react.dev box |
| --- | --- |
| `> [!NOTE]` | Note |
| `> [!WARNING]` | Pitfall |
| `> [!CAUTION]` | Deprecated |
| `<details>` with `<summary>Deep dive: ...</summary>` | Deep Dive |
| `<details>` with `<summary>Hint</summary>` or `<summary>Solution</summary>` | Hint or Solution inside Challenges |

## Table from react.dev MDX

| react.dev MDX | Role | Plain Markdown |
| --- | --- | --- |
| `<Intro>` | Lead paragraph | The first paragraph under the H1 |
| `<YouWillLearn>` | Outcomes | `**You will learn:**` and a bullet list |
| `<YouWillLearn isChapter>` | Chapter contents | `## In this chapter` and a list of links |
| `<InlineToc />` | Page contents | `**Contents:**` and links to the `##` headings |
| `<Note>`, `<RSC>`, `<Canary>` | Side fact, status | `> [!NOTE]` |
| `<Pitfall>` | A common mistake | `> [!WARNING]` |
| `<Deprecated>` | Removed or renamed | `> [!CAUTION]` |
| `<DeepDive>` | Optional detail | `<details><summary>Deep dive: <question></summary> ... </details>` |
| `<Recap>` | Summary | `## Recap` and bullets |
| `<Challenges>` | Exercises | `## Try it` and `### Challenge N: <task>` (optional: only when the reader can check the answer on the page) |
| `<Hint>`, `<Solution>` | Reveal on click | `<details><summary>Hint</summary>`, `<details><summary>Solution</summary>` |
| `<LearnMore>` | Link card | `**Learn more:** Read [X](x.md) to learn ...` |
| `<Recipes>` | Tabbed examples | `### Examples: <title>` and `#### Example N: <name>` |
| `<Sandpack>` | Live code | The file name in inline code above one fenced block for each file, then an `Output` block |
| `<TerminalBlock>` | Shell command | A fenced `sh` block |
| `<ConsoleBlock>` | Error output | A fenced `text` block after "You see this error:" |
| `<Diagram>`, `<Illustration>` | Picture | An image link with alt text, or a short list |
| `{/*anchor*/}`, line highlights, `<CodeStep>` | IDs, highlights | Drop. Name the line in the sentence after the block |
| Sidebar JSON, Previous and Next cards | Order | `sidebar.yaml`, and a `## Next` line at the foot of a Learn page |
| `// 🔴 Avoid`, `// ✅ Good` | Code markers | `# Avoid: ...` and `# Good: ...` (no emoji) |

The blog parts (`<Intro>`, `<BlogCard>`, the byline, heading ids) are in [blog-types.md](blog-types.md).

## Alert form

```markdown
> [!WARNING]
> **Run `build`, not `deliver`.** `deliver` skips the look.
```

## Details form

```markdown
<details>
<summary>Deep dive: Why does the page keep the same bytes?</summary>

The answer, in plain paragraphs. Leave a blank line after `<summary>`.

</details>
```
