#!/usr/bin/env python3
"""Ziggurat: turn bank CSVs and one config file into a private money dashboard.

    python3 ziggurat.py                 build from data/*.csv (or the demo data if data/ is empty)
    python3 ziggurat.py --demo --open   build the demo and open it in your browser
    python3 ziggurat.py sample          regenerate the synthetic demo data
    python3 ziggurat.py widget          write dist/Ziggurat.js for Scriptable, with your config baked in

Python 3.8+, standard library only. Nothing leaves your machine.
"""
import argparse, csv, datetime as dt, glob, json, os, re, subprocess, sys, webbrowser

__version__ = "1.0.0"
ROOT = os.path.dirname(os.path.abspath(__file__))
TEMPLATE = os.path.join(ROOT, "app", "template.html")
WIDGET = os.path.join(ROOT, "widget", "Ziggurat.js")
MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]


def path(p):
    p = os.path.expanduser(p)
    return p if os.path.isabs(p) else os.path.join(ROOT, p)


def load_config(explicit=None):
    for p in ([explicit] if explicit else ["my.config.json", "config.example.json"]):
        if p and os.path.exists(path(p)):
            cfg = json.load(open(path(p), encoding="utf-8"))
            cfg["_source"] = os.path.basename(p)
            return cfg
    sys.exit("No config found. Copy config.example.json to my.config.json.")


def parse_date(s):
    s = s.strip()
    for f in ("%d/%m/%Y", "%Y-%m-%d", "%d-%m-%Y", "%d.%m.%Y"):
        try:
            return dt.datetime.strptime(s, f).date()
        except ValueError:
            pass
    raise ValueError("Unrecognised date %r (use dd/mm/yyyy or yyyy-mm-dd)" % s)


class Categorizer:
    def __init__(self, cfg):
        self.rules = [(re.compile(p, re.I), c) for p, c in cfg.get("rules", [])]
        self.cats = cfg["categories"]
        self.rename = {k.lower(): v for k, v in cfg.get("rename", {}).items()}

    def __call__(self, raw):
        for rx, cat in self.rules:
            if rx.search(raw):
                return cat if cat in self.cats else "Other"
        return "Other"

    def display(self, raw):
        s = re.sub(r"\s+", " ", raw).strip()
        if s.lower() in self.rename:
            return self.rename[s.lower()]
        s = re.sub(r"\s*#?\d{3,}$", "", s)          # drop trailing store numbers
        if s.isupper() or s.islower():
            s = s.title()
        return s[:32]


def load_statements(files, cat):
    seen, rows = set(), []
    for f in files:
        with open(f, newline="", encoding="utf-8-sig") as fh:
            for r in csv.DictReader(fh):
                amt_s = (r.get("Amount") or "").strip()
                if not amt_s:
                    continue
                d, raw, amt = parse_date(r["Date"]), r["Description"].strip(), float(amt_s)
                key = "%s|%s|%.2f|%s" % (d.isoformat(), raw, amt, (r.get("Ref") or "").strip())
                if key in seen:
                    continue
                seen.add(key)
                bal = (r.get("Balance") or "").strip()
                rows.append({"date": d.isoformat(), "raw": raw, "name": cat.display(raw), "amount": round(amt, 2),
                             "balance": float(bal) if bal else None, "cat": cat(raw), "key": key})
    rows.sort(key=lambda x: x["date"])
    return rows


def load_phone(cfg, after, cat, demo):
    pc = cfg.get("phone", {})
    cands = [os.path.join(ROOT, "sample", "phone_log.csv")] if demo else [path(pc.get("logPath", "")), path(pc.get("fallbackPath", "data/phone_log.csv"))]
    src = next((p for p in cands if p and os.path.isfile(p)), None)
    if not src:
        return [], None
    out = []
    for r in csv.DictReader(open(src, newline="", encoding="utf-8")):
        try:
            d = dt.date.fromisoformat(r["at"][:10])
            amt = float(r["amount"])
        except (KeyError, ValueError):
            continue
        if (after and d <= after) or amt <= 0:
            continue
        merch = (r.get("merchant") or "").strip()
        source = (r.get("source") or "").strip()
        c = "Cash" if source == "cash" else cat(merch) if merch else "Other"
        out.append({"at": r["at"], "amount": amt, "currency": (r.get("currency") or "").strip(), "merchant": cat.display(merch) if merch else "",
                    "source": source, "note": (r.get("note") or "").strip(), "cat": c if c in cfg["categories"] else "Other"})
    return out, src


