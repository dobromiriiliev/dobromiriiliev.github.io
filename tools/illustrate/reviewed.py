"""Trusted templates and recomputable examples. Project files are untrusted data."""

import ast
import hashlib
import json
import re
from copy import deepcopy
from pathlib import Path
from statistics import mean
from repo import safe_file, require

GUIDES = {
    int(k): v
    for k, v in json.loads(
        Path(__file__).with_name("reviewed.json").read_text()
    ).items()
}


def applicable(p, paths):
    guide = GUIDES.get(p.number)
    return bool(guide and set(paths).intersection(guide["inputs"]))


def regenerate(p, files, read):
    """Reuse approved prose only for reviewed inputs. Recalculate mutable facts."""
    guide = GUIDES.get(p.number)
    if not guide:
        return None
    spec = deepcopy(guide["template"])
    inputs = guide["inputs"]
    if not all(f in files and safe_file(f, files[f]) for f in inputs):
        return None
    changed = {k for k, v in inputs.items() if files[k]["sha"] != v}
    if changed:
        # New code in other files must go through feature extraction, never reuse
        # an old explanation solely because the repository happens to match.
        update = UPDATES.get(guide["example"])
        if not update or not changed.issubset(update[0]):
            return None
        try:
            update[1](spec, lambda f: read(p, files[f]))
        except (
            SyntaxError,
            ValueError,
            IndexError,
            TypeError,
            KeyError,
            OverflowError,
            RecursionError,
            AttributeError,
            ZeroDivisionError,
        ):
            return None
    return dict(spec, id=p.number, head=p.head)


def number(x):
    require(type(x) in (float, int) and abs(x) < 1e9, "Invalid observation")
    return x


def fmt(x):
    return f"{x:.6g}".replace("-", "−")


def quantum(spec, read):
    data = json.loads(read("assets/results/qscope_results.json"))
    target = number(data["hidden_system"]["delta"])
    pair = re.fullmatch(r"ZZ_(\d)(\d)", data["hidden_system"]["location"])
    rows = data["diagnosis"]["trace"]
    n = len(rows)
    diagnosis = data["diagnosis"]
    require(
        diagnosis.get("location") == data["hidden_system"]["location"]
        and diagnosis.get("experiments") == n
        and n
        and diagnosis.get("delta") == rows[-1]["delta"],
        "Inconsistent run",
    )
    require(pair and 3 <= n <= 10 and pair[1] != pair[2], "Unsupported trace")
    points = [
        [str(i), number(row["delta"])]
        for i, row in enumerate(rows, 1)
        if row["step"] == i and row["mode"] in ("LOCALIZE", "CALIBRATE")
    ]
    require(len(points) == n and len({v for _, v in points}) > 1, "Invalid trace")
    split = next((i for i, r in enumerate(rows) if r["mode"] == "CALIBRATE"), 0)
    require(
        split and all(r["mode"] == "CALIBRATE" for r in rows[split:]),
        "Unsupported phases",
    )
    first, final = points[0][1], points[-1][1]
    spec["figure"].update(points=points, reference=target)
    spec["lead"] = (
        f"I set the simulated change between qubits {pair[1]} and {pair[2]} to {fmt(target)}. How close did Q-Scope get in {n} experiments?"
    )
    spec["alt"] = (
        f"The estimate moves from {fmt(first)} to {fmt(final)} in {n} rounds. The simulated change is {fmt(target)}."
    )
    spec["caption"] = (
        f"The dashed line marks the simulated change. The final estimate is {fmt(abs(target-final))} away."
    )
    spec["details"] = [
        [
            "Find the link",
            f"The last localization round is round {split}. Its estimate is {fmt(points[split-1][1])}.",
        ],
        [
            "Measure the change",
            f"Calibration starts in round {split+1}. The last measurement puts the estimate at {fmt(final)}.",
        ],
    ]


