"""Reconstruct small examples as data. Never import or run the project's code."""

import ast
import math
import operator
import re

OPS = {
    ast.Add: ("+", operator.add),
    ast.Sub: ("−", operator.sub),
    ast.Mult: ("×", operator.mul),
    ast.Div: ("÷", operator.truediv),
}


def numeric(value):
    if (
        type(value) not in (int, float)
        or not abs(value) < 10**10
        or not math.isfinite(value)
    ):
        raise ValueError("Unsupported number")
    return value


def literal(node):
    if isinstance(node, ast.Constant):
        return numeric(node.value)
    if isinstance(node, ast.UnaryOp) and isinstance(node.op, ast.USub):
        return -literal(node.operand)
    raise ValueError("Need a numerical literal")


def calculate(node, name, value, depth=0):
    if depth > 6:
        raise ValueError("Expression too complex")
    if isinstance(node, ast.Name) and node.id == name:
        return value
    if not isinstance(node, ast.BinOp) or type(node.op) not in OPS:
        return literal(node)
    left = calculate(node.left, name, value, depth + 1)
    right = calculate(node.right, name, value, depth + 1)
    return numeric(OPS[type(node.op)][1](left, right))


def calls(tree, function):
    """Only literal calls or unmodified loop variables over a list of literals."""
    for n in ast.walk(tree):
        if (
            isinstance(n, ast.Call)
            and isinstance(n.func, ast.Name)
            and n.func.id == function
            and len(n.args) == 1
            and not n.keywords
        ):
            try:
                yield literal(n.args[0])
            except ValueError:
                pass
        if (
            isinstance(n, ast.For)
            and isinstance(n.target, ast.Name)
            and isinstance(n.iter, (ast.Tuple, ast.List))
            and len(n.body) == 1
            and isinstance(n.body[0], ast.Expr)
            and not any(isinstance(t, ast.NamedExpr) for t in ast.walk(n.body[0]))
        ):
            for c in ast.walk(n.body[0]):
                if (
                    isinstance(c, ast.Call)
                    and isinstance(c.func, ast.Name)
                    and c.func.id == function
                    and len(c.args) == 1
                    and isinstance(c.args[0], ast.Name)
                    and c.args[0].id == n.target.id
                    and not c.keywords
                ):
                    yield from (literal(el) for el in n.iter.elts)
                    break


def conversion(sources):
    # Restrict the fast path to a single, unambiguous, one-variable conversion.
    files = [(idx, f) for idx, f in enumerate(sources) if f["path"].endswith(".py")]
    if len(files) != 1 or len(sources) != 1:
        return None
    idx, f = files[0]
    try:
        tree = ast.parse(f["content"])
        defs = [n for n in tree.body if isinstance(n, ast.FunctionDef)]
        if len(defs) != 1:
            return None
        fn = defs[0]
        match = re.fullmatch("([a-z]{2,16})_to_([a-z]{2,16})", fn.name)
        if (
            not match
            or fn.decorator_list
            or len(fn.args.args) != 1
            or fn.args.vararg
            or fn.args.kwarg
            or fn.args.kwonlyargs
            or fn.args.posonlyargs
        ):
            return None
        src, dst = match.groups()
        body = fn.body[int(ast.get_docstring(fn) is not None) :]
        if len(body) != 1 or not isinstance(body[0], ast.Return):
            return None
        expr = body[0].value
        name = fn.args.args[0].arg
        if not isinstance(expr, ast.BinOp) or not any(
            isinstance(t, ast.Name) and t.id == name for t in ast.walk(expr)
        ):
            return None
        values = list(calls(tree, fn.name))
        if not values:
            return None
        x = values[len(values) // 2]
        result = calculate(expr, name, x)
        # Format only the allowlisted expression that was just checked.
        formula = re.sub(r"\b" + re.escape(name) + r"\b", "x", ast.unparse(expr))
        formula = formula.replace("*", "×").replace("/", "÷").replace("-", "−")
        incoming, outgoing = f"{x:.10g}", f"{result:.10g}"
        if max(len(formula), len(incoming), len(outgoing)) > 18:
            return None
        title = src.capitalize() + " to " + dst.capitalize()
        lead = (ast.get_docstring(fn) or "").strip()
        if not (
            0 < len(lead) <= 160
            and lead.isprintable()
            and re.fullmatch(r"[\w .,'°()-]+", lead)
        ):
            lead = f"The function {fn.name} converts a value in {src} to its equivalent in {dst}."
        caption = f"For x = {incoming}, the conversion gives {outgoing}."
        return dict(
            title=title,
            lead=lead,
            source=idx,
            trace=-1,
            evidence="def " + fn.name,
            figure_title=title,
            alt=f"{src.capitalize()} input {incoming}. Formula {formula}. {dst.capitalize()} output {outgoing}.",
            input_label=src.capitalize(),
            input_value=incoming,
            action_label="Formula",
            action_value=formula,
            output_label=dst.capitalize(),
            output_value=outgoing,
            caption=caption,
            first_label="Input",
            first_detail=f"The example passes {incoming} to {fn.name} as the argument {name}.",
            second_label="Calculation",
            second_detail=f"Substitute {incoming} for x in {formula} to get {outgoing}.",
        )
    except (
        SyntaxError,
        ValueError,
        ZeroDivisionError,
        OverflowError,
        RecursionError,
        TypeError,
    ):
        return None
