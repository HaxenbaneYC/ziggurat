<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/logo-dark.svg">
    <img src="docs/logo.svg" width="112" alt="Ziggurat logo: four stepped tiers with a gold coin at the top">
  </picture>
</p>

<h1 align="center">Ziggurat</h1>

<h3 align="center">Take control of every paycheck.</h3>

<p align="center">Know exactly what you can spend today. See the date you hit every goal.<br>
Build toward rich one payday at a time.</p>

<p align="center"><sub>Free and open source. Your bank data never leaves your computer.</sub></p>

<p align="center">
  <a href="https://haxenbaneyc.github.io/ziggurat/"><b>Try the live demo</b></a> &middot;
  <a href="#quick-start">Quick start</a> &middot;
  <a href="#features">Features</a> &middot;
  <a href="#how-the-payday-order-works">The payday order</a> &middot;
  <a href="#phone-widget-ios">Phone widget</a> &middot;
  <a href="#faq">FAQ</a>
</p>

<p align="center">
  <img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-f2b83a?style=flat-square">
  <img alt="Python 3.8+" src="https://img.shields.io/badge/python-3.8%2B-16161a?style=flat-square">
  <img alt="Zero dependencies" src="https://img.shields.io/badge/dependencies-0-16161a?style=flat-square">
  <img alt="Runs offline" src="https://img.shields.io/badge/runs-offline-16161a?style=flat-square">
  <img alt="iOS widget" src="https://img.shields.io/badge/iOS-Scriptable%20widget-16161a?style=flat-square">
</p>

<p align="center"><a href="https://haxenbaneyc.github.io/ziggurat/"><img src="docs/demo.gif" alt="Ziggurat tour with demo data: the Payday, Progress and Money tabs, then light mode" width="900"></a></p>

<p align="center"><sub>Every number in these screenshots comes from the synthetic demo data.</sub></p>

<table>
  <tr>
    <td width="33%" valign="top"><b>Can I buy this?</b><br>Type a price, get a verdict: the rule it breaks, what is left of today and the week, and how many days it pushes back your next goal.</td>
    <td width="33%" valign="top"><b>Big-purchase readiness</b><br>A car (or anything financed) gets four checks: emergency fund full, cash down payment saved, monthly cost under your limit, running costs counted. Then a ready date.</td>
    <td width="33%" valign="top"><b>Gold tracker</b><br>A grams-per-month target funded on payday, a purchase log, and your holdings in pure grams and current value.</td>
  </tr>
  <tr>
    <td valign="top"><b>The payday order</b><br>Every paycheck runs down fixed tiers: giving, bills, instalments, emergency fund, gold, goals, then spending money. Tick each step as you move it.</td>
    <td valign="top"><b>Safe to spend today</b><br>One number each morning. Your weekly release, minus what you spent, spread over the days to Sunday.</td>
    <td valign="top"><b>Phone widget</b><br>An optional iOS add-on: logs Apple Pay taps and bank SMS, and puts today's number on your home and lock screen.</td>
  </tr>
</table>

---

## Why Ziggurat

You get paid. Rent goes out, a few subscriptions, a dinner, a delivery, a "small" online order. By the 15th the account looks thin and nothing you wanted to save for got a cent.

Budget apps show you where the money went. Ziggurat tells you what to do with the next dollar, in order, before you spend it:

1. **On payday** it lays out the steps: giving, bills, instalments, emergency fund, gold, goals, and only then your spending money. Tick each one off as you move it.
2. **Every morning** it gives you one number: how much you can spend today and keep the week intact.
3. **Before every purchase** you type the price into **Can I buy this?** and get a straight answer, with the rule it breaks and how many days it pushes back your next goal.

