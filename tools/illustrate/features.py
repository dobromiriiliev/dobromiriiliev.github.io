"""Build reproducible examples from tests and recorded results, without running a project."""

import ast
import json
import math
import re
from pathlib import Path
from repo import esc, require

NAME = r"[a-zA-Z][a-zA-Z0-9_]{2,50}"
RESTRICT = re.compile(
    r"(?i)(?:secret|password|private|token|user.?id|address|phone|email|api.?key|credential|auth|cookie|^sk-|^gh[pousr]_)"
)


def words(value):
    return re.sub(r"(?<=[a-z])(?=[A-Z])", " ", value).replace("_", " ").strip().lower()


def display(value):
    if type(value) in (int, float) and math.isfinite(value) and abs(value) < 1e10:
        return str(value)
    if type(value) is bool:
        return "true" if value else "false"
    if (
        isinstance(value, str)
        and re.fullmatch(r"[a-zA-Z0-9 ._-]{1,17}", value)
        and not RESTRICT.search(value)
        and not re.search(r"\d{6}|[a-f0-9]{12}", value, re.I)
    ):
        return "“" + value + "”"
    raise ValueError("Need an ordinary public example")


def cases(source):
    path = Path(source["path"])
    content = source["content"]
    if path.suffix == ".py":
        try:
            module = ast.parse(content)
        except (SyntaxError, ValueError, RecursionError):
            return
        for n in ast.walk(module):
            if (
                isinstance(n, ast.Assert)
                and isinstance(n.test, ast.Compare)
                and len(n.test.ops) == 1
                and isinstance(n.test.ops[0], ast.Eq)
            ):
                call, expected = n.test.left, n.test.comparators[0]
            elif (
                isinstance(n, ast.Call)
                and isinstance(n.func, ast.Attribute)
                and n.func.attr == "assertEqual"
                and len(n.args) >= 2
            ):
                call, expected = n.args[:2]
            else:
                continue
            if (
                not isinstance(call, ast.Call)
                or not isinstance(call.func, ast.Name)
                or call.keywords
                or not 1 <= len(call.args) <= 2
            ):
                continue
            try:
                yield call.func.id, [
                    ast.literal_eval(a) for a in call.args
                ], ast.literal_eval(expected), n.lineno
            except (ValueError, TypeError, RecursionError):
                continue
    elif path.suffix in (".ts", ".js", ".tsx", ".jsx", ".mjs", ".rs"):
        # Read only whole, simple literal assertions. Never interpret expressions.
        for line, s in enumerate(content.splitlines(), 1):
            m = re.fullmatch(
                r"\s*expect\((\w+)\(([^()]*)\)\)\.to(?:Be|Equal)\(([^()]*)\);?\s*", s
            )
            if not m:
                m = re.fullmatch(
                    r"\s*(?:assert\.(?:equal|strictEqual)|assert_eq!)\((\w+)\(([^()]*)\),\s*([^()]*)\);?\s*",
                    s,
                )
            if not m:
                continue
            try:
                args = json.loads("[" + m[2] + "]")
                if 1 <= len(args) <= 2:
                    yield m[1], args, json.loads(m[3]), line
            except (ValueError, RecursionError):
                continue


