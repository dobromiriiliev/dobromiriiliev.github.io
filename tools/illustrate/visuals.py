"""Static, accessible figures in the style of the public project READMEs."""

from html import escape as esc
import math
import re

SKY, GOLD, INK, PALE = "#58dcfa", "#ffd184", "#f3f8ff", "#b6cde7"
GRID = """<defs>
  <linearGradient id="ocean" x1="0" x2="1" y1="0" y2="0.2"><stop stop-color="#09192e"/><stop offset=".48" stop-color="#102c4b"/><stop offset="1" stop-color="#091c34"/></linearGradient>
  <pattern id="grid" width="24" height="24" x="0" y="2" patternUnits="userSpaceOnUse"><path d="M24 0H0V24" fill="none" stroke="#a5dcff" stroke-width="1" opacity=".12"/></pattern>
</defs>
<rect width="960" height="316" rx="9" fill="url(#ocean)"/>
<rect width="960" height="316" rx="9" fill="url(#grid)"/>"""


def require(ok, why):
    if not ok:
        raise ValueError(why)


def plain(value, limit=350):
    require(
        isinstance(value, str) and 0 < len(value.strip()) <= limit,
        "Missing or oversized text",
    )
    require(
        value.isprintable()
        and not re.search(
            r"(?i)(?:https?://|www\.|/users/|/home/|\\users\\|(?:gh[pousr]_|github_pat_|sk-)[\w-]{10,}|"
            r"AKIA[A-Z0-9]{16}|private key|password\s*[=:]|\w+@\w+\.\w+|api[_-]?key\s*[=:]|"
            r"\b[0-9a-f]{32,}\b|[a-z0-9_+-]{56,})",
            value,
        ),
        "Unsupported, personal or sensitive text",
    )
    return value.strip()


def label(x, y, text, size=20, color=INK, anchor="middle", bold=False):
    return (
        f'<text x="{x:.2f}" y="{y:.2f}" text-anchor="{anchor}" font-size="{size}" '
        f'font-weight="{600 if bold else 400}" fill="{color}">{esc(plain(text, 64))}</text>'
    )


def workflow(spec):
    steps = spec["steps"]
    require(len(steps) == 3, "Supply three concrete stages")
    chunks = [label(480, 46, spec["title"], 26, bold=True)]
    for i, (name, rows) in enumerate(steps):
        x = 162 + i * 318
        require(
            isinstance(rows, list) and 1 <= len(rows) <= 3,
            "Each step needs 1 to 3 lines",
        )
        color = [PALE, GOLD, SKY][i]
        chunks.append(label(x, 111, plain(name, 20), 22, color, bold=True))
        chunks.append(
            f'<path d="M{x - 98} 132h196" stroke="{color}" opacity=".65" stroke-width="2"/>'
        )
        for j, row in enumerate(rows):
            chunks.append(
                label(x, 218 + (j - (len(rows) - 1) / 2) * 37, plain(row, 22), 21)
            )
        if i < 2:
            chunks.append(
                f'<path d="M{x + 139} 208h39l-10 -10m10 10l-10 10" stroke="{SKY}" stroke-width="3" fill="none"/>'
            )
    return chunks


def chart(spec):
    series = spec["points"]
    require(isinstance(series, list) and 2 <= len(series) <= 10, "Use 2 to 10 values")
    for name, v in series:
        plain(name, 18)
        require(
            type(v) in (int, float) and math.isfinite(v) and abs(v) < 1e14,
            "Invalid observation",
        )
    values = [v for _, v in series]
    if "reference" in spec:
        ref = spec["reference"]
        require(type(ref) in (int, float) and abs(ref) < 1e14, "Invalid reference")
        values.append(ref)
    low, high = min(0, *values), max(0, *values)
    require(high > low, "A chart needs a range")
    chunks = [label(480, 43, spec["title"], 25, bold=True)]
    if spec["kind"] == "bars":
        require(low == 0 and len(series) <= 7, "Use 2 to 7 nonnegative measurements")
        for i, (name, v) in enumerate(series):
            y = 66 + (i + 0.5) * 225 / len(series)
            w = v / high * 559
            color = SKY if v < high else GOLD
            chunks.extend(
                [
                    label(242, y + 7, name, 19, PALE, "end"),
                    f'<rect x="260" y="{y - 8:.1f}" width="{w:.2f}" height="16" rx="3" fill="{color}"/>',
                    label(272 + w, y + 7, f"{v:.5g}", 19, color, "start"),
                ]
            )
    else:
        coords = []
        raw = (high - low) / 5
        require(raw > 1e-20, "Use a larger unit scale")
        base = 10 ** math.floor(math.log10(raw))
        step = next(
            n * base for n in (1, 2, 2.5, 5, 10) if n * base >= raw * 0.99999999
        )
        lo, hi = math.floor(low / step), math.ceil(high / step)
        low, high = lo * step, hi * step
        for tick in range(lo, hi + 1):
            value = tick * step
            y = 85 + (hi - tick) * 160 / (hi - lo)
            chunks.append(
                f'<path d="M132 {y:.2f}H921" stroke="#698aad" opacity=".58"/>'
            )
            chunks.append(
                label(116, y + 6, f"{value:.4g}".replace("-", "−"), 18, PALE, "end")
            )
        if "reference" in spec:
            value = spec["reference"]
            require(
                type(value) in (float, int) and low <= value <= high,
                "Reference outside axis",
            )
            y = 85 + 160 * (high - value) / (high - low)
            chunks.append(
                f'<path d="M132 {y:.2f}H921" stroke="{GOLD}" stroke-width="2" stroke-dasharray="6 6"/>'
            )
        front = len(chunks)
        for i, (name, v) in enumerate(series):
            x, y = (
                158 + i * 718 / (len(series) - 1),
                85 + 160 * (high - v) / (high - low),
            )
            coords.append(f"{x:.2f},{y:.2f}")
            chunks.append(label(x, 287, name, 18, PALE))
            fill = GOLD if i == len(series) - 1 else SKY
            chunks.append(
                f'<circle cx="{x:.2f}" cy="{y:.2f}" r="7" stroke="#09192e" stroke-width="2" fill="{fill}"/>'
            )
        chunks.insert(
            front,
            f'<polyline points="{" ".join(coords)}" stroke="{SKY}" stroke-width="3" fill="none"/>',
        )
    return chunks


def render(spec, alt):
    kind = spec["kind"]
    if kind == "flow":
        chunks = workflow(spec)
    else:
        require(kind in ("trace", "bars"), "Unknown chart type")
        chunks = chart(spec)
    return "\n".join(
        [
            '<svg width="960" height="316" viewBox="0 0 960 316" xmlns="http://www.w3.org/2000/svg" '
            'role="img" aria-labelledby="title description" font-family="Arial, Helvetica, sans-serif">',
            f'<title id="title">{esc(plain(spec["title"], 60))}</title>',
            f'<desc id="description">{esc(plain(alt))}</desc>',
            GRID,
            *chunks,
            "</svg>",
            "",
        ]
    )
