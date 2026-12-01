import json, os, subprocess, sys, tempfile, unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
import ziggurat  # noqa: E402


class BuildTests(unittest.TestCase):
    def setUp(self):
        self.cfg = ziggurat.load_config("config.example.json")
        self.cat = ziggurat.Categorizer(self.cfg)

    def test_rules_first_match_wins(self):
        self.assertEqual(self.cat("PAYROLL - ASTER LABS"), "Salary")
        self.assertEqual(self.cat("CORNER BEAN COFFEE"), "Coffee")
        self.assertEqual(self.cat("MONTHLY ACCOUNT FEE"), "Fees")
        self.assertEqual(self.cat("SOMETHING UNKNOWN"), "Other")

    def test_display_names(self):
        self.assertEqual(self.cat.display("GREENLEAF MARKET #214"), "Greenleaf Market")
        self.assertEqual(self.cat.display("PAYROLL - ASTER LABS"), "Salary - Aster Labs")

    def test_dates(self):
        self.assertEqual(ziggurat.parse_date("03/12/2026").isoformat(), "2026-12-03")
        self.assertEqual(ziggurat.parse_date("2026-12-03").isoformat(), "2026-12-03")

    def test_demo_build(self):
        with tempfile.TemporaryDirectory() as d:
            out = os.path.join(d, "z.html")
            subprocess.check_call([sys.executable, os.path.join(ROOT, "ziggurat.py"), "--demo", "--out", out], stdout=subprocess.DEVNULL)
            html = open(out, encoding="utf-8").read()
            self.assertNotIn("/*__DATA__*/null", html)
            self.assertNotIn("__APP_NAME__", html)
            blob = html.split("const D = ", 1)[1].split(";\n", 1)[0]
            data = json.loads(blob)
            self.assertTrue(data["demo"])
            self.assertGreater(len(data["tx"]), 100)
            self.assertEqual(sum(1 for t in data["tx"] if t["cat"] == "Other"), 0)

    def test_sample_is_deterministic(self):
        with tempfile.TemporaryDirectory() as a, tempfile.TemporaryDirectory() as b:
            for d in (a, b):
                subprocess.check_call([sys.executable, os.path.join(ROOT, "scripts", "make_sample_data.py"), "--end", "2026-12-03", "--out", d], stdout=subprocess.DEVNULL)
            self.assertEqual(open(os.path.join(a, "transactions.csv")).read(), open(os.path.join(b, "transactions.csv")).read())

    def test_widget_gets_config(self):
        with tempfile.TemporaryDirectory() as d:
            out = os.path.join(d, "W.js")
            subprocess.check_call([sys.executable, os.path.join(ROOT, "ziggurat.py"), "widget", "--out", out], stdout=subprocess.DEVNULL)
            js = open(out, encoding="utf-8").read()
            self.assertIn('"weeklyRelease": %s' % self.cfg["spending"]["weeklyRelease"], js)


if __name__ == "__main__":
    unittest.main()
