# tenant-docsite

This repository holds three agent skills. Each skill writes human docs for the end users of a project, in plain Markdown.
The pages follow the structure of the react.dev docs.

| Skill | Writes | Model on react.dev |
| --- | --- | --- |
| `docsite-runbook-quick` | Guides and runbooks: quick start, install, lessons, tasks, upgrade, troubleshooting | The Learn section |
| `docsite-techdocs-quick` | The map of the surface and one page for each command, config key, endpoint, environment variable or skill | The Reference section |
| `docsite-blog-quick` | Blog posts: release, upgrade guide, progress update, announcement, and the blog index | The Blog |

The skills write into `docs/site/` of the target project: `learn/`, `reference/`, `blog/`, `index.md` and `sidebar.yaml`.
They do not change the `.okf/` bundle of the target project.

## Content

| Path | Content |
| --- | --- |
| `skills/docsite-runbook-quick/` | The Learn-style skill and its templates |
| `skills/docsite-techdocs-quick/` | The Reference-style skill and its templates |
| `skills/docsite-blog-quick/` | The Blog-style skill and its templates |
| `example/react-dev/` | The stored example: the structure of react.dev, condensed, with credits |
| `install.sh` | Links each skill into the skill folders of Claude Code and Pi |
| `site/` | The docs site: a Next.js app that shows the `docs/site/` folder of each project. See [site/README.md](site/README.md) |
| `docs/site/blog/` | The blog of this repository, written with `docsite-blog-quick` |

## Link the skills

The skills check their pages with a script that needs Node and its packages. Install the packages one time:

```sh
npm ci
```

Start Claude Code or Pi one time before you link, so that its folder exists. Run the script from the main checkout. A link to a worktree breaks when the worktree goes.

```sh
./install.sh
```

The script links each skill into `~/.claude/skills/` when `~/.claude` exists, and into the `skills/` folder of the Pi agent directory when that directory exists.
The Pi agent directory is `$PI_CODING_AGENT_DIR` when the variable is set, else `~/.pi/agent`.
It replaces a link. It reports a target that is not a link and keeps it. When neither folder exists, it links nothing and exits 1.
It does not start the site: see [site/README.md](site/README.md).

## Run a skill

Open an agent session in the target project and name the skill, for example:

```text
Use docsite-runbook-quick: write the quick start, the install page and the troubleshoot page.
Use docsite-techdocs-quick: write the reference map and the page of the main command.
Use docsite-blog-quick: write a release post for the last tag.
```

After a release, ask for a refresh: "Refresh the docs site with docsite-techdocs-quick". The skill rewrites only the pages whose sources changed.

## License

This repository is under the [MIT License](LICENSE).
The license does not cover the names and the logos of other products, for example the logos in `site/logos/`. They belong to their owners.

The stored example copies the structure of the react.dev docs, not their text, except short quotes that name their source. The react.dev docs text is under CC BY 4.0. See `example/react-dev/CREDITS.md`.