def propulsion(spec, read):
    text = read("analysis/test.py")
    require(
        "kWh" in text
        and "ttest_rel(control, modified_design)" in text
        and "analyze_and_plot_experiment_results(control_values_test2, modified_design_values_test2)"
        in text,
        "Expected paired energy measurements",
    )
    values = {}
    for node in ast.parse(text).body:
        if (
            isinstance(node, ast.Assign)
            and len(node.targets) == 1
            and isinstance(node.targets[0], ast.Name)
        ):
            name = node.targets[0].id
            if name not in ("control_values_test2", "modified_design_values_test2"):
                continue
            call = node.value
            require(
                name not in values
                and isinstance(call, ast.Call)
                and ast.unparse(call.func) == "np.array"
                and len(call.args) == 1
                and not call.keywords,
                "Expected one literal array",
            )
            seq = ast.literal_eval(call.args[0])
            require(
                isinstance(seq, list)
                and 2 <= len(seq) <= 10000
                and all(number(v) > 0 for v in seq),
                "Invalid series",
            )
            values[name] = seq
    a, b = values["control_values_test2"], values["modified_design_values_test2"]
    n = len(a)
    require(n == len(b), "Unpaired observations")
    x, y = mean(a), mean(b)
    lower = sum(mod < control for control, mod in zip(a, b))
    spec["lead"] = (
        f"We tested the motor controller in {n} paired trials. How much energy did the modified design use on average?"
    )
    spec["figure"]["points"] = [["Control", x], ["Modified design", y]]
    spec["alt"] = (
        f"The control averaged {fmt(x)} kWh per trial. The modified design averaged {fmt(y)} kWh."
    )
    result = (
        f"{fmt(abs((y-x)/x*100))}% {'less' if y<x else 'more'} energy"
        if y != x
        else "the same amount of energy"
    )
    spec["caption"] = (
        f"The modified design used {result} on average. The bars start at zero."
    )
    spec["details"] = [
        [
            "Pair the readings",
            f"The modified design used less energy in {lower} of the {n} matched trials.",
        ],
        [
            "Compare the means",
            f"The two averages differ by {fmt(abs(x-y))} kWh per trial. The control mean is the baseline.",
        ],
    ]


def shear(spec, read):
    text = read(
        "src/math1554_visuals/chapter01/section_01_08_linear_transformations/scenes.py"
    )
    scene = next(
        (
            n
            for n in ast.parse(text).body
            if isinstance(n, ast.ClassDef) and n.name == "ShearTransformation"
        ),
        None,
    )
    require(
        scene and 'section_header("1.8"' in ast.get_source_segment(text, scene),
        "Unexpected scene",
    )
    calls = [
        c
        for c in ast.walk(scene)
        if isinstance(c, ast.Call)
        and isinstance(c.func, ast.Attribute)
        and c.func.attr == "apply_matrix"
    ]
    require(len(calls) == 1, "Ambiguous shear")
    mat = ast.literal_eval(calls[0].args[0])
    require(
        len(mat) == 2 and len(mat[0]) == 2 and mat[0][0] == 1 and mat[1] == [0, 1],
        "Not a horizontal shear",
    )
    k = number(mat[0][1])
    require(
        k != 0
        and "Transform(grid, transformed)" in ast.get_source_segment(text, scene),
        "Unexpected transformation",
    )
    spec["details"][1][
        1
    ] = f"The top row of the matrix is (1, {fmt(k)}). It sends (1, 2) to ({fmt(1+2*k)}, 2), while every point on the horizontal axis stays put."


