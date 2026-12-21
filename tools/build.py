"""Build the public pages, résumé and GitHub profile together."""

import argparse, json, html, re
from hashlib import sha256
from pathlib import Path
from catalog import (
    BRANCHES,
    PUBLIC_WORK,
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
from home import make_home, latest
from fieldnotes import SKILLS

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
    assert {
        s for i in ITEMS.values() if not i.get("auto") for s in i["skills"]
    } <= SKILLS.keys()
    assert set(SKILLS) <= {s for i in ITEMS.values() for s in i["skills"]}
    examples = {k for c in COURSES.values() for k in c["examples"]}
    assert examples == set(ITEMS)
    assert sum(len(p["courses"]) for p in PATHS) == len(COURSES)
    assert all(c["examples"] for c in COURSES.values())

    topics = [t for c in COURSES.values() for t in c["topics"]]
    assert len(topics) == len({t["id"] for t in topics})
    for c in COURSES.values():
        assert {i for t in c["topics"] for i in t["examples"]} == set(c["examples"])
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
        glossary=SKILLS,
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

    intro += (
        '<section id="latest"><h2>Latest public projects</h2>'
        + latest(static=True)
        + "</section>"
    )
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
            intro += f'<article id="{i["id"]}"><h3>{html.escape(i["title"])}</h3><p>{html.escape(i["role"])}</p><p>{html.escape(i["summary"])} {html.escape(i["body"])}</p><p>{html.escape(i.get("example",""))}</p>{links}<p><b>Skills</b> {" · ".join(tags)}</p><p><b>Related work</b> {related}</p></article>'
    intro += '</section><h2 id="skill-index">Skill index</h2>'
    for key, (name, projects) in sorted(skills.items()):
        intro += f'<p id="{key}"><b>{html.escape(name)}</b> {html.escape(SKILLS.get(name,""))} {" · ".join(projects)}</p>'
    markup = (
        (TOOL / "page.html").read_text().replace("@@GH@@", GH).replace("@@PDF@@", PDF)
    )
    markup = (
        markup.replace("@@PERSONAL@@", make_home())
        .replace("@@NOSCRIPT@@", intro + "</main>")
        .replace(
            "@@CATALOG@@", json.dumps(data, ensure_ascii=False).replace("</", "<\\/")
        )
    )
    (DOCS / "index.html").write_text(markup)
    # Portable study catalog. No uploaded course material ever enters this build.
    from topics import NOTES

    study = DOCS / "study"
    study.mkdir(exist_ok=True)
    courses = [
        dict(
            id=c["id"],
            title=c["title"],
            code=c["code"],
            idea=c["idea"],
            topics=[
                dict(
                    id=t["id"],
                    title=t["title"],
                    text=t["idea"],
                    example=t["worked"],
                    projects=[
                        dict(id=k, title=ITEMS[k]["short"]) for k in t["examples"]
                    ],
                )
                for t in c["topics"]
                if t.get("worked")
            ],
        )
        for c in COURSES.values()
    ]
    assert {c["id"] for c in courses} == NOTES.keys()
    (study / "courses.json").write_text(
        json.dumps(courses, ensure_ascii=False, indent=2) + "\n"
    )
    (DOCS / ".nojekyll").touch()
    share_pages()


def share_pages():
    """Static addresses for profiles and crawlers that remove URL fragments."""
    folder = DOCS / "share"
    folder.mkdir(exist_ok=True)
    atlas = next((item for _, item in PUBLIC_WORK if item.get("atlas")), None)
    for key in (
        "dobi-atlas",
        "soundings-math",
        "qscope",
        "atlasfs",
        "companion",
        "helix",
        "tree",
        "latest",
    ):
        if key == "dobi-atlas" and atlas:
            title = atlas["title"]
            description = html.escape(atlas["summary"])
            fragment = key
        elif key in ("latest", "dobi-atlas"):
            title = "Latest public projects"
            description = "Explore my newest public builds, try the demos and see where the projects connect in my 3D skill tree."
            fragment = "latest"
        elif key == "tree":
            title = "Interactive skill tree"
            description = "Explore my courses, projects and skills in 3D."
            fragment = key
        else:
            title = html.escape(ITEMS[key]["title"])
            description = html.escape(ITEMS[key]["summary"])
            fragment = "project-" + key
        url = f"{WEB}share/{key}.html"
        image = (
            f"share/{key}.png" if (folder / f"{key}.png").exists() else "preview.png"
        )
        if key == "dobi-atlas" and atlas:
            image = "assets/atlas-profile.png"
        (folder / f"{key}.html").write_text(f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title} · {NAME}</title>
<link rel="canonical" href="{url}">
<meta name="description" content="{description}">
<meta property="og:type" content="website">
<meta property="og:url" content="{url}">
<meta property="og:title" content="{title} · {NAME}">
<meta property="og:description" content="{description}">
<meta property="og:image" content="{WEB}{image}">
<script>location.replace("../#{fragment}")</script>
</head>
<body>
<h1>{title}</h1>
<p>{description}</p>
<a href="../#{fragment}">Open {title} in {NAME}’s portfolio</a>
</body>
</html>
""")


def profile(path=None):
    def li(key, title=None):
        return f'[{title or ITEMS[key]["title"]}]({WEB}#{key})'

    # Cache the artwork by content. Routine catalog updates should not invalidate it.
    atlas = next((item for _, item in PUBLIC_WORK if item.get("atlas")), None)
    art = "assets/atlas-profile.png" if atlas else "assets/soundings-profile.png"
    version = sha256((DOCS / art).read_bytes()).hexdigest()[:12]

    def source(key):
        return dict(ITEMS[key]["links"]).get("Repository", WEB + "#project-" + key)

    latest = ""
    if PUBLIC_WORK:
        repo, item = PUBLIC_WORK[0]
        if item.get("auto") and item is not atlas:
            latest = f"**New on GitHub** · [`{item['title']}`]({GH}/{repo['name']}) · [Project details]({WEB}#project-{item['id']})\n\n"

    if atlas:
        key = atlas["id"]
        lesson = f"{WEB}#math1554?topic=math1554-2&project={key}&core=1"
        prefix = "**New on GitHub** · " if PUBLIC_WORK[0][1] is atlas else ""
        feature = f"""[![Dobi Atlas lesson on independent vectors]({WEB}{art}?v={version})]({lesson})

{prefix}**[Dobi Atlas]({source(key)})** turns Canvas coursework into a study map. Pick an exam, trace a concept back to the lecture and try a practice problem.

[Try the 3D lesson]({lesson}) · [How it works]({WEB}#dobi-atlas) · [Chrome release]({source(key)}/releases/latest)"""
    else:
        feature = f"[![Three scenes from Soundings Math showing a saddle surface, interfering waves and a Möbius strip]({WEB}{art}?v={version})]({WEB}#project-soundings-math)"

    sources = " · ".join(
        f'[{item["short"]}]({GH}/{repo["name"]}#readme)'
        for repo, item in PUBLIC_WORK
    )
    source_links = f"**Project READMEs** · {sources}\n\n" if sources else ""

    lead = f"""# {NAME}

I study computer science at **Georgia Tech**. At **GTRI**, I compare molecular spectra using tensor networks.

My [IBM]({WEB}#project-ibm) search pipeline parsed 4–6 PDFs per second. At [Sandia]({WEB}#project-sandia), I compared CPU and GPU Monte Carlo results.

[**Portfolio**]({WEB}) · [**Résumé**]({WEB}{PDF} "Download résumé (PDF)") · [**3D skill tree**]({WEB}#tree) · [**Project network**]({WEB}#network) · [**LinkedIn**]({LINKEDIN})

{feature}

## Selected projects

**[Soundings Math]({WEB}#project-soundings-math)** · Combine waves or rotate a Möbius strip in my 3D editor.

**[Q-Scope]({source("qscope")})** · My four-qubit simulation helped our team win the Georgia Tech Quantum Hackathon. [Replay the run]({WEB}#project-qscope)

**[AtlasFS]({WEB}#project-atlasfs)** · My C++ file system retries a failed read on another replica. [Simulate an outage]({WEB}#cs1332?topic=cs1332-2&project=atlasfs)

**[Zebrafish propulsion]({source("zebrafish")})** · Neural signals drive a submersible’s motor. [IEEE paper]({PAPER})

{latest}[Latest projects]({WEB}share/latest.html) · [Experience]({WEB}#experience) · [Research]({WEB}#research)

<details>
<summary>Project READMEs, portfolio index and Georgia Tech coursework</summary>

{source_links}[All projects]({WEB}#projects) · [Skills]({WEB}#tags) · [Writeups]({WEB}#writeups) · [Course notes]({WEB}#notes) · [Portfolio source]({GH}/{ACCOUNT}.github.io)

| Field | Projects and experience |
| --- | --- |
"""
    for b in BRANCHES:
        links = " · ".join(li(i["id"], i["short"]) for i in b["items"] if not i.get("supplement"))
        lead += f'| [{b["title"]}]({WEB}#{b["id"]}) | {links} |\n'
    lead += """
| Path | Courses |
| --- | --- |
"""
    for branch in PATHS:
        nodes = [f"[{c['title']}]({WEB}#{c['id']})" for c in branch["courses"]]
        lead += f"| {branch['title']} | {' · '.join(nodes)} |\n"
    lead += "\n</details>\n"
    (DOCS / "github-profile.md").write_text(lead)
    if path is None:
        return
    assert path.is_dir() and path.name in ("profile", ACCOUNT)
    # Use the same three-way merge as the profile workflow. Never replace a
    # customized README on an ambiguous or conflicting local build.
    import subprocess
    readme = path / "README.md"
    base = path / ".github/profile-source.md"
    if readme.is_symlink() or base.is_symlink() or base.parent.is_symlink():
        raise ValueError("Unexpected profile destination")
    if readme.exists() or base.exists():
        merged = subprocess.run(["git", "merge-file", "-p", str(readme), str(base), str(DOCS / "github-profile.md")], capture_output=True)
        if merged.returncode:
            raise ValueError("Profile edits overlap an update or the sync baseline is missing. Left the profile unchanged.")
        profile_bytes = merged.stdout
    else:
        profile_bytes = lead.encode()
    base.parent.mkdir(exist_ok=True)
    readme.write_bytes(profile_bytes)
    base.write_bytes(lead.encode())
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
