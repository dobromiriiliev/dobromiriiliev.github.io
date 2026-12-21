"""Offline checks for renderer, eligibility, and the exact commit contents."""

import json
import unittest
from unittest.mock import patch
from pathlib import Path
import tempfile
import base64
import os

import generate
import publish
import repo
from visuals import render

R = {
    "id": 812,
    "name": "unit-converter",
    "owner": {"id": repo.OWNER_ID, "login": repo.USER},
    "private": False,
    "visibility": "public",
    "fork": False,
    "disabled": False,
    "archived": False,
    "topics": [],
    "default_branch": "dev",
}
HEAD = "1" * 40
PROJ = repo.Project(812, R["name"], "dev", "node-812", HEAD)
FILES = {"main.py": {"type": "blob", "mode": "100644", "size": 42}}
SRC = [{"path": "main.py", "content": "def to_f(c): return c*1.8+32"}]
RECORD = dict(
    title="Temperature conversion",
    lead="Convert degrees Celsius to Fahrenheit.",
    evidence="return c*1.8+32",
    source=0,
    trace=-1,
    figure_title="One temperature reading",
    alt="The converter scales degrees Celsius and produces degrees Fahrenheit.",
    input_label="Input",
    input_value="Celsius",
    action_label="Scale",
    action_value="Apply offset",
    output_label="Output",
    output_value="Fahrenheit",
    caption="The converter scales the sample and adds an offset.",
    first_label="Scale",
    first_detail="The converter scales the input temperature.",
    second_label="Offset",
    second_detail="The conversion adds a fixed offset.",
)


