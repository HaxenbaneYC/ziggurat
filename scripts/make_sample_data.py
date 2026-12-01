#!/usr/bin/env python3
"""Generate a synthetic bank statement and phone log for the demo.

Every merchant, amount and name here is invented. The output is deterministic
for a given --seed and --end date, so screenshots are reproducible.

    python3 scripts/make_sample_data.py              # 6 months ending today
    python3 scripts/make_sample_data.py --end 2026-11-30 --months 6 --seed 11
"""
import argparse, csv, datetime as dt, json, os, random

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# (description variants, low, high, weekly frequency, weekend boost)
SPEND = [
    (["GREENLEAF MARKET #214", "GREENLEAF MARKET #088", "FRESH BASKET GROCER"], 28, 96, 2.2, 1.3),
    (["CORNER BEAN COFFEE", "SECOND CUP BAKERY CAFE", "CORNER BEAN COFFEE"], 3.8, 7.5, 3.6, 1.0),
    (["HARBOR BISTRO", "NOODLE LANE", "OAK STREET GRILL", "TACO YARD", "SLICE PIZZA KITCHEN"], 16, 64, 1.4, 1.8),
    (["QUICKBITE DELIVERY", "DASHDROP FOOD"], 14, 38, 1.0, 1.5),
    (["CITYRIDE TAXI"], 8, 26, 0.9, 1.6),
    (["METRO TRANSIT"], 2.75, 2.75, 2.5, 0.4),
    (["THREADLINE APPAREL", "HEARTH ONLINE STORE", "PAGEBOUND BOOKSHOP"], 18, 125, 0.5, 1.6),
    (["LUMEN CINEMA", "STRIKE ZONE BOWLING", "CITY MUSEUM"], 12, 42, 0.45, 2.2),
    (["PARKSIDE PHARMACY"], 6, 32, 0.25, 1.0),
]
FUEL = (["NORTHSIDE FUEL 0921", "NORTHSIDE FUEL 0447"], 44, 61)


def load_config():
    for name in ("my.config.json", "config.example.json"):
        p = os.path.join(ROOT, name)
        if os.path.exists(p):
            return json.load(open(p, encoding="utf-8"))
    raise SystemExit("No config found")


def bill_merchant(what):
    w = what.lower()
    for key, desc in (("rent", "MAPLE COURT RENT"), ("mobile", "BRIGHTLINE MOBILE"), ("internet", "SKYWIRE INTERNET"),
                      ("gym", "IRONWORKS GYM"), ("music", "TUNEBOX SUBSCRIPTION"), ("electric", "POWER CO UTILITIES")):
        if key in w:
            return desc
    return what.upper()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--end", default=dt.date.today().isoformat(), help="last day of the phone log (default today)")
    ap.add_argument("--months", type=int, default=6)
    ap.add_argument("--seed", type=int, default=11)
    ap.add_argument("--out", default=os.path.join(ROOT, "sample"))
    a = ap.parse_args()

    cfg = load_config()
    rnd = random.Random(a.seed)
    end = dt.date.fromisoformat(a.end)
    stmt_end = end - dt.timedelta(days=4)           # the bank export lags a few days; the phone log covers the rest
    y, m = stmt_end.year, stmt_end.month - a.months
    while m < 1:
        y, m = y - 1, m + 12
    start = dt.date(y, m, 1)
    pay_day = cfg["income"]["payDay"]
    take_home = cfg["income"]["takeHome"]

    rows, phone = [], []
    bal = 2140.00
    ref = 400000

    def add(d, desc, amt):
        nonlocal bal, ref
        bal = round(bal + amt, 2)
        ref += rnd.randint(1, 9)
        rows.append((d, "TX%d" % ref, desc, round(amt, 2), bal))

    def spend_day(d, sink):
        wknd = d.weekday() >= 5
        payweek = 0 <= (d.day - pay_day) % 31 < 7
        out = []
        for names, lo, hi, per_week, boost in SPEND:
            p = per_week / 7 * (boost if wknd else 1) * (1.35 if payweek else 1)
            while p > 0:
                if rnd.random() < min(p, 1):
                    out.append((rnd.choice(names), round(rnd.uniform(lo, hi), 2)))
                p -= 1
        if (d - start).days % 9 == 4:
            out.append((rnd.choice(FUEL[0]), round(rnd.uniform(FUEL[1], FUEL[2]), 2)))
        if d.day == 14:
            out.append(("ATM WITHDRAWAL 2210", 40.0))
        if d.day == 15:
            out.append(("MONTHLY ACCOUNT FEE", 2.5))
        for desc, amt in out:
            sink(d, desc, amt)

    d = start
    while d <= stmt_end:
        if d.day == pay_day:
            add(d, "PAYROLL - ASTER LABS", take_home)
        if d.day == (pay_day % 28) + 1:
            add(d, "TO SAVINGS POT", -round(cfg["emergency"]["monthly"] + 400 + rnd.randint(-60, 60), 2))
        for b in cfg["bills"]:
            if d.day == b["day"]:
                add(d, bill_merchant(b["what"]), -b["amount"])
        for i in cfg["instalments"]:
            f = dt.date.fromisoformat(i["first"])
            months_in = (d.year - f.year) * 12 + d.month - f.month
            if d.day == f.day and 0 <= months_in < i["count"]:
                add(d, "PAYLATER " + i["name"].upper(), -i["amount"])
        if d.day == 9:
            add(d, "TO JAMIE (DINNER SPLIT)", -round(rnd.uniform(20, 45), 2))
        if d.day == 21 and d.month % 2 == 0:
            add(d, "FROM JAMIE", round(rnd.uniform(20, 40), 2))
        spend_day(d, lambda dd, desc, amt: add(dd, desc, -amt))
        d += dt.timedelta(days=1)

    # Phone log: Apple Pay taps and a cash spend after the statement ends
    d = stmt_end + dt.timedelta(days=1)
    while d < end:
        def tap(dd, desc, amt):
            hh = rnd.choice([8, 9, 12, 13, 18, 19, 20, 21, 22])
            src = rnd.choice(["applepay", "applepay", "sms"])
            phone.append(("%s %02d:%02d" % (dd.isoformat(), hh, rnd.randint(0, 59)), "%.2f" % amt, cfg["app"]["currency"],
                          desc.title(), src, ""))
        spend_day(d, tap)
        d += dt.timedelta(days=1)
    # the last day is the demo clock: keep it light so the hero shows a typical morning
    phone.append(("%s 08:42" % end.isoformat(), "4.60", cfg["app"]["currency"], "Corner Bean Coffee", "applepay", ""))
    phone.append(("%s 13:05" % end.isoformat(), "6.00", cfg["app"]["currency"], "Farmers stall", "cash", "eggs"))
    phone.sort()

    os.makedirs(a.out, exist_ok=True)
    with open(os.path.join(a.out, "transactions.csv"), "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["Date", "Ref", "Description", "Amount", "Balance"])
        for d, r, desc, amt, b in rows:
            w.writerow([d.strftime("%d/%m/%Y"), r, desc, "%.2f" % amt, "%.2f" % b])
    with open(os.path.join(a.out, "phone_log.csv"), "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["at", "amount", "currency", "merchant", "source", "note"])
        w.writerows(phone)
    print("Wrote %d statement rows (%s to %s) and %d phone rows to %s" % (len(rows), start, stmt_end, len(phone), a.out))


if __name__ == "__main__":
    main()
