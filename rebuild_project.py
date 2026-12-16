#!/usr/bin/env python3
"""Rebuild an Emergent project from the export made by export-emergent.js.

Usage:
    python rebuild_project.py emergent-completo.txt [output_folder]

It replays the agent's actions in the order they happened:
  - create_file     -> writes the file with its exact content;
  - search_replace  -> applies the edit to the already rebuilt file;
  - execute_bash    -> if the command writes a file with "cat > /app/... <<'EOF'",
                       that file is recreated too.

What it cannot do (it lists these at the end):
  - bash commands that change files in other ways (sed -i, python rewriting a file,
    mv, cp, git, pip/yarn...). They are listed so you can review them by hand.
  - files that come from Emergent's starting template and were never created by the
    agent: edits to them cannot be applied because the original text is not in the export.
"""
import json
import re
import sys
from pathlib import Path

ACTION = re.compile(r"^Action: (\w+)\((\{.*\})\)\s*$", re.M)
HEREDOC = re.compile(r"cat\s*>\s*(/app/\S+)\s*<<\s*['\"]?(\w+)['\"]?\n(.*?)\n\2(?:\s|$)", re.S)
MODIFIES = re.compile(r"\bsed\s+-i|\bmv\b|\bcp\b|\brm\b|open\([^)]*['\"][wa]b?['\"]|\btee\b|>\s*/app/|>>\s*/app/|\bgit\b")


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    src = Path(sys.argv[1])
    dest = Path(sys.argv[2] if len(sys.argv) > 2 else "project")
    text = src.read_text(encoding="utf-8")

    def target(p: str) -> Path:
        return dest / p.lstrip("/")

    created = edited = heredocs = 0
    warnings, manual = [], []

    for m in ACTION.finditer(text):
        name, raw = m.group(1), m.group(2)
        try:
            args = json.loads(raw)
        except json.JSONDecodeError:
            warnings.append(f"invalid JSON in {name}")
            continue

        if name == "create_file":
            out = target(args["path"])
            out.parent.mkdir(parents=True, exist_ok=True)
            out.write_text(args["file_text"], encoding="utf-8")
            created += 1

        elif name == "search_replace":
            out = target(args["path"])
            if not out.exists():
                warnings.append(f"search_replace: {args['path']} is not in the export (template file?)")
                continue
            s = out.read_text(encoding="utf-8")
            n = s.count(args["old_str"])
            if n == 0:
                warnings.append(f"search_replace: text not found in {args['path']}")
                continue
            if n > 1:
                warnings.append(f"search_replace: {n} matches in {args['path']}, replaced the first")
            out.write_text(s.replace(args["old_str"], args["new_str"], 1), encoding="utf-8")
            edited += 1

        elif name == "execute_bash":
            cmd = args.get("command", "")
            for h in HEREDOC.finditer(cmd):
                out = target(h.group(1))
                out.parent.mkdir(parents=True, exist_ok=True)
                out.write_text(h.group(3) + "\n", encoding="utf-8")
                heredocs += 1
            if MODIFIES.search(cmd) and not HEREDOC.search(cmd):
                manual.append(cmd.strip().replace("\n", " ")[:160])

    print(f"Files created from create_file: {created}")
    print(f"Edits applied (search_replace): {edited}")
    print(f"Files written by bash heredoc: {heredocs}")
    print(f"Output folder: {dest.resolve()}")
    if warnings:
        print("\nWarnings:")
        for w in warnings:
            print("  -", w)
    if manual:
        print(f"\n{len(manual)} bash commands may have touched files or installed things "
              f"(review by hand, not applied):")
        for c in manual:
            print("  $", c)


if __name__ == "__main__":
    main()