def test_example(p, sources):
    for src in sources:
        if not re.search(
            r"(?i)(?:^|[/_.-])(?:tests?|spec|examples?|__tests__)(?:[/_.-]|$)",
            src["path"],
        ):
            continue
        found = sorted(
            cases(src), key=lambda x: (x[3] not in src.get("added", []), x[3])
        )
        for name, args, value, line in found:
            if "added" in src and line not in src["added"]:
                continue
            if not re.fullmatch(NAME, name) or RESTRICT.search(name):
                continue
            try:
                inputs = [display(a) for a in args]
                output = display(value)
                label = words(name)
                if (
                    len(label.split()) < 2
                    or len(label) > 40
                    or any(len(s) > 21 for s in [*inputs, output])
                ):
                    continue
                if inputs == [output]:
                    continue
                call = name + "(" + ", ".join(inputs) + ")"
                esc(call)
            except (ValueError, OverflowError):
                continue
            parts = [name]
            if len(name) > 20:
                import textwrap

                parts = textwrap.wrap(label, width=20, break_long_words=False)
            if len(parts) > 3 or any(len(x) > 20 for x in parts):
                continue
            titles = label[:1].upper() + label[1:]
            links = [["Example test", src["path"]]]
            impl = None
            for other in sources:
                if other is not src and re.search(
                    r"\b(?:def|fn|function|const)\s+" + re.escape(name) + r"\b",
                    other["content"],
                ):
                    impl = other
                    links.append(["Implementation", other["path"]])
                    break
            spec = dict(
                id=p.number,
                head=p.head,
                title=titles,
                sources=links,
                lead=f"What should {name} return for { ' and '.join(inputs) }? The test expects {output}.",
                figure=dict(
                    kind="flow",
                    title=titles + " in a test",
                    steps=[
                        ["Inputs" if len(args) > 1 else "Input", inputs],
                        ["Function", parts],
                        ["Expected value", [output]],
                    ],
                ),
                alt=f"The test calls {call} and compares the return value with {output}.",
                caption=f"This example comes from the assertion in {Path(src['path']).name}.",
                details=[
                    [
                        "Call the function",
                        f"The test passes {' and '.join(inputs)} to {name}.",
                    ],
                    [
                        "Check the result",
                        f"The assertion fails if the return value differs from {output}.",
                    ],
                ],
            )
            return enrich_case(spec, found, name, args, value, impl)
    return None


def recorded(p, series):
    """The axis, extrema, endpoints and caption come from the very same rows."""
    candidates = [
        s
        for s in series
        if s["axis"] == "step"
        and not RESTRICT.search(s["field"])
        and re.search(r"(?i)results?|trace|benchmark|measurements?", s["path"])
    ]
    if not candidates:
        return None
    item = candidates[0]
    field = words(item["field"])
    points = item["points"]
    start, end = points[0], points[-1]
    bottom = min(points, key=lambda x: x[1])
    top = max(points, key=lambda x: x[1])

    def num(v):
        t = f"{v:.6g}"
        return str(v) if float(t).is_integer() and float(t) != v else t

    if num(bottom[1]) == num(top[1]):
        return None
    title = field.capitalize() + " by step"
    return dict(
        id=p.number,
        head=p.head,
        title=p.name,
        sources=[["Recorded measurements", item["path"]]],
        lead=f"How did {field} change across these {len(points)} recorded steps?",
        figure=dict(kind="trace", title=title, points=points),
        alt=f"{title}. The lowest value shown is {num(bottom[1])} at step {bottom[0]} and the highest is {num(top[1])} at step {top[0]}.",
        caption=f"The line begins at {num(start[1])} on step {start[0]}. The gold point marks {num(end[1])} on step {end[0]}.",
        details=[
            [
                "Read the series",
                f"Each point uses the {field} value for the step shown below it.",
            ],
            [
                "Compare the extremes",
                f"Among these observations, the low is {num(bottom[1])} at step {bottom[0]} and the high is {num(top[1])} at step {top[0]}.",
            ],
        ],
    )