def folding(spec, read):
    text = read("FreeEnergyStates.py")
    # Permit new example sequences and lookup values, only with unchanged scoring logic.
    module = ast.parse(text)
    masked = text
    for a in ast.walk(module):
        if (
            isinstance(a, ast.Assign)
            and len(a.targets) == 1
            and isinstance(a.targets[0], ast.Name)
            and a.targets[0].id in ("hydrophobic", "charge", "protein_sequence")
        ):
            masked = masked.replace(ast.get_source_segment(text, a.value), "...", 1)
    require(
        hashlib.sha256(masked.encode()).hexdigest()
        == "64ab226446c3cffca067bc0e062952007fbabb9e5409b6cebc33ca1b14da958f",
        "Scoring rules changed",
    )
    literals = {
        a.targets[0].id: ast.literal_eval(a.value)
        for a in ast.walk(module)
        if isinstance(a, ast.Assign)
        and len(a.targets) == 1
        and isinstance(a.targets[0], ast.Name)
        and a.targets[0].id in ("hydrophobic", "charge", "protein_sequence")
    }
    s = literals["protein_sequence"]
    require(re.fullmatch("[ACDEFGHIKLMNPQRSTVWY]{5,18}", s), "Unsupported sequence")
    h = literals["hydrophobic"]
    c = literals["charge"]
    require(
        all(type(v) is bool for v in h.values())
        and all(number(v) in (-1, 0, 1) for v in c.values()),
        "Invalid scoring tables",
    )
    adjacent = sum(h.get(a, False) and h.get(b, False) for a, b in zip(s, s[1:]))
    products = [c.get(a, 0) * c.get(b, 0) for a, b in zip(s, s[4:])]
    hyd = -0.2 * adjacent if adjacent else 0
    charge = 0.1 * sum(products)
    score = round(hyd + charge, 8)
    spec["lead"] = (
        f"How does the teaching model score the example sequence {s}? Each pair contributes according to its position and residue properties."
    )
    spec["figure"].update(
        title=f"Scoring the example sequence {s}",
        steps=[
            ["Adjacent pairs", [f"{adjacent} matches", fmt(hyd)]],
            [
                "Four positions apart",
                [f"{sum(bool(v) for v in products)} charged pairs", fmt(charge)],
            ],
            ["Total score", [fmt(score)]],
        ],
    )
    spec["alt"] = (
        f"Adjacent pairs contribute {fmt(hyd)} and charges contribute {fmt(charge)}, for a total of {fmt(score)}."
    )
    spec["details"] = [
        [
            "Check neighbors",
            "Each adjacent pair that passes both hydrophobicity checks contributes −0.2. Every residue starts with its native flag off.",
        ],
        [
            "Check charges",
            "The model multiplies the charges four positions apart, scales the product by 0.1 and adds it to the score.",
        ],
    ]


UPDATES = {
    "quantum": ({"assets/results/qscope_results.json"}, quantum),
    "zebra": ({"analysis/test.py"}, propulsion),
    "fold": ({"FreeEnergyStates.py"}, folding),
    "math": (
        {
            "src/math1554_visuals/chapter01/section_01_08_linear_transformations/scenes.py"
        },
        shear,
    ),
}


def benchmark(p, files):
    """Read-only source-only preview pinned to the inspected Q-Scope CLI."""
    path = "src/qscope/cli.py"
    if files.get(path, {}).get("sha") != GUIDES[p.number]["inputs"][path]:
        return None
    return dict(
        id=p.number,
        head=p.head,
        title="Q-Scope",
        lead="What happens to the rows from a Q-Scope benchmark? The command summarizes them once, then uses that same summary for the saved JSON and the plot.",
        sources=[["Benchmark command", path]],
        figure=dict(
            kind="flow",
            title="From benchmark trials to a plot",
            steps=[
                ["Run trials", ["run_benchmark", "Trial rows"]],
                ["Summarize", ["summarize", "One summary"]],
                ["Save and plot", ["write_json", "plot_benchmark"]],
            ],
        ),
        caption="The plot and the JSON file share one input. The command also prints that summary as JSON.",
        alt="The benchmark returns rows. The command summarizes those rows, writes the summary as JSON and passes it to the plotting function.",
        details=[
            [
                "Run the trials",
                "The command loads the configuration and builds the experiment components. It passes them to run_benchmark along with the requested trial count.",
            ],
            [
                "Reuse the summary",
                "The command passes the rows to summarize. It sends the return value to both write_json and plot_benchmark.",
            ],
        ],
    )
