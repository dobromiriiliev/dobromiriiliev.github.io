"""Build the public pages, résumé and GitHub profile together."""

import argparse, json, html, re
from pathlib import Path
from catalog import (
    BRANCHES,
    NEW,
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

from curriculum import PATHS, COURSES

TOOL = Path(__file__).resolve().parent
ROOT = TOOL.parent
DOCS = ROOT / "docs"


def verify():
    assert len(BRANCHES) == 6
    assert sum(len(b["items"]) for b in BRANCHES) == len(ITEMS)
    ids = (
        list(ITEMS)
        + [b["id"] for b in BRANCHES]
        + ["work", "tree", "about", "favorites", "skill-index", "network"]
        + list(COURSES)
    )
    assert len(ids) == len(set(ids))
    examples = {k for c in COURSES.values() for k in c["examples"]}
    assert examples | {"club"} == set(ITEMS)

    for b in BRANCHES:
        assert b["items"]
        for i in b["items"]:
            assert i["skills"] and len(set(i["skills"])) == len(i["skills"])
            assert set(i["related"]) <= ITEMS.keys()
            assert i["id"] not in i["related"]
            for _, link in i["links"]:
                assert link.startswith("https://")


def page():
    data = dict(
        branches=BRANCHES,
        paths=PATHS,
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
    skills = {}

    def project_link(key):
        return f'<a href="#{key}">{html.escape(ITEMS[key]["short"])}</a>'

    intro += '<p><a href="#work">Project index</a> · <a href="#skill-index">Skill index</a></p><section id="work">'
    for path in PATHS:
        intro += f'<h2>{html.escape(path["title"])}</h2>'
        for course in path["courses"]:
            examples = " · ".join(project_link(key) for key in course["examples"])
            intro += f'<section id="{course["id"]}"><h3>{course["code"]} · {html.escape(course["title"])}</h3><p>{html.escape(course["idea"])}</p>{examples}</section>'
    for b in BRANCHES:
        intro += f'<h2 id="{b["id"]}">{html.escape(b["title"])}</h2>'
        for i in b["items"]:
            links = " · ".join(
                f'<a href="{html.escape(link)}">{html.escape(label)}</a>'
                for label, link in i["links"]
            )
            tags = []
            for skill in i["skills"]:
                key = "skill-" + re.sub(
                    "[^a-z0-9]+",
                    "-",
                    skill.lower().replace("+", "-plus").replace("#", "-sharp"),
                ).rstrip("-")
                entry = skills.setdefault(key, (skill, []))
                assert entry[0] == skill
                entry[1].append(project_link(i["id"]))
                tags.append(f'<a href="#{key}">{html.escape(skill)}</a>')
            related = " · ".join(project_link(key) for key in i["related"])
            intro += f'<article id="{i["id"]}"><h3>{html.escape(i["title"])}</h3><p>{html.escape(i["role"])}</p><p>{html.escape(i["summary"])} {html.escape(i["body"])}</p>{links}<p><b>Skills</b> {" · ".join(tags)}</p><p><b>Related work</b> {related}</p></article>'
    intro += '</section><h2 id="skill-index">Skill index</h2>'
    for key, (name, projects) in sorted(skills.items()):
        intro += f'<p id="{key}"><b>{html.escape(name)}</b> {" · ".join(projects)}</p>'
    markup = (
        (TOOL / "page.html").read_text().replace("@@GH@@", GH).replace("@@PDF@@", PDF)
    )
    markup = markup.replace("@@NOSCRIPT@@", intro + "</main>").replace(
        "@@CATALOG@@", json.dumps(data, ensure_ascii=False).replace("</", "<\\/")
    )
    (DOCS / "index.html").write_text(markup)
    (DOCS / ".nojekyll").touch()


def profile(path=None):
    def li(key, title=None):
        return f'[{title or ITEMS[key]["title"]}]({WEB}#{key})'

    from hashlib import sha256

    version = sha256((DOCS / "index.html").read_bytes()).hexdigest()[:12]
    lead = f"""# {NAME}

{BIO}

[**Open the interactive skill tree**]({WEB}) · [Projects]({WEB}#work) · [Skills]({WEB}#skill-index) · [Résumé (PDF)]({WEB}{PDF}) · [LinkedIn]({LINKEDIN})

[![Follow my work from programming foundations into systems, AI, modeling and media]({WEB}preview.png?v={version})]({WEB})

I grouped my work by concepts from [Georgia Tech’s CS curriculum](https://catalog.gatech.edu/programs/computer-science-bs/). These are examples of where I use the ideas, independent of my course history.

| Path | Concepts and examples |
| --- | --- |
| Systems | [Computer organization]({WEB}#cs2110) → [Systems and networks]({WEB}#cs2200) → [Operating systems]({WEB}#cs3210) |
| AI | [Search and reasoning]({WEB}#cs3600) → [Machine learning]({WEB}#cs4641) → [Deep learning]({WEB}#cs4644) |
| Modeling | [Linear algebra]({WEB}#math1554) → [Computational models]({WEB}#cx4140) → [Simulation]({WEB}#cx4230) |
| Media | [Software design]({WEB}#cs2340) → [Computer graphics]({WEB}#cs3451) → [Data visualization]({WEB}#cs4460) |
"""
    if NEW:
        lead += "\n## New public projects\n\n"
        for project in NEW[:5]:
            lead += f'- {li(project["id"])} · {", ".join(project["skills"][:3])} · [Repository]({project["links"][0][1]})\n'
    lead += """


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
    (DOCS / "github-profile.md").write_text(lead)
    if path is None:
        return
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
    profile(args.profile.resolve() if args.profile else None)
