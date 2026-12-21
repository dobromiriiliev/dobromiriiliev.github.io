"""The website reads a projection of the protected section, never private notes."""

import unittest
from dataclasses import replace
import generate as g
import portable
import repo
from test_illustrate import PROJ, RECORD, SRC
from test_quality import APPROVED, inputs
from test_refresh import entries


class Portable(unittest.TestCase):
    def test_approved_pairs_round_trip_without_metadata(self):
        for key in APPROVED:
            p, files = inputs(key)
            spec = portable.TEMPLATES[p.number]
            result = repo.make_files(
                p, files, "README.md", "", dict(spec, head=p.head, id=p.number)
            )
            inner = repo.BLOCK.search(result["README.md"])[3]
            svg = result[repo.ART]
            self.assertNotIn("portfolio-v1", svg)
            self.assertEqual(
                portable.read(p.number, "README.md", inner, svg)["figure"],
                spec["figure"],
            )

    def test_future_edit_is_atomic_and_does_not_export_personal_notes(self):
        name = "docs/readme.md"
        files = entries({"main.py": "test", name: "my notes"})
        spec = g.assemble(PROJ, RECORD, SRC, [])
        result = repo.make_files(PROJ, files, name, "my notes", spec)
        md, svg = result[name], result[repo.ART]
        inner = repo.BLOCK.search(md)[3]
        data = portable.read(PROJ.number, name, inner, svg)
        self.assertNotIn("my notes", str(data))
        self.assertEqual(data["figure"], spec["figure"])
        files.update(entries(result))
        p = replace(PROJ, head="d" * 40)
        self.assertFalse(repo.make_files(p, files, name, md, dict(spec, head=p.head)))
        second = repo.make_files(
            p, files, name, md, dict(spec, head=p.head, caption="A new feature.")
        )
        self.assertNotEqual(second[repo.ART], svg)
        for args in [
            (p.number + 1, name, inner, svg),
            (p.number, name, inner + "*", svg),
            (p.number, name, inner, second[repo.ART]),
            (p.number, name, inner, svg.replace("</svg>", "<script/></svg>")),
        ]:
            with self.assertRaises(ValueError):
                portable.read(*args)