The rules are not invented. They are distilled from five classic money books (see [The rulebook](#the-rulebook)) and written as config you control.

## Features

### Payday tab: today and this paycheck
- **Safe to spend today.** Your weekly release minus what you spent since Monday, spread over the days left, capped by what's left in the month. Turns red the moment the week is blown.
- **Can I buy this?** Checks the emergency fund, today's number, the rest of the week against what your needs cost per day, the monthly cap, the 48-hour rule and your big-purchase rule. It also says which goal the purchase delays, and by how many days.
- **The 48-hour list.** Anything over your hold limit goes on a timer. When it ends you choose Buy or Drop. Everything you dropped adds up in a "kept by waiting" total.
- **This payday's steps**, in order, with a running "left after this" figure and a tick box per step. Ticking a goal step adds it to that goal's savings.
- **The next 12 paydays**, already planned.

### Progress tab: what the plan builds
- **Forecast** for 1, 2 or 3 years, with a numbered milestone the month each goal is fully funded.
- **Emergency fund** meter, with how many months of bills and spending it covers.
- **Goals funded in priority order.** The first unfinished goal gets every spare dollar, and each goal shows its funded-by date against your target date.
- **Debts and instalments**, with instalments as a share of take-home.
- **Big-purchase readiness** (a car, by default): emergency fund first, cash down payment, monthly cost under your limit with a warning band, running costs counted.
- **Gold tracker**: grams per month target, purchase log, holdings in pure grams and their value. A live price is optional.
- **The rulebook**: the five books and which feature each one drives.

### Money tab: the truth about your habits
- **Monday review**: last week against your weekly release, top category, no-spend days, your streak of weeks under budget, and one commitment for this week.
- **Your leaks**: spending on wants this cycle, priced in days of your next goal ("$97 of restaurants = 7 days of the emergency fund"), plus the shops you keep going back to.
- **When you overspend**: a weekday heat map, the share of wants you spend in payday week, and late-night phone purchases.
- **Where it went** (donut per month), **month by month** (bills, needs, wants), **budgets** for this cycle.
- **Transactions** with search and a category dropdown on every row. Export your fixes as `overrides.json` and they survive every rebuild.

### Everywhere
- **One HTML file.** Open it from disk, put it in iCloud, send it to yourself. It works offline.
- **Light and dark** themes, phone-friendly layout.
- **Edit plan** drawer for income, cap, weekly release and goal amounts, then export the result as your config.

<table>
  <tr>
    <td><img src="docs/screenshots/progress.png" alt="Progress tab: three-year savings forecast with goal milestones"></td>
    <td><img src="docs/screenshots/money.png" alt="Money tab: Monday review, leaks and when you overspend"></td>
  </tr>
  <tr>
    <td align="center"><sub>Progress: the forecast and every goal's funded-by date</sub></td>
    <td align="center"><sub>Money: Monday review, leaks, overspending patterns</sub></td>
  </tr>
</table>

## Quick start

You need Python 3.8 or newer. macOS and most Linux systems already have it.

```bash
git clone https://github.com/HaxenbaneYC/ziggurat.git
cd ziggurat
python3 ziggurat.py --demo --open
```

No install at all? [Open the live demo](https://haxenbaneyc.github.io/ziggurat/) in your browser.

That command builds `ziggurat.html` from the synthetic demo data and opens it in your browser. Click around: tick payday steps, ask Can I buy this?, add something to the 48-hour list.

## Use it with your own money

```bash
cp config.example.json my.config.json      # your numbers go here
# put your bank CSV exports in data/
python3 ziggurat.py --open
```

`my.config.json`, everything in `data/` and the built HTML are git-ignored, so they never end up in a commit.

To see which rows fell through to "Other" and need a rule:

```bash
python3 ziggurat.py --report
```

## Configuration

Everything the app knows about you lives in one file. The full example is [`config.example.json`](config.example.json).

| Key | What it sets |
| --- | --- |
| `app` | Name, currency code (`USD`, `EUR`, `GBP`, ...) and locale for number formatting |
| `income` | Monthly take-home, gross, and the day of the month you get paid |
| `giving` | Optional percent of gross set aside first (charity, family, a cause you back). Set `enabled: false` to skip it |
| `spending` | Monthly cap, weekly release, the hold limit for the 48-hour rule |
| `bills` | Fixed monthly bills: day, name, amount |
| `instalments` | Buy-now-pay-later or loans: amount, number of payments, first date |
| `debts` | Anything you owe, shown on the Progress tab |
| `emergency` | Target, saved so far, and how much goes in each payday |
| `goals` | In priority order: id, name, target, saved so far, target date |
| `gold` | Grams per month, karat, price per gram (24k), optional live price |
| `bigPurchase` | Price, down payment %, loan months and rate, running costs, the limit and warning % of take-home |
| `categories` | Each category's group (`income`, `transfer`, `bill`, `need`, `want`) and colour |
| `rules` | `[regex, category]` pairs, first match wins, matched against the bank description |
| `budgets` | Monthly budget per category |
| `phone` | Where the phone log lives and when to warn that nothing was logged |

Only `need` and `want` categories count against your spending cap. Bills are paid on payday by the plan, and transfers between your own accounts are not spending.

## CSV format

Ziggurat reads every `.csv` in `data/` with these columns:

```csv
Date,Ref,Description,Amount,Balance
25/11/2026,TX401234,PAYROLL - ASTER LABS,4850.00,5203.18
26/11/2026,TX401241,CORNER BEAN COFFEE,-4.60,5198.58
```

- **Date**: `dd/mm/yyyy` or `yyyy-mm-dd`.
- **Amount**: money out is negative, money in is positive.
- **Ref** and **Balance** are optional but help: Ref removes duplicates when two exports overlap.

If your bank exports different columns, rename the headers in a spreadsheet, or open an issue with a made-up sample row and we will add an importer.

## How the payday order works

Each payday your take-home flows down the tiers in a fixed order. A tier only gets money once the one above it is covered.

```
  Take-home pay
  1. Giving            a % of gross, first, if you enabled it
  2. Bills             everything due before the next payday
  3. Instalments       only the payments that fall in this cycle
  4. Emergency fund    a fixed amount each payday until it is full
  5. Gold              your grams-per-month target at today's price
  6. Goals             in priority order; the first unfinished goal takes all that is left
  7. Spending money    your monthly cap, released in equal weekly amounts every Monday
  8. Unassigned        anything left once every goal is funded
```

The spending cap is reserved before goals, so goals get what is genuinely spare. If bills and the cap together are more than you take home, the Payday tab tells you by how much.

**Safe to spend today** uses the smaller of two numbers: what's left of this week's release divided by the days to Sunday, and what's left of the monthly cap divided by the days to payday. Whatever you already spent today comes off.

## Phone widget (iOS)

`widget/Ziggurat.js` is a [Scriptable](https://scriptable.app) script. It logs purchases as you make them and shows your number on the home screen and lock screen. It needs no server, no account and no network.

1. Build it with your config baked in:
   ```bash
   python3 ziggurat.py widget        # writes dist/Ziggurat.js
   ```
2. Copy `dist/Ziggurat.js` into **iCloud Drive / Scriptable** and open Scriptable once so it downloads.
3. **Log Apple Pay taps.** Shortcuts app > Automation > New > **Wallet** (Transaction), choose your cards, then add the action *Run Script* > Ziggurat with this parameter:
   ```json
   {"source":"applepay","amount":"<Amount>","merchant":"<Merchant>"}
   ```
   (insert the Amount and Merchant variables from the trigger).
4. **Optional: log bank SMS.** Automation > **Message**, "Message contains" a word your bank uses, then *Run Script* > Ziggurat with `{"source":"sms","text":"<Message>"}`. One-time codes, refunds and declines are ignored, and an SMS that matches an Apple Pay tap within 20 minutes is counted once.
5. **Add the widget.** Home screen > Scriptable widget (small or medium) > Script: Ziggurat, When Interacting: Run Script. Lock screen sizes work too.

Tap the widget for the full-screen view: Can I buy this?, log a cash spend, this week, this cycle, last week's review, leaks, and undo. On your Mac, `ziggurat.py` reads the same log from iCloud Drive and shows the entries newer than your last statement on the Money tab.

## The rulebook

Ziggurat's defaults are distilled from five books. These are summaries in our own words. The project is not affiliated with the authors or publishers, and none of their text is reproduced.

| Book | Author | What it drives in Ziggurat |
| --- | --- | --- |
| *The Richest Man in Babylon* | George S. Clason | Pay yourself first: the payday order, guarding savings, gold |
| *I Will Teach You to Be Rich* | Ramit Sethi | A conscious spending plan: the weekly release, guilt-free spending, cutting leaks |
| *Rich Dad Poor Dad* | Robert T. Kiyosaki | Assets vs liabilities: big-purchase readiness |
| *The Psychology of Money* | Morgan Housel | Margin of safety and time: the emergency fund, the forecast |
| *Mind over Money* | Brad Klontz and Ted Klontz | Spending runs on feelings: Can I buy this?, the 48-hour list, when you overspend |

The thresholds (hold limit, cap, instalment limits) are yours to set in the config.

## Privacy

- The build reads local files and writes one HTML file. Your data goes nowhere else.
- In the page, your ticks, wishlist and edits are stored in your browser's local storage. Clear them any time from Edit plan > Reset.
- The optional gold price (`gold.livePrice`) is the only network request, and it sends nothing about you.
- `scripts/privacy_check.py` scans the repo for IBANs, card numbers, emails and any words you list in `.privacy-words`. Install it as a pre-commit hook:
  ```bash
  cp scripts/pre-commit .git/hooks/pre-commit
  ```

## FAQ

**Does it connect to my bank?**
No. You export a CSV from your bank's website or app and drop it in `data/`. Keeping bank logins out of the picture is what lets it stay private and free.

**Which currencies and countries does it support?**
Any. Set `app.currency` and `app.locale`. The demo uses USD.

**Can I use it on Windows or Linux?**
Yes, the build script is plain Python and the dashboard is a web page. The phone widget is iOS only, because it runs on Scriptable.

**Where do my ticks and wishlist live?**
In the browser you opened the file in. Use Edit plan > Export config to carry your plan numbers into `my.config.json`.

**I get paid on the 31st, or on a different day each month.**
Set `payDay` to 31 and short months use their last day. Irregular paydays are on the roadmap.

**Is this financial advice?**
No. See the disclaimer below.

## Roadmap

- [ ] Importers for common bank export formats (separate debit and credit columns, OFX)
- [ ] Irregular and twice-monthly paydays
- [ ] Android widget (via a home-screen web app)
- [ ] Multiple accounts and transfers between them
- [ ] Optional encrypted sync of ticks and wishlist between devices
- [ ] More languages

Have an idea? [Open a feature request](../../issues/new/choose).

## Make it yours

Rename the whole app in one command (files, config, page title and widget):

```bash
python3 scripts/rename.py "YourName"
```

## Contributing

Pull requests are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) first: the short version is no new dependencies, no network calls and never any real financial data. The dev loop:

```bash
python3 ziggurat.py --demo --open
python3 -m unittest discover -s tests
python3 ziggurat.py widget && node tests/widget.test.js
python3 scripts/privacy_check.py
```

## License

[MIT](LICENSE). Use it, fork it, build your own tiers.

## Disclaimer

Ziggurat is a budgeting and tracking tool. It does arithmetic on the plan you give it. It is **not financial, investment, tax or legal advice**, its authors are not licensed financial advisers, and it does not recommend any investment, fund or product, gold included. Forecasts assume your plan holds and do not account for returns, inflation or fees. Check important decisions with a qualified professional.