def build(args):
    cfg = load_config(args.config)
    cat = Categorizer(cfg)
    files = sorted(glob.glob(os.path.join(path(args.data), "*.csv"))) if not args.demo else []
    files = [f for f in files if not os.path.basename(f).startswith("phone_log")]
    demo = args.demo or not files
    if demo:
        sample = os.path.join(ROOT, "sample", "transactions.csv")
        if not os.path.exists(sample):
            subprocess.check_call([sys.executable, os.path.join(ROOT, "scripts", "make_sample_data.py")])
        files = [sample]
    tx = load_statements(files, cat)
    if not tx:
        sys.exit("No transactions found in %s" % ", ".join(files))
    last = dt.date.fromisoformat(tx[-1]["date"])
    phone, phone_src = load_phone(cfg, last, cat, demo)

    ov_path = path(args.overrides)
    overrides = json.load(open(ov_path, encoding="utf-8")) if os.path.exists(ov_path) else {}
    for t in tx:
        c = overrides.get("categories", {}).get(t["key"])
        if c in cfg["categories"]:
            t["cat"] = c

    public_cfg = {k: v for k, v in cfg.items() if not k.startswith("_") and k != "phone"}
    public_cfg["phone"] = {"staleHours": cfg.get("phone", {}).get("staleHours", 36)}
    data = {"version": __version__, "builtAt": dt.datetime.now().strftime("%Y-%m-%d %H:%M"), "demo": demo,
            "configSource": cfg["_source"], "dataThrough": last.isoformat(),
            "demoClock": max([last.isoformat()] + [r["at"][:10] for r in phone]) if demo else "", "config": public_cfg, "tx": tx, "phone": phone}

    html = open(TEMPLATE, encoding="utf-8").read()
    blob = json.dumps(data, ensure_ascii=True, separators=(",", ":")).replace("</", "<\\/")
    html = html.replace("/*__DATA__*/null", blob).replace("__APP_NAME__", cfg["app"].get("name", "Ziggurat"))
    out = path(args.out)
    os.makedirs(os.path.dirname(out), exist_ok=True)
    open(out, "w", encoding="utf-8").write(html)
    months = sorted({t["date"][:7] for t in tx})
    print("%s %s" % (cfg["app"].get("name", "Ziggurat"), __version__))
    print("  config      %s" % cfg["_source"])
    print("  statements  %d rows, %s to %s%s" % (len(tx), tx[0]["date"], last, "  (demo data)" if demo else ""))
    print("  phone log   %s" % ("%d rows after %s" % (len(phone), last) if phone_src else "none"))
    print("  other       %d rows fell through to 'Other'" % sum(1 for t in tx if t["cat"] == "Other"))
    print("  wrote       %s" % os.path.relpath(out, ROOT))
    if args.report:
        for m in months:
            tot = {}
            for t in tx:
                if t["date"].startswith(m):
                    tot[t["cat"]] = tot.get(t["cat"], 0) + t["amount"]
            print("\n" + m)
            for c, v in sorted(tot.items(), key=lambda x: x[1]):
                print("  %10.2f  %s" % (v, c))
        print("\nUncategorised:", sorted({t["raw"] for t in tx if t["cat"] == "Other"}))
    if args.open:
        webbrowser.open("file://" + out)


def widget(args):
    cfg = load_config(args.config)
    src = open(WIDGET, encoding="utf-8").read()
    groups = {c: v["group"] for c, v in cfg["categories"].items()}
    block = "\n".join([
        "const CONFIG = " + json.dumps({
            "currency": cfg["app"]["currency"], "locale": cfg["app"].get("locale", "en-US"),
            "monthlyCap": cfg["spending"]["monthlyCap"], "weeklyRelease": cfg["spending"]["weeklyRelease"],
            "holdOver": cfg["spending"]["holdOver"], "payDay": cfg["income"]["payDay"],
            "staleHours": cfg.get("phone", {}).get("staleHours", 36),
            "bigPurchaseKeywords": cfg.get("bigPurchase", {}).get("keywords", []) if cfg.get("bigPurchase", {}).get("enabled") else [],
            "rules": cfg.get("rules", []), "groups": groups}, indent=2) + ";",
    ])
    out = re.sub(r"// @@CONFIG_START.*?// @@CONFIG_END", "// @@CONFIG_START (written by ziggurat.py widget)\n" + block + "\n// @@CONFIG_END", src, flags=re.S)
    dest = path(args.out if args.out != "ziggurat.html" else "dist/Ziggurat.js")
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    open(dest, "w", encoding="utf-8").write(out)
    print("Wrote %s. Copy it to iCloud Drive/Scriptable/ (see README, Phone widget)." % os.path.relpath(dest, ROOT))


def main():
    ap = argparse.ArgumentParser(prog="ziggurat", description="Build your Ziggurat money dashboard.")
    ap.add_argument("command", nargs="?", default="build", choices=["build", "sample", "widget"])
    ap.add_argument("--config", help="config file (default my.config.json, else config.example.json)")
    ap.add_argument("--data", default="data", help="folder of bank CSVs (default data/)")
    ap.add_argument("--overrides", default="overrides.json", help="category fixes exported from the app")
    ap.add_argument("--out", default="ziggurat.html", help="output file")
    ap.add_argument("--demo", action="store_true", help="ignore data/ and use the synthetic demo data")
    ap.add_argument("--open", action="store_true", help="open the result in your browser")
    ap.add_argument("--report", action="store_true", help="print totals per month and uncategorised rows")
    ap.add_argument("--version", action="version", version="%(prog)s " + __version__)
    args, rest = ap.parse_known_args()
    if args.command == "sample":
        sys.exit(subprocess.call([sys.executable, os.path.join(ROOT, "scripts", "make_sample_data.py")] + rest))
    (widget if args.command == "widget" else build)(args)


if __name__ == "__main__":
    main()