class Safety(unittest.TestCase):
    def test_owner_and_exclusions(self):
        self.assertTrue(repo.eligible(R))
        changes = [dict(id=n) for n in repo.BASELINE] + [
            dict(private=True),
            dict(fork=True),
            dict(visibility="internal"),
            dict(disabled=True),
            dict(archived=True),
            dict(owner={"id": 0}),
            dict(topics=["portfolio-hide"]),
            dict(topics=["readme-skip"]),
            dict(name="../unsafe"),
        ]
        for change in changes:
            self.assertFalse(repo.eligible({**R, **change}))
        self.assertFalse(repo.ready({}, ""))
        self.assertFalse(repo.ready(FILES, repo.MARKER))
        self.assertFalse(repo.ready({**FILES, repo.ART: {}}, ""))
        self.assertFalse(repo.safe_file("secrets/tokens.py", FILES["main.py"]))

    def test_public_event(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "event.json"
            path.write_text(
                json.dumps(
                    {
                        "action": "illustrate-public-project",
                        "client_payload": {
                            "id": 812,
                            "name": "unit-converter",
                            "head": HEAD,
                        },
                    }
                )
            )
            with patch.dict(
                os.environ,
                GITHUB_REF="refs/heads/main",
                GITHUB_REPOSITORY=generate.HUB,
                GITHUB_EVENT_NAME="repository_dispatch",
                GITHUB_ACTOR=generate.BOT,
                GITHUB_EVENT_PATH=str(path),
            ):
                ref = {
                    "object": {"sha": HEAD},
                    "ref": "refs/heads/dev",
                    "node_id": "node-812",
                }
                with patch.object(generate, "api", side_effect=[R, ref]):
                    self.assertEqual(generate.target(), PROJ)
                with patch.object(
                    generate,
                    "api",
                    side_effect=[R, {**ref, "object": {"sha": "2" * 40}}],
                ):
                    self.assertIsNone(generate.target())
                with patch.dict(os.environ, GITHUB_ACTOR="someone-else"):
                    with self.assertRaises(ValueError):
                        generate.target()
                with patch.dict(os.environ, GITHUB_EVENT_NAME="workflow_dispatch"):
                    with self.assertRaises(ValueError):
                        publish.main()

    def test_existing_readme_and_scoped_commit(self):
        spec = generate.assemble(PROJ, RECORD, SRC, [])
        old = "# Original title\n\nManual introduction and credits.\n"
        changes = repo.make_files(
            PROJ, {**FILES, "readme.md": FILES["main.py"]}, "readme.md", old, spec
        )
        self.assertTrue(changes["readme.md"].startswith(old))
        data = publish.commit_body(PROJ, changes)
        self.assertEqual(data["expectedHeadOid"], HEAD)
        self.assertEqual(data["branch"], {"id": "node-812"})
        files = {
            f["path"]: base64.b64decode(f["contents"]).decode()
            for f in data["fileChanges"]["additions"]
        }
        self.assertEqual(set(files), {"readme.md", repo.ART})
        self.assertIn("Fahrenheit", files[repo.ART])
        self.assertIn("](main.py)", files["readme.md"])

    def test_invalid_evidence_or_markup(self):
        for overrides in (
            {"evidence": "something made up"},
            {"action_value": "35.6"},
            {"second_detail": "Reports mean execution time and accuracy."},
            {"action_value": "Partial("},
            {"lead": "A <script> tag"},
            {"title": "Try https://example.com"},
            {"first_detail": "password=123"},
            {"input_value": "A very long line exceeding the diagram"},
        ):
            with self.assertRaises(ValueError):
                spec = generate.assemble(PROJ, {**RECORD, **overrides}, SRC, [])
                repo.make_files(PROJ, FILES, "README.md", "", spec)
        with self.assertRaises(ValueError):
            render({"kind": "custom", "drawing": "<script/>"}, "description")

    def test_accessible_description_tracks_displayed_steps(self):
        src = [dict(path="cli.py", content="rows = run_benchmark(config, engine)")]
        record = {
            **RECORD,
            "evidence": "run_benchmark",
            "input_value": "config",
            "action_label": "run_benchmark",
            "action_value": "run_benchmark(cfg,",
            "output_value": "rows",
            "output_label": "rows",
            "alt": "Unrelated caption.",
        }
        spec = generate.assemble(PROJ, record, src, [])
        self.assertEqual(spec["figure"]["steps"][1][1], ["run_benchmark"])
        self.assertEqual(
            spec["alt"], "Input is config. Operation is run_benchmark. Output is rows."
        )

    def test_plot_from_source(self):
        source = [
            {
                "path": "sample.json",
                "content": json.dumps(
                    [{"step": i, "measurement": 2 * i} for i in range(1, 5)]
                ),
            }
        ]
        series = generate.sample_trace(source)
        self.assertEqual(series[0]["points"], [["1", 2], ["2", 4], ["3", 6], ["4", 8]])
        self.assertEqual(series[0]["path"], "sample.json")
        self.assertEqual(len(series), 1)
        spec = generate.assemble(
            PROJ,
            {
                **RECORD,
                "trace": 0,
                "evidence": "measurement",
                "figure_title": "Two different measurements",
                "caption": "Wrong description",
                "alt": "Wrong alternative",
            },
            source,
            series,
        )
        self.assertEqual(spec["figure"]["title"], "Measurement by step")
        self.assertIn("ends at 8", spec["caption"])
        self.assertIn("3 = 6", spec["alt"])

    def test_recorded_phases_use_the_published_measurements(self):
        data = [
            {"step": i + 1, "stage": "Rise" if i < 2 else "Fall", "height": n}
            for i, n in enumerate((1, 4, 3, 1))
        ]
        src = [dict(path="results.json", content=json.dumps(data))]
        series = generate.sample_trace(src)
        with patch.object(
            generate,
            "public_description",
            return_value="Track the height of a moving object.",
        ):
            record = generate.checked_example(PROJ, src, series)
            spec = generate.assemble(PROJ, record, src, series)
            self.assertIn("rise to fall at step 3", spec["caption"])
            self.assertIn("from 3 to 1", spec["details"][1][1])
            with self.assertRaises(ValueError):
                generate.assemble(
                    PROJ, {**record, "first_detail": "Unverified"}, src, series
                )

    def test_near_one_is_not_certainty(self):
        measured = 0.999999995726464
        _, caption, alt = generate.chart_text(
            {"field": "confidence", "points": [["1", 0.5], ["2", measured]]}
        )
        self.assertIn(str(measured), caption)
        self.assertIn(str(measured), alt)

    def test_reproduce_conversion_and_reject_fabricated_intermediates(self):
        src = [
            {
                "path": "main.py",
                "content": "def celsius_to_fahrenheit(celsius):\n    return celsius * 9 / 5 + 32\nfor celsius in (0, 20, 100):\n    print(celsius_to_fahrenheit(celsius))",
            }
        ]
        record = generate.conversion(src)
        spec = generate.assemble(PROJ, record, src, [])
        svg = repo.make_files(PROJ, FILES, "README.md", "", spec)[repo.ART]
        self.assertIn("x × 9 ÷ 5 + 32", svg)
        self.assertIn(">68<", svg)
        self.assertNotIn("35.6", svg)
        with self.assertRaises(ValueError):
            generate.assemble(PROJ, {**record, "action_value": "35.6"}, src, [])
        for expr in ("mystery(x)", "x**100000", "x / 0", "x[0]", "x or 1"):
            self.assertIsNone(
                generate.conversion(
                    [
                        {
                            "path": "main.py",
                            "content": f"def left_to_right(x):return {expr}\nleft_to_right(3)",
                        }
                    ]
                )
            )


if __name__ == "__main__":
    unittest.main()
