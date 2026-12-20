"""Build the personal website from the same public catalog as the skill tree."""

from html import escape as e
import re
from catalog import (
    GH,
    LINKEDIN,
    PDF,
    CHANNEL,
    PAPER,
    PAPER_TITLE,
    ITEMS,
    BRANCHES,
    YEAR,
    DEGREE,
    SCHOOL,
    NEW,
)
from curriculum import PATHS, COURSES

NAV = [
    ("home", 5, "Home"),
    ("research", 18, "Research"),
    ("experience", 13, "Experience"),
    ("projects", 3, "Projects"),
    ("writeups", 4, "Writeups"),
    ("notes", 10, "Notes"),
    ("tree", 20, "Skill tree"),
    ("tags", 6, "Skills"),
    ("resume", 27, "Résumé"),
]

EXPERIENCE = [
    "spectroscopy",
    "club",
    "radar",
    "physics-ta",
    "ibm",
    "makerspace",
    "emory",
    "bloomberg",
    "sandia",
    "rahnev",
]
from fieldnotes import ESSAYS, SKILLS


def trace(c, t, key, label):
    return a(f"#{c['id']}?topic={t['id']}&project={key}", label)


def matches(key):
    return [
        (c, t) for c in COURSES.values() for t in c["topics"] if key in t["examples"]
    ]


def path_for(key):
    """Show every concept that leads to this project, without opening unrelated projects."""
    refs = matches(key)
    course_ids = list(dict.fromkeys(c["id"] for c, t in refs))
    extra = "&open=" + ",".join(course_ids[1:]) if len(course_ids) > 1 else ""
    return (
        "#"
        + course_ids[0]
        + "?topics="
        + ",".join(t["id"] for c, t in refs)
        + extra
        + "&project="
        + key
    )


def project_detail(key, i):
    role = " · ".join(filter(None, [i["role"], i["time"]]))
    text = f'<div class="story"><div class="chapter"><small>{e(role)}</small>'
    if i.get("example"):
        text += (
            f'<h3>{e(i["heading"])}</h3><p>{e(i["body"])}</p><p>{e(i["example"])}</p>'
        )
    else:
        text += f'<p>{e(i["summary"])}</p><p>{e(i["body"])}</p>'
    if key in ESSAYS:
        text += (
            '<p class="continue">'
            + icon(4)
            + a("#writeup-" + key, ESSAYS[key][0])
            + "</p>"
        )
    if i["links"]:
        text += "<h3>Sources and project files</h3><p>" + links(i) + "</p>"
    if i["related"]:
        text += '<h3>Related work</h3><ul class="peers">'
        for peer in i["related"]:
            reason = i["reasons"][peer]
            text += "<li>" + work(peer) + " <small>" + e(reason) + "</small></li>"
        text += "</ul>"
    text += (
        '</div><aside class="trail"><div class="sideTitle">'
        + icon(20)
        + "<b>Skill tree</b></div><p>"
        + a(
            path_for(key),
            "See every connection →" if len(matches(key)) > 1 else "Open this branch →",
        )
        + "</p>"
    )
    for c in COURSES.values():
        ts = [t for t in c["topics"] if key in t["examples"]]
        if ts:
            text += (
                "<h4>"
                + a("#note-" + c["id"], c["code"] + " · " + c["title"])
                + "</h4><ul>"
                + "".join("<li>" + trace(c, t, key, t["title"]) + "</li>" for t in ts)
                + "</ul>"
            )
    text += (
        "<h4>Skills</h4><p>"
        + " · ".join(skill_link(key, skill) for skill in i["skills"])
        + '</p><p class="graphlink">'
        + a("#" + key + "?view=3d", "View in 3D network →")
        + "</p></aside></div>"
    )
    return text


def icon(n):
    return f'<i aria-hidden="true" class="i" style="--i:{n}"></i>'


def a(url, text):
    return f'<a href="{e(url,quote=True)}">{e(text)}</a>'


def work(key, label=None):
    return a("#project-" + key, label or ITEMS[key]["title"])


