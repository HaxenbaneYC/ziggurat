# Contributing to Ziggurat

Thanks for helping. Ziggurat is small on purpose: one Python script, one HTML template, one widget, no dependencies. Please keep it that way.

## Ground rules

1. **Never commit real financial data.** Not in code, tests, screenshots, issues or PR descriptions. Use `python3 ziggurat.py sample` for data. Install the hook once: `cp scripts/pre-commit .git/hooks/pre-commit`.
2. **No new dependencies.** Python standard library, vanilla JS, inline SVG.
3. **No network calls** except the opt-in gold price.
4. **Rules come from the config, not the code.** If you hard-code a number, it should be a default that `config.example.json` can override.

## Dev loop

```bash
python3 ziggurat.py --demo --open                # build and open the demo
python3 -m unittest discover -s tests            # Python tests
python3 ziggurat.py widget && node tests/widget.test.js
python3 scripts/privacy_check.py                 # must print 0 hits
```

Open `ziggurat.html?today=2026-12-03` to pin the clock while you work on date logic.

## Where things live

| Path | What |
| --- | --- |
| `ziggurat.py` | CSV loading, categorising, building the page and the widget |
| `app/template.html` | The whole app: CSS, HTML and JS in one file |
| `widget/Ziggurat.js` | Scriptable widget. Its maths mirrors `metrics()` and `buyCheck()` in the template; change both together |
| `config.example.json` | Every number and rule the app uses |
| `scripts/make_sample_data.py` | The synthetic demo statement |

## Pull requests

- One change per PR, with a screenshot if it touches the UI (demo data only).
- Update `CHANGELOG.md` under an `Unreleased` heading.
- Tests and the privacy check must pass.
