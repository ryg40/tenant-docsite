#!/bin/sh
# Secret scan of tenant-docsite with the Betterleaks binary 1.9.0. It never prints a secret value (--redact).
# Usage: scripts/secret-scan.sh staged | tree | range <git log options>
# Environment: BETTERLEAKS_BIN is the name or path of the Betterleaks binary (default betterleaks).
# Exit 0: no finding. 1: a finding. 2: the scan did not run.
set -u
root=$(git rev-parse --show-toplevel) || exit 2
config="$root/.gitleaks.toml"
BETTERLEAKS_VERSION=1.9.0
BETTERLEAKS_BIN=${BETTERLEAKS_BIN:-betterleaks}

check_scanner() { # the Betterleaks binary must exist and have the pinned version
  command -v "$BETTERLEAKS_BIN" >/dev/null 2>&1 || {
    echo "secret-scan: no Betterleaks binary $BETTERLEAKS_BIN; install Betterleaks $BETTERLEAKS_VERSION or set BETTERLEAKS_BIN" >&2
    exit 2
  }
  v=$("$BETTERLEAKS_BIN" version 2>/dev/null || true)
  [ "${v#v}" = "$BETTERLEAKS_VERSION" ] || {
    echo "secret-scan: Betterleaks binary is ${v:-unknown}, need $BETTERLEAKS_VERSION" >&2
    exit 2
  }
}

run() { # Betterleaks arguments
  "$BETTERLEAKS_BIN" "$@" --config "$config" --redact=100 --no-banner --exit-code 1 \
    --max-decode-depth 5 --max-archive-depth 3
}

case "${1:-}" in
  staged) check_scanner; run git "$root" --staged ;;
  range) [ -n "${2:-}" ] || { echo "secret-scan: range needs git log options" >&2; exit 2; }
         check_scanner; run git "$root" --log-opts="$2" ;;
  tree)
    check_scanner
    # Exactly the files that Git can track, copied into a new directory. GNU tar and BSD tar both
    # read a list of names with --null -T; each step has its own exit code, as sh has no pipefail.
    view=$(mktemp -d) || exit 2
    trap 'rm -r "$view"' EXIT
    mkdir "$view/files" || exit 2
    (cd "$root" && git ls-files -z -co --exclude-standard > "$view/list") || exit 2
    (cd "$root" && tar --null -T "$view/list" -cf "$view/files.tar") || exit 2
    tar -xf "$view/files.tar" -C "$view/files" || exit 2
    run dir "$view/files" ;;
  *) sed -n '2,5p' "$0"; exit 2 ;;
esac