def validate_flow(record, sources):
    """Require three distinct, complete, traceable stages in the same source."""
    idx = record["source"]
    require(
        type(idx) is int and 0 <= idx < len(sources) and record["trace"] == -1,
        "Choose one source and a flow diagram",
    )
    src = sources[idx]
    text = src["content"]
    anchor = record["evidence"].strip()

    def check(s):
        return re.findall(r"[a-zA-Z0-9]+", words(s))

    require(
        re.fullmatch(NAME, anchor)
        and len(anchor) >= 6
        and re.search(r"\b" + re.escape(anchor) + r"\b", text),
        "Use one exact implementation identifier",
    )
    if src.get("added") and not signature(src):
        require(
            any(
                anchor in line
                for i, line in enumerate(text.splitlines(), 1)
                if i in src["added"]
            ),
            "Anchor the example in changed code",
        )
    sig = signature(src)
    stages = tuple(record[k + "_value"] for k in ("input", "action", "output"))
    if sig:
        require(
            stages == sig and anchor == sig[1], "Use the verified function signature"
        )
    else:
        require(
            all(t in diagram_terms(src) for t in stages),
            "Use only implementation identifiers",
        )
    tokens = set(check(text))
    phrases = []
    for stage in ("input", "action", "output"):
        value = record[stage + "_value"].strip()
        label = record[stage + "_label"].strip()
        require(
            len(value) <= 18
            and len(label) <= 18
            and re.fullmatch(r"[A-Za-z][A-Za-z_ ]*[A-Za-z]", value)
            and re.fullmatch(r"[A-Za-z][A-Za-z ]*", label)
            and value == record[stage + "_value"]
            and not RESTRICT.search(value),
            "Use complete short names without code, commands, punctuation or ellipses",
        )
        parts = check(value)
        require(
            all(w in tokens for w in parts) and any(len(w) > 2 for w in parts),
            "Each value must use complete words or an identifier in the same file",
        )
        require(
            not re.search(
                r"(?:^| )(?:and|the|a|in|to|of|for|is|from|with|on|by|or)$", value, re.I
            ),
            "Finish each phrase",
        )
        phrases.append(" ".join(parts))
    require(len(set(phrases)) == 3, "The input, operation and result must differ")
    require(
        set(check(anchor)) & set(check(" ".join(phrases))),
        "Name the actual operation in the diagram",
    )
    for key in (
        "title",
        "lead",
        "caption",
        "figure_title",
        "first_label",
        "second_label",
        "first_detail",
        "second_detail",
    ):
        plain = record[key]
        require(
            not re.search(
                r"(?i)(?:\.\.\.|…|`|\b(?:sudo|pip install|npm run|manim -|run the command|curl |chmod |password|token)\b|[\\/$=]|(?:\w+\.)+(?:py|js|ts|sh|json|com|org)\b)",
                plain,
            ),
            "Do not generate paths, commands, fragments or sensitive text",
        )
        if key in ("lead", "caption", "first_detail", "second_detail"):
            require(
                plain.endswith((".", "?")) and len(plain.split()) >= 5,
                "Write complete sentences",
            )
            require(
                len(set(check(plain)) & {t for t in tokens if len(t) >= 4})
                >= (1 if key == "caption" else 2),
                "Explain operations visible in this source",
            )
        for word in re.findall(r"\b\w+_\w+\b|\b[a-z]+[A-Z]\w*\b", plain):
            require(word in text, "Never invent a function name")
    require(
        len(
            {
                record[k].casefold()
                for k in ("lead", "caption", "first_detail", "second_detail")
            }
        )
        == 4,
        "Avoid repeated prose",
    )
    require(
        record["first_label"].casefold() != record["second_label"].casefold(),
        "Use distinct steps",
    )


def diagram_terms(src):
    """Give the writer a closed vocabulary of implementation identifiers."""
    ignore = set(
        "return async false true import const require function export from def for class range with public private self this print and not append else yield var let while try int static string void enum new none float type list include double raise break except default continue".split()
    )
    text = src["content"]
    if src.get("added"):
        lines = text.splitlines()
        text = "\n".join(lines[n - 1] for n in src["added"]) + "\n" + text
    text = re.sub(r"(?m)(?:#|//).*|\"[^\"\n]*\"|'[^'\n]*'", " ", text)
    return list(
        dict.fromkeys(
            t
            for t in re.findall(r"\b[a-zA-Z][A-Za-z_]{2,17}\b", text)
            if t.lower() not in ignore
            and not t.endswith("_")
            and not RESTRICT.search(t)
        )
    )[:64]


