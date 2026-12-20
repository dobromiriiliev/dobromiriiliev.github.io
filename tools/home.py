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
    ("notes", 10, "Notes"),
    ("writeups", 4, "Writeups"),
    ("tree", 20, "Skill tree"),
    ("tags", 6, "Skills"),
    ("resume", 27, "Résumé"),
]

EXPERIENCE = [
    "spectroscopy",
    "club",
    "radar",
    "ibm",
    "physics-ta",
    "makerspace",
    "emory",
    "rahnev",
    "sandia",
    "bloomberg",
]
RESEARCH = [
    "spectroscopy",
    "radar",
    "zebrafish",
    "rahnev",
    "emory",
    "folding",
    "sandia",
    "qscope",
]

# Explanations based on the published project descriptions.
ESSAYS = {
    "qscope": (
        "Which quantum experiment should I run next?",
        [
            (
                "One drifting parameter",
                "One coupling in a four-qubit Ising model has changed. Imagine making one measurement and getting a result that nearly every candidate model predicts. The measurement can be accurate and still tell you very little about which coupling moved.",
            ),
            (
                "A table of predictions",
                "I used Qiskit to simulate 98 experiments under 60 possible explanations. Think of each row as an experiment and each column as a hypothesis. Entries describe the outcomes I would expect if that column were the right explanation.",
            ),
            (
                "Choosing the next row",
                "For each possible result I can calculate a new distribution over the 60 hypotheses. I weight the uncertainty of that distribution by the chance of seeing the result. The row with the largest expected drop in uncertainty is the next experiment to try.",
            ),
            (
                "Closing the loop",
                "Once a result arrives, the likelihood of that result under each hypothesis changes its weight. I normalize the weights and rank the experiments again. A measurement that was unhelpful at the start can become decisive once only a few plausible candidates remain.",
            ),
        ],
    ),
    "atlasfs": (
        "What happens when a file server goes quiet?",
        [
            (
                "A chunk has more than one home",
                "In AtlasFS I split the question of where a chunk lives from the question of how to read it. The coordinator keeps track of which storage nodes have a replica. A client request can then be directed to a machine that holds the chunk.",
            ),
            (
                "Limit the scope of a lock",
                "A single lock over the entire file system would make two unrelated writes wait for each other. In AtlasFS each chunk has its own reader–writer lock. A write blocks conflicting access to its chunk while other chunks can still make progress.",
            ),
            (
                "A missed heartbeat",
                "A machine that stops answering might have failed or might simply be slow. The useful immediate question is whether another replica can answer the request. Missed heartbeats in AtlasFS trigger a retry against another replica. That is a way to keep a request moving. It does not establish why the original machine stopped answering.",
            ),
        ],
    ),
    "zebrafish": (
        "From a swimming fish to a motor command",
        [
            (
                "Start with the motion",
                "Our team wanted to know which aspects of zebrafish swimming could inform the design of a submersible. Biological signals informed the motion we wanted to reproduce. Building the machine meant translating that motion into something we could model and control.",
            ),
            (
                "Water and geometry",
                "We simulated water flow in MATLAB and 3D-printed a hull. The model describes how water moves around a geometry. The print gives the team a physical object with real limits on where components can sit.",
            ),
            (
                "Control",
                "We used ROS to control motor speed. A motion observed in a fish and a command sent to a motor are different quantities. The connection between them is an engineering choice. Our IEEE Underwater Technology paper and the design log document the work in more detail.",
            ),
        ],
    ),
    "companion": (
        "A row operation you can see",
        [
            (
                "Two equations, one point",
                "Take the lines x + y = 3 and x − y = 1. They intersect at (2, 1). Add the second equation to the first and replace the first with the result. That first line is now vertical, at x = 2. The intersection has stayed put.",
            ),
            (
                "Why it works",
                "Any point satisfying both original equations satisfies their sum. In the other direction, subtract the unchanged second equation from the sum to recover the original first equation. The operation works in both directions. That reversibility explains why the solution set survives.",
            ),
            (
                "Turning it into an animation",
                "For my MATH 1554 companion I built 42 scenes for the first chapter. The useful part of an animation like this is letting the viewer track one thing that stays fixed while the other parts move. Here that fixed object is the intersection.",
            ),
        ],
    ),
    "helix": (
        "What a compiler can simplify before a program runs",
        [
            (
                "Read the expression",
                "An expression like 2 + 3 × 4 has structure. Multiplication groups the last two operands. A syntax tree records that grouping so later stages can work with operations and operands directly.",
            ),
            (
                "Carry a known value forward",
                "When both operands are known constants, constant folding replaces the multiplication with 12 and then the sum with 14. If a variable holding that result is known to stay unchanged, constant propagation can substitute 14 at a later use.",
            ),
            (
                "Find work that cannot matter",
                "A computed value that no longer contributes to the result may leave a removable instruction. Side effects still matter, even if the returned value is unused. In Helix I implemented these simplifications on an intermediate representation before code generation.",
            ),
        ],
    ),
}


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
            ("zebrafish", 17),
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
<p>I’m Dobromir, a computer science student at {a("#experience","Georgia Tech")}. At the Georgia Tech Research Institute, I work on {work("spectroscopy","quantum spectroscopy")} and test {work("radar","radar simulations")}.</p>
<p>I build tools for the way I study and work. {work("soundings","Soundings")} connects my study questions in 3D. {work("central","Dobi Central")} puts my projects in one place. Its pixel landscape and icons made their way here, too.</p>
<p>I also teach {work("physics-ta","physics labs")}, make {work("companion","math animations")} and run {a(CHANNEL,"Dobi Games")}.</p>
<div class="trailLink">{a("#cs1332?open=cs2110&projects=helix,atlasfs,relayipc&project=atlasfs&skill=skill-linux","Explore my skill tree →")}</div>
</div>
<div class="workbench" aria-label="Interactive project demos">
<div class="benchTitle">{icon(29)}<b>Workbench</b><span>1 / 3</span><button id="prevTool" aria-label="Previous demo">{icon(0)}</button><button id="nextTool" aria-label="Next demo">{icon(1)}</button></div>
<div class="demo" id="demo"></div>
<div class="chooser"><button data-tool="0" aria-label="Project connections">{icon(20)} Map</button><button data-tool="1" aria-label="Soundings Math demo">{icon(18)} Math</button><button data-tool="2" aria-label="AtlasFS demo">{icon(27)} Files</button></div>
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
        pages.append(
            f'<section hidden class="folioPage" data-view="{slug}" data-section="{category or slug}" data-title="{e(heading,quote=True)}"><div class="folioBox"><h2 tabindex="-1">{icon(n)} {e(heading)}</h2>{body}</div></section>'
        )

    section("home", "About me", 14, intro())
    citation = f"<p>A. Goyal, D. Iliev and R. Guardado. {a(PAPER,PAPER_TITLE)}. <em>IEEE Underwater Technology</em>, 2025.</p>"
    section(
        "research",
        "Research",
        18,
        "<h3>Publication</h3>"
        + citation
        + '<h3>Research and scientific computing</h3><ul class="booklist">'
        + "".join(card(k) for k in RESEARCH)
        + "</ul>",
    )
    section(
        "experience",
        "Experience",
        13,
        f'<h3>{SCHOOL}</h3><p>{DEGREE} · {YEAR} · {a(PDF,"Download résumé")}</p><ul class="booklist">'
        + "".join(card(k) for k in EXPERIENCE)
        + "</ul>",
    )
    section(
        "projects",
        "Projects and roles",
        3,
        '<label class="filterSite">Find a project or skill <input type="search" id="lookup" placeholder="e.g. simulation"></label><p id="foundCount" role="status"></p>'
        + "".join(
            '<div class="collection"><h3>'
            + e(b["title"])
            + '</h3><ul class="booklist">'
            + "".join(card(i["id"]) for i in b["items"])
            + "</ul></div>"
            for b in BRANCHES
        ),
    )
    for key, i in ITEMS.items():
        concepts = " · ".join(
            map_link(key, c, c["title"])
            for c in COURSES.values()
            if key in c["examples"]
        )
        text = f'<p>{a("#projects","← All projects")}</p><small>{e(i["role"])} {e(i["time"])}</small><p>{e(i["summary"])}</p><p>{e(i["body"])}</p><p>{links(i)}</p>'
        if key in ESSAYS:
            text += "<p>" + a("#writeup-" + key, ESSAYS[key][0]) + "</p>"
        text += (
            "<h3>Concepts on the skill tree</h3><p>"
            + concepts
            + "</p><h3>Skills</h3><p>"
            + " · ".join(skill_link(key, skill) for skill in i["skills"])
            + "</p>"
        )
        if i["related"]:
            text += (
                "<h3>Related work</h3><p>"
                + " · ".join(work(k) for k in i["related"])
                + "</p>"
            )
        section("project-" + key, i["title"], 3, text, "projects")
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
        text = (
            "<p>"
            + a("#writeups", "← All writeups")
            + "</p>"
            + "".join(
                "<h3>" + e(h) + "</h3><p>" + e(body) + "</p>" for h, body in parts
            )
        )
        text += (
            "<p>"
            + work(key)
            + " · "
            + map_link(key)
            + "</p><p>"
            + links(ITEMS[key])
            + "</p>"
        )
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
                + a("#notes", "← All notes")
                + " · "
                + a("#" + c["id"], "Expand on the tree")
                + "</p><p>"
                + e(c["idea"])
                + "</p>"
            )
            for t in c["topics"]:
                example = "".join(
                    "<li>"
                    + work(k, ITEMS[k]["short"])
                    + " · "
                    + e(c["examples"][k])
                    + "</li>"
                    for k in t["examples"]
                )
                text += (
                    f'<h3>{e(t["title"])}</h3><p>{e(t["idea"])}</p><ul>{example}</ul><p>'
                    + a(
                        "#"
                        + c["id"]
                        + "?topic="
                        + t["id"]
                        + "&project="
                        + t["examples"][0],
                        "Trace this concept →",
                    )
                    + "</p>"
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
    for skill in skills:
        ids = [k for k, i in ITEMS.items() if skill in i["skills"]]
        taglist += (
            f"<details><summary>{e(skill)} <small>({len(ids)})</small></summary><p>"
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
