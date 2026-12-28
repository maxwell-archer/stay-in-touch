import json, os, sys, unittest
from unittest import mock

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path[:0] = [ROOT, os.path.join(ROOT, "scripts")]
import nudge, rules

SPEC = json.load(open(os.path.join(ROOT, "tests", "cases.json")))


class Rules(unittest.TestCase):
    def test_shared_cases(self):
        th = SPEC["thresholds"]
        for c in SPEC["cases"]:
            self.assertEqual(rules.classify(c["days"], c["ring"], th), c["state"], c)
            self.assertEqual(rules.seen_as(c["days"], th), c["seen"], c)
            self.assertEqual(rules.is_urgent(c["ring"], c["state"], c["turn"], c["since_me"], th), c["urgent"], c)

    def test_handled(self):
        h = lambda a: rules.handled_since(a, "2026-12-27", "2026-12-29")
        self.assertFalse(h(None)); self.assertFalse(h({"done": "2026-12-20"})); self.assertFalse(h({"snoozeUntil": "2026-12-29"}))
        self.assertTrue(h({"done": "2026-12-28"})); self.assertTrue(h({"snoozeUntil": "2027-01-10"})); self.assertTrue(h({"ring": "Out"}))
        self.assertTrue(h({"logged": {"channel": "call", "date": "2026-12-27"}}))
        self.assertTrue(h({"logs": [{"channel": "call", "date": "2026-12-28"}]}))


class Nudge(unittest.TestCase):
    PICKS = {"built": "2026-12-27", "picks": [{"name": n, "nudge": n + " wrote"} for n in "ABC"]}

    def pick(self, actions=None, contacted=(), sent=()):
        with mock.patch.object(nudge, "contacted_since", lambda h, s: h[0] in contacted):
            return nudge.choose(self.PICKS, {n: [n] for n in "ABC"}, {k: dict(v, name=k) for k, v in (actions or {}).items()}, set(sent), "2026-12-29")

    def test_order_and_skips(self):
        self.assertEqual(self.pick()["name"], "A")
        self.assertEqual(self.pick({"A": {"done": "2026-12-28"}})["name"], "B")
        self.assertEqual(self.pick({"A": {"snoozeUntil": "2027-01-09"}}, contacted="B")["name"], "C")
        self.assertIsNone(self.pick({"C": {"ring": "Out"}}, contacted="B", sent="A"))


if __name__ == "__main__":
    unittest.main()