def links(i):
    return " · ".join(a(url, label) for label, url in i["links"])


def map_link(key, course=None, label="Find on the tree"):
    c = course or next(c for c in COURSES.values() if key in c["examples"])
    return a("#" + c["id"] + "?project=" + key, label)


def skill_link(key, skill, label=None):
    slug = "skill-" + re.sub(
        "[^a-z0-9]+", "-", skill.lower().replace("+", "-plus").replace("#", "-sharp")
    ).rstrip("-")
    course = next(c for c in COURSES.values() if key in c["examples"])
    return a(f"#{course['id']}?project={key}&skill={slug}", label or skill)


def card(key):
    i = ITEMS[key]
    role = " · ".join(filter(None, [i["role"], i["time"]]))
    return (
        f'<li><h3>{work(key)}</h3><small>{e(role)}</small><p>{e(i["summary"])}</p></li>'
    )


def intro():
    featured = "".join(
        f'<li>{icon(n)}{a("#writeup-"+key,ESSAYS[key][0])}<small>{e(ITEMS[key]["short"])}</small></li>'
        for key, n in [
            ("qscope", 28),
            ("atlasfs", 27),
            ("zebrafish", 20),
            ("companion", 10),
            ("helix", 11),
        ]
    )
    newest = (
        '<h2>New public projects</h2><ul class="booklist">'
        + "".join(card(i["id"]) for i in NEW[:4])
        + "</ul>"
        if NEW
        else ""
    )
    return f"""
<div class="welcome">
<div class="hello">
<p>I’m Dobromir. I study computer science at {a("#experience","Georgia Tech")} and work at the Georgia Tech Research Institute on {work("spectroscopy","quantum spectroscopy")} and {work("radar","radar simulation")}.</p>
<p>While studying linear algebra, I wanted to see what happened to the lines in a system of equations every time I {a("#writeup-companion","performed a row operation")}. I ended up making {work("companion","42 animations")} for the first chapter of Georgia Tech’s notes.</p>
<p>I teach {work("physics-ta","physics labs")}, make videos for {work("dobi","Dobi Games")} and use {work("soundings","Soundings")} to connect the questions I’m studying. This site borrows its artwork from {work("central","Dobi Central")}.</p>
<div class="trailLink">{a("#math1554?open=math2106&topics=math1554-1,math2106-1&project=companion","Follow row reduction through my skill tree →")}</div>
</div>
<div class="workbench" aria-label="Interactive project demos">
<div class="benchTitle">{icon(29)}<b>Workbench</b><span>1 / 4</span><button id="prevTool" aria-label="Previous demo">{icon(0)}</button><button id="nextTool" aria-label="Next demo">{icon(1)}</button></div>
<div class="demo" id="demo"></div>
<div class="chooser"><button data-tool="3" aria-label="Row operation demo">{icon(10)} Rows</button><button data-tool="0" aria-label="Project connections">{icon(20)} Map</button><button data-tool="1" aria-label="Soundings Math demo">{icon(18)} 3D</button><button data-tool="2" aria-label="AtlasFS demo">{icon(27)} Files</button></div>
</div>
</div>
<div class="deskTitle">{icon(4)}<h3>Project writeups</h3>{a("#writeups","All writeups →")}</div>
<ul class="essayLinks">{featured}</ul>{newest}
<div class="deskTitle">{icon(10)}<h3>From my course notes</h3>{a("#notes","All notes →")}</div>
<div class="readingList">{a("#note-cs1332","CS 1332 · Data structures")} {a("#note-math1554","MATH 1554 · Linear algebra")} {a("#note-math3740","MATH 3740 · Probability")}</div>
"""


