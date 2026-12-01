# Agent instructions

Rules for an agent in this repository. Read [README.md](README.md) first.

1. This repository is a published snapshot. The development repository is private, and each release replaces the files here.
2. A push needs the word of the owner.
3. The issue tracker of the development repository is private. Write no issue number into a tracked file or a commit message.
4. No host name and no absolute path of a host in a tracked file. Write `~/` or a path relative to the repository.
5. Write in Simplified English: one idea per sentence, active voice, present tense. Write "Not verified:" before a fact that no check proved.
6. Test only what is necessary. This repository has no test suite. Check a change by hand: frontmatter fields and links.
7. The `.local/` folder holds session files. It is not tracked.
8. Keep secrets out of Git: `.gitignore` lists `.env`, `data/`, `secrets/` and key files. The hooks in `.githooks/` scan the staged bytes and the pushed range (`scripts/secret-scan.sh`), and check staged files for host values (`scripts/host_check.py`). Turn them on once in a clone: `git config core.hooksPath .githooks`.
