"""Golden output from the six public reviews and changed-source acceptance checks."""

import hashlib
import json
import unittest
from dataclasses import replace
from unittest.mock import patch

import generate as g
import features
import repo
import reviewed
from test_illustrate import PROJ, RECORD
from test_refresh import entries

# SHA-256 of approved body, a separator and the approved SVG. No personal text.
APPROVED = {
    "quantum": "bee0c9940fd8c44057ab8c13773be738810e42f9028534509cb160763ba0d268",
    "math": "ff241eedcada13bf7223f8f3a3f2a55fca34e36065fb98a0af48981390fdbbbf",
    "zebra": "bbd50ffe162eac9ffca328b77c0e8b453526dfc277746f3c23e8300828e3cca8",
    "fold": "a454af995c52ca88a20e72e5dd297b44be2c5400e8682ab4eb56da7a6385f1eb",
    "prep": "97a38d423b0e0b6d385a85a0bdd4c64ec3c17030fee5c3ce8ef9c14906c051e6",
    "site": "f66606a0a7b1fc3c47151ca4de71e7bee9e1d063c7d3a44f355eea762f2e9f74",
}


def inputs(key):
    number, guide = next(
        (n, v) for n, v in reviewed.GUIDES.items() if v["example"] == key
    )
    rows = {
        path: dict(type="blob", mode="100644", size=50, sha=value)
        for path, value in guide["inputs"].items()
    }
    return replace(PROJ, number=number, name=key), rows


