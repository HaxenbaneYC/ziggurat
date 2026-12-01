#!/usr/bin/env python3
"""Rename the app everywhere in one go.

    python3 scripts/rename.py "Goldstair"

Replaces the current name (and its lower-case form) in every tracked text file,
renames ziggurat.py and widget/Ziggurat.js to match, and updates app.name in the config.
Review with `git diff` afterwards. The logo is a shape, so it needs no change.
"""
import json, os, re, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def main():
    if len(sys.argv) != 2 or not re.fullmatch(r"[A-Za-z][A-Za-z0-9 ]{1,30}", sys.argv[1]):
        sys.exit('Usage: python3 scripts/rename.py "NewName"  (letters, digits, spaces)')
    new = sys.argv[1].strip()
    old = json.load(open(os.path.join(ROOT, "config.example.json"), encoding="utf-8"))["app"]["name"]
    if new == old:
        sys.exit("Already called %s" % old)
    slug_old, slug_new = old.lower().replace(" ", "-"), new.lower().replace(" ", "-")
    file_old, file_new = old.replace(" ", ""), new.replace(" ", "")
    files = subprocess.run(["git", "ls-files", "-co", "--exclude-standard"], cwd=ROOT, capture_output=True, text=True).stdout.split()
    changed = 0
    for f in files:
        p = os.path.join(ROOT, f)
        if not os.path.isfile(p) or f.endswith((".png", ".jpg", ".ico")):
            continue
        try:
            t = open(p, encoding="utf-8").read()
        except UnicodeDecodeError:
            continue
        n = t.replace(old, new).replace(file_old, file_new).replace(slug_old, slug_new).replace(old.lower(), new.lower().replace(" ", ""))
        if n != t:
            open(p, "w", encoding="utf-8").write(n)
            changed += 1
    for a, b in (("%s.py" % slug_old, "%s.py" % slug_new), ("widget/%s.js" % file_old, "widget/%s.js" % file_new)):
        if os.path.exists(os.path.join(ROOT, a)):
            os.rename(os.path.join(ROOT, a), os.path.join(ROOT, b))
    print("Renamed %s -> %s in %d files. Rebuild with: python3 %s.py --demo" % (old, new, changed, slug_new))
    print("Then regenerate the screenshots and docs/social-preview.png, which still show the old name.")


if __name__ == "__main__":
    main()
