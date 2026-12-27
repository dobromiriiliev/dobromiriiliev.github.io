"""Retrieval label audit. Python 3, no dependencies.
Run python3 audit.py for the synthetic example or python3 audit.py --test for tests.
For your own labels run python3 audit.py labels.json with a JSON list of rows
[lesson ID, requested section, returned section or null, reviewer label].
An exact section ID is a proxy for relevance in this example only.
"""
from collections import Counter
import json
import sys
import unittest

EXAMPLE = [
    ["L01", "5.1", "5.1", "direct"],
    ["L02", "7.3", "7.1", "related"],
    ["L03", "2.4", None, "missing"],
    ["L04", "3.2", "3.1", "direct"],
    ["L05", "2.1", "2.1", "direct"],
    ["L05", "2.1", "2.1", "direct"],
]

def audit(rows):
    totals = Counter()
    review = []
    seen = set()
    for position, row in enumerate(rows, 1):
        if not isinstance(row, list) or len(row) != 4:
            review.append([position, "invalid row"])
            continue
        key, wanted, result, label = row
        if any(not isinstance(x, str) or not x.strip() for x in [key, wanted]):
            review.append([position, "missing identifier"])
            continue
        if key in seen:
            review.append([position, "duplicate lesson"])
            continue
        if result is not None and (not isinstance(result, str) or not result.strip()):
            review.append([position, "invalid result"])
            continue
        expected = "missing" if result is None else "direct" if result == wanted else "related"
        if expected != label:
            review.append([position, "check label", expected])
            continue
        seen.add(key)
        totals[expected] += 1
    return {"accepted": len(seen), "counts": dict(totals), "review": review}

class Tests(unittest.TestCase):
    def test_direct(self):
        self.assertEqual(audit(EXAMPLE[:1])["counts"], {"direct": 1})
    def test_related(self):
        self.assertEqual(audit(EXAMPLE[1:2])["counts"], {"related": 1})
    def test_missing(self):
        self.assertEqual(audit(EXAMPLE[2:3])["counts"], {"missing": 1})
    def test_disagreement(self):
        self.assertEqual(audit(EXAMPLE[3:4])["review"], [[1, "check label", "related"]])
    def test_duplicate(self):
        self.assertEqual(audit(EXAMPLE)["accepted"], 4)
        self.assertEqual(audit(EXAMPLE)["review"][-1], [6, "duplicate lesson"])
    def test_blank(self):
        self.assertEqual(audit([["A", "2.1", " ", "missing"]])["accepted"], 0)
    def test_invalid(self):
        self.assertEqual(len(audit([None, [], ["", "1", "1", "direct"]])["review"]), 3)
    def test_empty(self):
        self.assertEqual(audit([]), {"accepted": 0, "counts": {}, "review": []})

if __name__ == "__main__":
    if sys.argv[1:] == ["--test"]:
        unittest.main(argv=[sys.argv[0]])
    else:
        rows = EXAMPLE
        if len(sys.argv) == 2:
            with open(sys.argv[1], encoding="utf-8") as f:
                rows = json.load(f)
        print(json.dumps(audit(rows), indent=2))
