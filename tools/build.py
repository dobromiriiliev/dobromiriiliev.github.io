"""Build the public pages, résumé and GitHub profile together."""

import argparse, json, html
from pathlib import Path
from catalog import (
    BRANCHES,
    ITEMS,
    ACCOUNT,
    NAME,
    GH,
    PAPER,
    PAPER_TITLE,
    PDF,
    WEB,
    DEGREE,
    SCHOOL,
    YEAR,
    LINKEDIN,
    BIO,
)

TOOL = Path(__file__).resolve().parent
ROOT = TOOL.parent
DOCS = ROOT / "docs"


def verify():
    assert len(BRANCHES) == 6
    assert sum(len(b["items"]) for b in BRANCHES) == len(ITEMS)
    ids = (
        list(ITEMS)
        + [b["id"] for b in BRANCHES]
        + ["work", "tree", "about", "favorites"]
    )
    assert len(ids) == len(set(ids))
    for b in BRANCHES:
        assert b["items"]
        for i in b["items"]:
            assert set(i["related"]) <= ITEMS.keys()
            assert i["id"] not in i["related"]
            for _, link in i["links"]:
                assert link.startswith("https://")


def page():
    data = dict(
        branches=BRANCHES,
        github=GH,
        linkedin=LINKEDIN,
        pdf=PDF,
        bio=BIO,
        school=SCHOOL,
        degree=DEGREE,
        year=YEAR,
        paper=PAPER,
        paperTitle=PAPER_TITLE,
    )
    intro = f'<main class="wrap"><h1>{NAME}</h1><p>{BIO}</p><p><a href="{PDF}">Résumé</a> · <a href="{GH}">GitHub</a> · <a href="{LINKEDIN}">LinkedIn</a></p>'
    for b in BRANCHES:
        intro += f'<h2>{html.escape(b["title"])}</h2>'
        for i in b["items"]:
            links = " · ".join(
                f'<a href="{link}">{label}</a>' for label, link in i["links"]
            )
            intro += f'<article id="{i["id"]}"><h3>{i["title"]}</h3><p>{i["role"]}</p><p>{i["summary"]} {i["body"]}</p>{links}</article>'
    markup = (
        (TOOL / "page.html").read_text().replace("@@GH@@", GH).replace("@@PDF@@", PDF)
    )
    markup = markup.replace("@@NOSCRIPT@@", intro + "</main>").replace(
        "@@CATALOG@@", json.dumps(data, ensure_ascii=False).replace("</", "<\\/")
    )
    (DOCS / "index.html").write_text(markup)
    (DOCS / ".nojekyll").touch()


def profile(path):
    def li(key, title=None):
        return f'[{title or ITEMS[key]["title"]}]({WEB}#{key})'

    lead = f"""# {NAME}

{BIO}

[**Open the interactive skill tree**]({WEB}) · [Project index]({WEB}#work) · [Résumé (PDF)]({WEB}{PDF}) · [LinkedIn]({LINKEDIN})

[![Explore my work in a classic desktop window with a rotatable 3D plot and six project folders]({WEB}preview.png?v=2003)]({WEB})

I built this portfolio around two of my Mac apps. {li("central")} supplied the desktop, landscape and pixel icons. {li("soundings-math")} supplied the idea for the 3D plots. Open a folder to see the projects behind it, or select a skill to find where else I used it.

## Selected work

"""
    for key in ["qscope", "atlasfs", "zebrafish", "companion"]:
        i = ITEMS[key]
        lead += f'**{li(key)}** — {i["summary"]}'
        if i["links"]:
            lead += " " + " · ".join(
                f"[{label}]({url})" for label, url in i["links"][:2]
            )
        lead += "\n\n"
    lead += "## Project folders\n\n| Field | Projects and experience |\n| --- | --- |\n"
    for b in BRANCHES:
        links = " · ".join(li(i["id"], i["short"]) for i in b["items"])
        lead += f'| [{b["title"]}]({WEB}#{b["id"]}) | {links} |\n'
    lead += f"""
## Publication

A. Goyal, D. Iliev and R. Guardado. [{PAPER_TITLE}]({PAPER}). *IEEE Underwater Technology*, 2025.

[More about me]({WEB}#about) · [Portfolio source]({GH}/{ACCOUNT}.github.io)
"""
    assert path.is_dir() and path.name in ("profile", ACCOUNT)
    (path / "README.md").write_text(lead)
    d = path / "docs"
    d.mkdir(exist_ok=True)
    (d / ".nojekyll").touch()
    (d / "index.html").write_text(f"""<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<title>{NAME} · Portfolio</title><link rel="canonical" href="{WEB}">
<script>location.replace("{WEB}"+location.search+location.hash)</script>
<noscript><meta http-equiv="refresh" content="0; url={WEB}"></noscript></head>
<body><a href="{WEB}">{NAME} · Interactive skill tree</a></body></html>
""")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--profile", type=Path)
    parser.add_argument("--html-only", action="store_true")
    args = parser.parse_args()
    verify()
    page()
    if not args.html_only:
        from resume import build

        build(DOCS)
    if args.profile:
        profile(args.profile.resolve())
