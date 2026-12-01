#!/bin/sh
# Link each skill of this repository into the skill folders of Claude Code and Pi.
# Run it from the main checkout: a link to a worktree breaks when the worktree goes.
# It replaces a link. It reports a target that is not a link and keeps it.
set -eu

repo=$(cd "$(dirname "$0")" && pwd -P)
status=0

link_into() {
    dest=$1
    mkdir -p "$dest"
    for skill in "$repo"/skills/*/; do
        name=$(basename "$skill")
        target="$dest/$name"
        if [ -L "$target" ]; then
            ln -sfn "$repo/skills/$name" "$target"
            echo "linked:  $target -> $repo/skills/$name"
        elif [ -e "$target" ]; then
            echo "kept:    $target is not a link; move it away, then run this script again" >&2
            status=1
        else
            ln -s "$repo/skills/$name" "$target"
            echo "linked:  $target -> $repo/skills/$name"
        fi
    done
}

# Pi reads its skills from PI_CODING_AGENT_DIR when it is set, else from ~/.pi/agent.
pi_dir=${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}
found=0
if [ -d "$HOME/.claude" ]; then link_into "$HOME/.claude/skills"; found=1; fi
if [ -d "$pi_dir" ]; then link_into "$pi_dir/skills"; found=1; fi
if [ "$found" -eq 0 ]; then
    echo "no ~/.claude and no $pi_dir: nothing to link" >&2
    exit 1
fi
exit "$status"