def make_home():
    menu = "".join(
        f'<a data-section="{slug}" href="{PDF if slug=="resume" else "#"+slug}">{icon(n)}{e(label)}</a>'
        for slug, n, label in NAV
    )
    pages = []

    def section(slug, heading, n, body, category=None):
        if category:
            previous = {
                "projects": "Projects",
                "notes": "Course notes",
                "writeups": "Writeups",
            }[category]
            crumb = (
                '<nav class="backlink">' + a("#" + category, "← " + previous) + "</nav>"
            )
        else:
            crumb = ""
        pages.append(
            f'<section hidden class="folioPage" data-view="{slug}" data-section="{category or slug}" data-title="{e(heading,quote=True)}"><div class="folioBox">{crumb}<h2 tabindex="-1">{icon(n)} {e(heading)}</h2>{body}</div></section>'
        )

    section("home", "About me", 14, intro())
    citation = f"<p>A. Goyal, D. Iliev and R. Guardado. {a(PAPER,PAPER_TITLE)}. <em>IEEE Underwater Technology</em>, 2025.</p>"
    section(
        "research",
        "Research",
        18,
        "<p>When we were designing our submersible, we wanted to know how the timing of neurological signals in zebrafish could be used to control a motor. In my current work I use computational models to study which differences in a physical system I can distinguish from its measurements.</p><h3>Publication</h3>"
        + citation
        + "<p>"
        + a("#writeup-zebrafish", "How we went from a signal to a motor command →")
        + "</p>"
        + "".join(
            "<h3>"
            + title
            + '</h3><ul class="booklist">'
            + "".join(card(k) for k in keys)
            + "</ul>"
            for title, keys in [
                (
                    "Simulation and measurement",
                    ["spectroscopy", "radar", "qscope", "sandia"],
                ),
                (
                    "Biological systems and imaging",
                    ["zebrafish", "folding", "emory", "rahnev"],
                ),
            ]
        ),
    )
    section(
        "experience",
        "Experience",
        13,
        f'<h3>{SCHOOL}</h3><p>{DEGREE} · {YEAR} · {a(PDF,"Download résumé")}</p><h3>Current work</h3><ul class="booklist">'
        + "".join(card(k) for k in EXPERIENCE[:4])
        + '</ul><h3>Previous work</h3><ul class="booklist">'
        + "".join(card(k) for k in EXPERIENCE[4:])
        + "</ul>",
    )
    section(
        "projects",
        "Projects and roles",
        3,
        '<label class="filterSite">Find a project or skill <input type="search" id="lookup" placeholder="e.g. simulation"></label><nav class="folderTabs" aria-label="Filter projects by field"><button data-area="" aria-pressed="true">All</button>'
        + "".join(
            '<button aria-pressed="false" data-area="'
            + b["id"]
            + '">'
            + e(b["title"])
            + "</button>"
            for b in BRANCHES
        )
        + '</nav><p id="foundCount" role="status"></p>'
        + "".join(
            '<div class="collection" data-group="'
            + b["id"]
            + '"><h3>'
            + e(b["title"])
            + '</h3><ul class="booklist">'
            + "".join(card(i["id"]) for i in b["items"])
            + "</ul></div>"
            for b in BRANCHES
        ),
    )
    for key, i in ITEMS.items():
        section("project-" + key, i["title"], 3, project_detail(key, i), "projects")
    section(
        "writeups",
        "Writeups",
        4,
        '<ul class="booklist">'
        + "".join(
            f'<li><h3>{a("#writeup-"+key,title)}</h3><p>{e(parts[0][1])}</p></li>'
            for key, (title, parts) in ESSAYS.items()
        )
        + "</ul>",
    )
    for key, (title, parts) in ESSAYS.items():
        text = '<article class="essay">'
        for j, (h, body) in enumerate(parts):
            text += f"<h3>{e(h)}</h3><p>{e(body)}</p>"
            if j == 1:
                text += '<figure class="experiment" data-figure="' + key + '"></figure>'
        text += '<footer class="further">' + work(key) + " · " + map_link(key)
        if ITEMS[key]["links"]:
            text += "<p>" + links(ITEMS[key]) + "</p>"
        text += "</footer></article>"
        section("writeup-" + key, title, 4, text, "writeups")
    count = sum(len(c["topics"]) for c in COURSES.values())
    index = f'<p>These notes connect {count} ideas from {len(COURSES)} courses I’ve taken with examples from my work, including projects outside class. Select a course to read its notes or {a("#tree","explore the tree")}.</p>'
    for path in PATHS:
        index += (
            f'<h3>{icon(path["icon"])} {e(path["title"])}</h3><ul class="booklist">'
        )
        for c in path["courses"]:
            index += (
                "<li>"
                + a("#note-" + c["id"], c["code"] + " · " + c["title"])
                + "<p>"
                + e(c["idea"])
                + "</p></li>"
            )
            text = (
                "<p>"
                + a("#" + c["id"], "Open this course on the tree →")
                + "</p><p>"
                + e(c["idea"])
                + "</p>"
            )
            for t in c["topics"]:
                primary = t["examples"][0]
                text += f'<section class="worked"><h3>{e(t["title"])}</h3><p>{e(t["idea"])}</p>'
                if t.get("worked"):
                    text += "<p>" + e(t["worked"]) + "</p>"
                text += (
                    '<div class="noteLinks">'
                    + trace(c, t, primary, "Trace on the tree →")
                    + "<span>"
                    + " · ".join(work(k, ITEMS[k]["short"]) for k in t["examples"])
                    + "</span></div></section>"
                )
            section(
                "note-" + c["id"], c["code"] + " · " + c["title"], 10, text, "notes"
            )
        index += "</ul>"
    section("notes", "Course notes", 10, index)
    skills = sorted({s for i in ITEMS.values() for s in i["skills"]}, key=str.casefold)
    taglist = (
        "<p>Choose a skill to see the projects that use it. "
        + a("#network", "Explore the 3D network")
        + "</p>"
    )
    taglist += '<label class="filterSite">Find a skill <input type="search" id="findSkill" placeholder="e.g. Python or Slurm"></label><p id="skillMatches" role="status"></p>'
    for skill in skills:
        ids = [k for k, i in ITEMS.items() if skill in i["skills"]]
        taglist += (
            f'<details><summary>{e(skill)} <small>({len(ids)})</small></summary><p>{e(SKILLS.get(skill,""))}</p><p>'
            + " · ".join(work(k) for k in ids)
            + " · "
            + skill_link(ids[0], skill, "Follow on the tree")
            + "</p></details>"
        )
    section("tags", "Skills", 6, taglist)
    return f"""<div id="personal" hidden>
<div class="folioWrap">
<div class="systemBar">
<a href="#home" class="brand">{icon(34)} Dobi Central</a>
<span class="location" id="where">Home</span>
<a href="{PDF}" class="mobileCV" title="Download résumé">{icon(27)} Résumé</a>
<div class="quick"><label>{icon(7)}<input id="quickSearch" autocomplete="off" type="search" aria-label="Search the website" placeholder="Search"><kbd>/</kbd></label><div id="matches" hidden></div></div>
</div>
<header class="skyline">
<img class="portrait" width="132" height="132" src="https://avatars.githubusercontent.com/u/127112391?v=4" referrerpolicy="no-referrer" alt="Dobromir Iliev">
<div><h1><a href="#home">Dobromir Iliev</a></h1><p>Computer Science at Georgia Tech</p></div>
<a class="crt" href="#project-central" title="How I built Dobi Central"><img alt="Dobi Central" width="103" height="82" src="assets/hero.png"></a>
</header>
<div class="folioDesk">
<nav class="mast" aria-label="Personal website">
<b>My folders</b>{menu}
<b>Elsewhere</b>
<a href="{GH}">{icon(11)}GitHub</a>
<a href="{LINKEDIN}">{icon(14)}LinkedIn</a>
<a href="{CHANNEL}">{icon(9)}Dobi Games</a>
</nav>
<div role="main" id="chapters">{"".join(pages)}</div>
</div>
<div class="mobileLinks">{a(GH,"GitHub")} · {a(LINKEDIN,"LinkedIn")} · {a(CHANNEL,"Dobi Games")}</div>
<div class="signoff">{icon(27)}<span>© Dobromir Iliev</span><span>Atlanta, GA</span>{a(GH+"/dobromiriiliev.github.io","Source code")}</div>
</div></div>"""