class Quality(unittest.TestCase):
    def test_each_reviewed_walkthrough_matches_the_approved_pair(self):
        self.assertEqual(set(reviewed.GUIDES), repo.LOCAL_PROJECTS)
        for key, expected in APPROVED.items():
            with self.subTest(key=key):
                p, files = inputs(key)
                name = "readme.md" if key == "fold" else "README.md"
                old = "# A personal introduction\n"
                files.update(entries({name: old}))
                sources = [dict(path=next(iter(files)), content="")]
                spec = g.curated(p, files, sources, [])
                proof = g.proof(spec)
                self.assertEqual(spec, g.reconstruct(p, files, sources, [], proof))
                result = repo.make_files(p, files, name, old, spec)
                content = repo.BLOCK.search(result[name])[3] + "\0" + result[repo.ART]
                self.assertEqual(hashlib.sha256(content.encode()).hexdigest(), expected)
                files.update(entries(result))
                self.assertFalse(repo.make_files(p, files, name, result[name], spec))
                files.pop(sources[0]["path"])
                self.assertIsNone(reviewed.regenerate(p, files, None))

    def test_quantum_replots_reference_and_checks_consistency(self):
        p, files = inputs("quantum")
        data = {
            "hidden_system": {"location": "ZZ_15", "delta": -0.5},
            "diagnosis": {
                "location": "ZZ_15",
                "experiments": 3,
                "delta": -0.25,
                "trace": [
                    dict(step=1, mode="LOCALIZE", delta=0),
                    dict(step=2, mode="CALIBRATE", delta=-0.1),
                    dict(step=3, mode="CALIBRATE", delta=-0.25),
                ],
            },
        }
        path = "assets/results/qscope_results.json"
        files[path]["sha"] = "2" * 40

        def read(*a):
            return json.dumps(data)

        spec = reviewed.regenerate(p, files, read)
        self.assertIn("1 and 5", spec["lead"])
        self.assertIn("0.25 away", spec["caption"])
        self.assertIn(
            "stroke-dasharray",
            repo.make_files(p, files, "README.md", "", spec)[repo.ART],
        )
        data["diagnosis"]["delta"] = 12
        self.assertIsNone(reviewed.regenerate(p, files, read))
        sources = [dict(path=path, content=read())]
        with patch.object(g, "blob", read):
            self.assertIsNone(g.curated(p, files, sources, g.sample_trace(sources)))

    def test_recalculate_paired_measurements_even_when_the_direction_changes(self):
        p, files = inputs("zebra")
        files["analysis/test.py"]["sha"] = "2" * 40
        code = """def analyze_and_plot_experiment_results(control, modified_design):
    ttest_rel(control, modified_design)
    ylabel("kWh")
control_values_test2 = np.array([2, 2])
modified_design_values_test2 = np.array([2, 4])
analyze_and_plot_experiment_results(control_values_test2, modified_design_values_test2)
"""
        spec = reviewed.regenerate(p, files, lambda *_: code)
        self.assertIn("50% more", spec["caption"])
        self.assertEqual(
            spec["figure"]["points"], [["Control", 2], ["Modified design", 3]]
        )
        self.assertIsNone(
            reviewed.regenerate(p, files, lambda *_: code.replace("[2, 4]", "[2]"))
        )

    def test_update_a_shear_from_the_scene_only(self):
        p, files = inputs("math")
        path = next(f for f in files if f.endswith("scenes.py"))
        files[path]["sha"] = "2" * 40
        code = """class ShearTransformation:
    def construct(self):
        self.section_header("1.8", "Shear")
        transformed.apply_matrix([[1, 3], [0, 1]])
        self.play(Transform(grid, transformed))"""
        spec = reviewed.regenerate(p, files, lambda *_: code)
        self.assertIn("(7, 2)", spec["details"][1][1])
        self.assertIsNone(
            reviewed.regenerate(p, files, lambda *_: code.replace("[0, 1]", "[1, 1]"))
        )

    def test_no_unrelated_reviewed_prose_or_unverified_figures(self):
        for key in APPROVED:
            p, files = inputs(key)
            self.assertIsNone(
                g.curated(
                    p, files, [dict(path="new.py", content="return something")], []
                )
            )
            files[next(iter(files))]["sha"] = "3" * 40
            self.assertIsNone(reviewed.regenerate(p, files, lambda *_: "broken()"))

    def test_test_cases_follow_new_lines_and_include_an_implementation(self):
        for path, source, impl in [
            (
                "test_scale.py",
                "assert scale_size(5) == 10\nassert scale_size(6) == 12",
                "def scale_size(width):\n    return width * 2",
            ),
            (
                "scale.spec.ts",
                "expect(scale_size(5)).toBe(10);\nexpect(scale_size(6)).toBe(12);",
                "function scale_size(x) {return x * 2;}",
            ),
            (
                "tests/area.rs",
                "assert_eq!(scale_size(5), 10);\nassert_eq!(scale_size(6), 12);",
                "fn scale_size(x:i32) -> i32 {x * 2}",
            ),
        ]:
            src = [
                {"path": path, "content": source, "added": [2]},
                dict(path="src/main" + path[path.rindex(".") :], content=impl),
            ]
            files = entries({s["path"]: s["content"] for s in src})
            spec = g.curated(PROJ, files, src, [])
            self.assertEqual(len(spec["sources"]), 2)
            self.assertEqual(spec["figure"]["steps"][-1][1], ["12"])
            self.assertIn(
                ">12<", repo.make_files(PROJ, files, "README.md", "", spec)[repo.ART]
            )
            with self.assertRaises(ValueError):
                g.reconstruct(
                    PROJ, files, src, [], dict(kind="derived", digest="invalid")
                )

    def test_formula_must_agree_with_expectation(self):
        case = dict(path="test_units.py", content="assert double_size(7) == 14")
        code = dict(path="units.py", content="def double_size(width):return width*2")
        spec = features.test_example(PROJ, [case, code])
        self.assertIn("x × 2", spec["figure"]["steps"][1][1])
        case["content"] = "assert double_size(7) == 18"
        self.assertIsNone(features.test_example(PROJ, [case, code]))

    def test_sensitive_and_dynamic_values_do_not_become_examples(self):
        for case in (
            "assert use_token(12) == 4",
            "assert add_one(get_value()) == 4",
            'assert scale_size("email") == 42',
            "assert scale_size(10) == 10",
        ):
            self.assertIsNone(
                features.test_example(PROJ, [dict(path="test_scale.py", content=case)])
            )

    def test_records_follow_real_steps(self):
        sources = [
            dict(
                path="benchmark/results.json",
                content=json.dumps(
                    [dict(step=i, height=v) for i, v in enumerate([2, 8, 5], 5)]
                ),
            )
        ]
        spec = g.curated(PROJ, {}, sources, g.sample_trace(sources))
        self.assertEqual(spec["figure"]["points"], [["5", 2], ["6", 8], ["7", 5]])
        self.assertIn("8 at step 6", spec["alt"])

    def test_only_explain_verified_operations_from_changed_code(self):
        text = """def moving_average(readings, window):
    totals = []
    for end in range(window, len(readings) + 1):
        samples = readings[end-window:end]
        totals.append(sum(samples) / window)
    return totals"""
        src = [dict(path="src/forecast.py", content=text, added=[4, 5])]
        record = dict(
            RECORD,
            title="Moving average",
            figure_title="How moving_average works",
            lead="The moving average uses a window of consecutive readings.",
            caption="Each window produces one average from the readings.",
            evidence="moving_average",
            input_value="readings window",
            action_value="moving_average",
            output_value="totals",
            first_label="Take a slice",
            second_label="Compute the mean",
            first_detail="Each window selects consecutive samples from the readings.",
            second_detail="The sum of the samples divided by the window size goes into totals.",
        )
        proposal = dict(
            kind="flow",
            record=record,
            quotes=[
                "samples = readings[end-window:end]",
                "totals.append(sum(samples) / window)",
            ],
        )
        spec = g.reconstruct(PROJ, {}, src, [], proposal)
        self.assertEqual(spec["figure"]["steps"][0][1], ["readings", "window"])
        with self.assertRaises(ValueError):
            g.reconstruct(
                PROJ,
                {},
                src,
                [],
                dict(proposal, quotes=["unverified function", "return totals"]),
            )
        for edit in [
            dict(action_value="moving_avera"),
            dict(output_value="totals..."),
            dict(output_value="window"),
            dict(input_value="air temperatures"),
            dict(lead="Run npm run forecast for window readings."),
            dict(first_detail="The readings and window make this 80% faster."),
            dict(second_detail=record["first_detail"]),
        ]:
            with self.assertRaises(ValueError):
                g.reconstruct(
                    PROJ, {}, src, [], dict(proposal, record=dict(record, **edit))
                )

    def test_no_recursion_into_tools_or_minified_assets(self):
        self.assertEqual(
            g.source_paths(
                entries(
                    {
                        "docs/plot.min.js": "drawing",
                        "tools/illustrate/test_quality.py": "test",
                        "docs/main.js": "content",
                    }
                )
            ),
            {"docs/main.js"},
        )
