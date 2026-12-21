"""Embed a data-only view of an illustrated example in the same atomic pair."""

import base64
import hashlib
import json
import re
from pathlib import Path
from visuals import render, plain, require

TEMPLATES = {
    int(k): v["template"]
    for k, v in json.loads(
        Path(__file__).with_name("reviewed.json").read_text()
    ).items()
}
KEYS = ("lead", "alt", "caption", "details", "figure")
META = re.compile(r'<metadata id="portfolio-v1">([A-Za-z0-9+/=]{4,32000})</metadata>')


def payload(number, path, inner, spec):
    return dict(
        id=number,
        readme=path,
        body=hashlib.sha256(inner.encode()).hexdigest(),
        **{key: spec[key] for key in KEYS}
    )


def pack(svg, data):
    # The original six pairs predate embedded data. Keep them byte-identical.
    original = TEMPLATES.get(data["id"])
    if original and all(data[key] == original[key] for key in KEYS):
        return svg
    raw = json.dumps(
        data, ensure_ascii=False, sort_keys=True, separators=(",", ":"), allow_nan=False
    ).encode()
    require(len(raw) <= 24000 and svg.endswith("</svg>\n"), "Unexpected diagram")
    return (
        svg[:-7]
        + '<metadata id="portfolio-v1">'
        + base64.b64encode(raw).decode()
        + "</metadata>\n</svg>\n"
    )


def read(number, path, inner, svg):
    """Only recover bounded data. Reject unrecognized or edited artwork."""
    match = META.search(svg)
    if not match:
        require(number in TEMPLATES, "Missing feature data")
        spec = TEMPLATES[number]
    else:
        spec = json.loads(base64.b64decode(match[1], validate=True))
    expected = payload(number, path, inner, spec)
    if match:
        require(spec == expected, "Guide does not match its README or repository")
    plain(expected["lead"], 440)
    plain(expected["caption"], 450)
    plain(expected["alt"], 320)
    require(1 <= len(expected["details"]) <= 4, "Missing details")
    for label, text in expected["details"]:
        plain(label, 56)
        plain(text, 600)
    # The values may include escaped Markdown delimiters in the README.
    for value in [
        expected["lead"],
        expected["caption"],
        expected["alt"],
        *(s for pair in expected["details"] for s in pair),
    ]:
        require(
            value.replace("*", r"\*").replace("|", r"\|") in inner,
            "Explanation does not match",
        )
    require(
        pack(render(expected["figure"], expected["alt"]), expected) == svg,
        "Unrecognized artwork",
    )
    return expected
