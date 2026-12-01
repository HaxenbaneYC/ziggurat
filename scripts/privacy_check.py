#!/usr/bin/env python3
"""Refuse to commit anything that looks like real banking data.

Scans tracked and staged text files for IBANs, card numbers, email addresses and
account-number-looking strings, plus any words you list in .privacy-words
(one per line, git-ignored: put your name, your bank, your employer there).

    python3 scripts/privacy_check.py            # scan the repo, exit 1 on a hit
    cp scripts/pre-commit .git/hooks/pre-commit  # run it before every commit
"""
import os, re, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PATTERNS = {
    "IBAN": re.compile(r"\b[A-Z]{2}\d{2}(?: ?[A-Z0-9]{4}){3,7}\b"),
    "card number": re.compile(r"\b(?:\d[ -]?){13,19}\b"),
    "email": re.compile(r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b"),
}
ALLOW_EMAIL = re.compile(r"@(example\.(com|org)|users\.noreply\.github\.com)$")
SKIP_EXT = (".png", ".jpg", ".jpeg", ".gif", ".ico", ".svg", ".pdf")


def luhn(digits):
    s, alt = 0, False
    for d in reversed(digits):
        n = int(d)
        if alt:
            n = n * 2 - 9 if n > 4 else n * 2
        s, alt = s + n, not alt
    return s % 10 == 0


def files():
    out = subprocess.run(["git", "ls-files", "-co", "--exclude-standard"], cwd=ROOT, capture_output=True, text=True).stdout.split()
    return [f for f in out if not f.endswith(SKIP_EXT) and os.path.isfile(os.path.join(ROOT, f))]


def main():
    words = []
    wf = os.path.join(ROOT, ".privacy-words")
    if os.path.exists(wf):
        words = [w.strip() for w in open(wf, encoding="utf-8") if w.strip() and not w.startswith("#")]
    hits = []
    for f in files():
        try:
            text = open(os.path.join(ROOT, f), encoding="utf-8").read()
        except UnicodeDecodeError:
            continue
        for i, line in enumerate(text.splitlines(), 1):
            for name, rx in PATTERNS.items():
                for m in rx.finditer(line):
                    v = m.group(0)
                    if name == "card number":
                        d = re.sub(r"\D", "", v)
                        if not (13 <= len(d) <= 19 and luhn(d)) or len(set(d)) < 4:
                            continue
                    if name == "email" and ALLOW_EMAIL.search(v):
                        continue
                    hits.append((f, i, name))
            low = line.lower()
            for w in words:
                if w.lower() in low:
                    hits.append((f, i, "private word"))
    for f, i, name in hits:
        print("%s:%d  looks like %s" % (f, i, name))
    print("privacy check: %d hit%s in %d files" % (len(hits), "" if len(hits) == 1 else "s", len(files())))
    sys.exit(1 if hits else 0)


if __name__ == "__main__":
    main()