def signature(src):
    """Where possible, derive all three stages from a changed Python function."""
    if not src["path"].endswith(".py"):
        return None
    try:
        node = ast.parse(src["content"])
    except (ValueError, SyntaxError, RecursionError):
        return None
    terms = diagram_terms(src)
    for fn in node.body:
        if (
            not isinstance(fn, ast.FunctionDef)
            or fn.name not in terms
            or len(fn.name) < 6
            or fn.decorator_list
        ):
            continue
        if src.get("added") and not any(
            fn.lineno <= i <= fn.end_lineno for i in src["added"]
        ):
            continue
        if fn.args.kwarg or fn.args.vararg or fn.args.posonlyargs or fn.args.kwonlyargs:
            continue
        args = [a.arg for a in fn.args.args]
        if not 1 <= len(args) <= 2 or not all(a in terms for a in args):
            continue
        ret = [n.value for n in ast.walk(fn) if isinstance(n, ast.Return)]
        if (
            len(ret) == 1
            and isinstance(ret[0], ast.Name)
            and ret[0].id in terms
            and ret[0].id not in args
            and len(" ".join(args)) <= 18
        ):
            return " ".join(args), fn.name, ret[0].id
    return None


def arithmetic_case(source, name, args, value):
    """Validate a literal expectation against a small, side-effect-free formula."""
    if (
        not source["path"].endswith(".py")
        or len(args) != 1
        or type(args[0]) not in (int, float)
        or type(value) not in (int, float)
    ):
        return None
    from examples import calculate, numeric

    try:
        functions = [
            a
            for a in ast.parse(source["content"]).body
            if isinstance(a, ast.FunctionDef) and a.name == name
        ]
        if len(functions) != 1:
            return None
        fn = functions[0]
        if (
            fn.decorator_list
            or len(fn.args.args) != 1
            or fn.args.kwarg
            or fn.args.vararg
            or fn.args.kwonlyargs
            or fn.args.posonlyargs
        ):
            return None
        body = fn.body[int(ast.get_docstring(fn) is not None) :]
        if (
            len(body) != 1
            or not isinstance(body[0], ast.Return)
            or not isinstance(body[0].value, ast.BinOp)
        ):
            return None
        arg = fn.args.args[0].arg
        expr = body[0].value
        if not any(isinstance(t, ast.Name) and t.id == arg for t in ast.walk(expr)):
            return None
        result = calculate(expr, arg, numeric(args[0]))
        formula = (
            re.sub(r"\b" + re.escape(arg) + r"\b", "x", ast.unparse(expr))
            .replace("*", "×")
            .replace("/", "÷")
        )
        if len(formula) > 20:
            return None
        return formula, result == value
    except (
        SyntaxError,
        ValueError,
        TypeError,
        OverflowError,
        RecursionError,
        ZeroDivisionError,
    ):
        return None


def enrich_case(spec, found, name, args, value, implementation):
    if implementation:
        calc = arithmetic_case(implementation, name, args, value)
        if calc:
            formula, matches = calc
            if not matches:
                return None
            spec["figure"]["steps"][1] = ["Formula", [formula]]
            spec["caption"] = (
                f"Here x is {args[0]}. The calculation gives {value}, matching the expected value in the test."
            )
            spec["alt"] = f"{name} applies {formula} to {args[0]} and returns {value}."
            spec["details"][0] = [
                "Read the formula",
                f"The function takes one argument, shown as x in the expression {formula}.",
            ]
    for fname, other, expected, _ in found:
        if (
            fname != name
            or len(other) != len(args)
            or other == args
            or expected == value
        ):
            continue
        try:
            pair = ", ".join(display(a) for a in other)
            expected_text = display(expected)
        except (ValueError, OverflowError):
            continue
        if implementation:
            calc = arithmetic_case(implementation, name, other, expected)
            if calc and not calc[1]:
                return None
        spec["details"][1] = [
            "Compare a second case",
            f"The same test file also checks {name}({pair}). That call is expected to return {expected_text}.",
        ]
        break
    return spec
