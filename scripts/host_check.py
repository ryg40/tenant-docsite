#!/usr/bin/env python3
"""Host-value check of the staged files of this repository.

Usage: host_check.py
  It reads the staged bytes of each file that the next commit adds or changes, not the working tree.
  It looks for generic host patterns, and for each line of the local deny list .local/host-values.deny
  (one literal text per line, any case; # starts a comment).
It prints the place and the rule of a finding, never the text.
Exit 0: ok. 1: a finding. 2: wrong use.
"""
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(subprocess.run(["git", "rev-parse", "--show-toplevel"], capture_output=True, text=True,
                           check=True).stdout.strip())
# Each pattern holds a character class, so that this file does not match its own patterns.
GENERIC = {
    "home directory": r"(/roo[t]/|/hom[e]/[A-Za-z0-9._-]+/|/User[s]/[A-Za-z0-9._-]+/)",
    "host stack path": r"/op[t]/stacks/",
    "private IPv4 address": r"\b(10\.\d{1,3}\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3}"
                            r"|172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3})\b",
}


def staged():
    """Each file that the next commit adds or changes, with its staged bytes."""
    names = subprocess.run(["git", "diff", "--cached", "--name-only", "-z", "--diff-filter=ACMR"], cwd=ROOT,
                           capture_output=True, check=True).stdout.decode().split("\0")
    for name in filter(None, names):
        blob = subprocess.run(["git", "cat-file", "blob", f":{name}"], cwd=ROOT, capture_output=True)
        if blob.returncode == 0:
            yield name, blob.stdout


def main(argv):
    if argv:
        print(__doc__.strip(), file=sys.stderr)
        return 2
    rules = [(name, re.compile(pattern)) for name, pattern in GENERIC.items()]
    deny = ROOT / ".local" / "host-values.deny"
    if deny.is_file():
        for number, line in enumerate(deny.read_text(encoding="utf-8").splitlines(), 1):
            if line.strip() and not line.lstrip().startswith("#"):
                rules.append((f"local deny list line {number}", re.compile(re.escape(line.strip()), re.I)))
    bad = 0
    for name, data in staged():
        try:
            lines = data.decode("utf-8").splitlines()
        except UnicodeDecodeError:
            continue
        for number, line in enumerate(lines, 1):
            for rule, pattern in rules:
                if pattern.search(line):
                    print(f"{name}:{number}: {rule}")
                    bad += 1
    print(f"hosts (staged): {bad} finding(s), {'with' if deny.is_file() else 'without'} a local deny list")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
