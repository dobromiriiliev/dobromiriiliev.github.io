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
    ("home", "Home"),
    ("experience", "Experience"),
    ("projects", "Projects"),
    ("research", "Research"),
    ("tree", "Skill tree"),
    ("writeups", "Writeups"),
    ("notes", "Notes"),
    ("tags", "Skills"),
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
    if i["links"]:
        text += (
            '<nav class="sourceLinks" aria-label="Project resources">'
            + links(i)
            + "</nav>"
        )
    if i.get("example"):
        text += (
            f'<h3>{e(i["heading"])}</h3><p>{e(i["body"])}</p><p>{e(i["example"])}</p>'
        )
    else:
        text += f'<p>{e(i["summary"])}</p><p>{e(i["body"])}</p>'
    if key == "soundings-math":
        text += (
            '<p><a href="#studio">Explore all 12 surfaces and curves in 3D →</a></p>'
        )
    if key in ESSAYS:
        text += '<p class="continue">' + a("#writeup-" + key, ESSAYS[key][0]) + "</p>"
    if i["related"]:
        text += '<h3>Related work</h3><ul class="peers">'
        for peer in i["related"]:
            reason = i["reasons"][peer]
            text += "<li>" + work(peer) + " <small>" + e(reason) + "</small></li>"
        text += "</ul>"
    text += (
        '</div><aside class="trail"><div class="sideTitle">'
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
    title = {
        "ibm": "IBM · Granite",
        "spectroscopy": "GTRI · Quantum spectroscopy",
        "radar": "GTRI · Radar simulation",
    }.get(key)
    return f'<li><h4>{work(key,title)}</h4><small>{e(role)}</small><p>{e(i["summary"])}</p></li>'


def studio():
    models = [
        (
            "mobius",
            "Möbius strip",
            "I gave a ribbon a half twist before joining the ends. Follow the yellow edge. After one lap you’re on what looked like the opposite edge. It takes a second lap to get back.",
        ),
        (
            "saddle",
            "Saddle point",
            "Start at the crossing. Along the yellow curve the origin is a minimum. Along the red curve it’s a maximum. What would a single cross section miss?",
        ),
        (
            "waves",
            "Interference",
            "Each source sends out a circular wave. Look between them for places where the two crests add and places where a crest meets a trough.",
        ),
        (
            "descent",
            "Gradient descent",
            "I used a larger step than I needed to get across the narrow part of this bowl. The path zigzags because each step takes me past the bottom.",
        ),
        (
            "gaussian",
            "Gaussian contours",
            "The two variables are positively correlated. Turn the graph until you’re looking straight down. The rings of equal density stretch along the direction in which both variables increase.",
        ),
        (
            "fourier",
            "Fourier series",
            "I added six rotating vectors with odd frequencies. Their combined height traces the red curve. Look at the overshoot near each jump in the square wave.",
        ),
        (
            "sweep",
            "Solid of revolution",
            "I rotated the curve y = √x part of the way around the x-axis. Complete the rotation and each slice perpendicular to the axis becomes a disk with area πx.",
        ),
        (
            "standing",
            "Wave grid",
            "I multiplied a sine wave in one direction by a cosine wave in the other. Along a line where either factor is zero, the whole surface stays at zero.",
        ),
        (
            "rings",
            "Circular waves",
            "Here the height depends only on the distance from the center. Two points on the same ring have the same height, even if their x and y coordinates are completely different.",
        ),
        (
            "vortex",
            "Product waves",
            "For z = sin(xy), fixing y gives me a sine wave in x. Move the slice farther from the x-axis and the waves get closer together.",
        ),
        (
            "ridges",
            "Crossing ridges",
            "I added two waves at right angles. Compare this surface with Wave grid. An entire row can shift up or down without changing the height difference between its peaks and valleys.",
        ),
        (
            "ripple",
            "Damped waves",
            "I divided the wave grid by a term that grows with the square of the distance from the center. You can still see the pattern at the edges, but its peaks are much smaller.",
        ),
    ]
    choices = "".join(
        f'<button type="button" data-model="{key}" aria-pressed="false" data-description="{e(note,quote=True)}"><img width="240" height="135" alt="" loading="lazy" src="assets/{key}.webp"><span>{e(title)}</span></button>'
        for key, title, note in models
    )
    return f"""
    <p class="studioIntro">I built {work("soundings-math","Soundings Math")} to show what happens when you look at the same problem from a different angle. Pick a model and drag to rotate it.</p>
    <div class="modelDesk">
    <div class="modelViewer"><div class="viewerBar"><h3 id="sceneName"></h3><button id="restoreAngle">Reset view</button></div>
    <canvas tabindex="0" id="surfaceView" width="1080" height="720" aria-label="Rotate the model by dragging or using the arrow keys" aria-describedby="sceneNote"></canvas>
    <p id="sceneNote" aria-live="polite"></p></div>
    <div class="scenePick" role="group" aria-label="Choose a model">{choices}</div>
    </div>"""


def intro():
    featured = [
        (
            "qscope",
            "Q-Scope",
            "My team won the Georgia Tech Quantum Hackathon. I ranked 98 possible experiments by how much each could tell us about a change in a four-qubit system.",
            ("My contribution", "Repository"),
        ),
        (
            "atlasfs",
            "AtlasFS",
            "I built a distributed file system in C++. When a server stops responding mid-read, the client finds another copy of the chunk and retries.",
            (),
        ),
        (
            "zebrafish",
            "Zebrafish propulsion",
            "We built a submersible that translates zebrafish swimming patterns into motor commands. I co-authored the paper for IEEE Underwater Technology.",
            ("IEEE paper", "Repository"),
        ),
    ]
    selected = ""
    for key, title, summary, actions in featured:
        refs = dict(ITEMS[key]["links"])
        shortcuts = [a(refs[label], label) for label in actions if label in refs]
        if not shortcuts:
            shortcuts = [a("#writeup-" + key, "Interactive demo")]
        selected += (
            f"<li><div><h4>{work(key,title)}</h4><p>{e(summary)}</p></div>"
            + '<div class="evidence">'
            + "".join(shortcuts)
            + "</div></li>"
        )
    newest = (
        '<h3>New public projects</h3><ul class="booklist">'
        + "".join(card(i["id"]) for i in NEW[:4])
        + "</ul>"
        if NEW
        else ""
    )
    return f"""
<div class="welcome">
<div class="hello">
<p>I simulate molecular spectra and test radar software at the {a("#experience","Georgia Tech Research Institute")}. I previously built a document search pipeline at {work("ibm","IBM")} and automated six scientific workflows at {work("sandia","Sandia National Laboratories")}.</p>
<div class="introLinks">
<a class="openCV" href="{PDF}" target="_blank" rel="noopener">Résumé <small>PDF</small></a>
<a href="{GH}">GitHub</a><a href="{LINKEDIN}">LinkedIn</a>
<a href="#tree">Skill tree</a></div>
</div>
</div>
<div class="deskTitle"><h3>Selected projects</h3>{a("#projects","All projects →")}</div>
<ul class="selectedWork">{selected}</ul>{newest}
<div class="deskTitle"><h3>Interactive demos</h3>{a("#writeups","All writeups →")}</div>
<div class="lab">
<div class="demoNotes" aria-live="polite">
<div hidden data-demo="0">
<h4>{a("#tree","Skill tree")}</h4>
<p>Choose the skill in the center to cycle through examples. Each branch shows a project where I used it.</p>
<div class="trailLink">{a("#tree","Explore the skill tree →")}</div>
</div>
<div hidden data-demo="1">
<h4>{work("soundings-math","Soundings Math")}</h4>
<p>The two cross sections bend in opposite directions. Rotate the saddle to see why the origin is a minimum along one axis and a maximum along the other.</p>
<div class="trailLink">{a("#studio","Rotate all 12 models →")}</div>
</div>
<div hidden data-demo="2">
<h4>{work("atlasfs","AtlasFS")}</h4>
<p>Take a storage server offline. The client tries another copy of the same chunk. Turn off all three to see what happens when there’s no replica left to read.</p>
<div class="trailLink">{a("#writeup-atlasfs","Follow a read through AtlasFS →")}</div>
</div>
<div data-demo="3">
<h4>{work("companion","MATH 1554 Visual Companion")}</h4>
<p>I made 42 animations for the first chapter of Georgia Tech’s linear algebra notes. Try adding a multiple of the second equation to the first. The line moves, but the solution stays put.</p>
<div class="trailLink">{a("#math1554?open=math2106&topics=math1554-1,math2106-1&project=companion","Follow row reduction through the tree →")}</div>
</div>
</div>
<div class="workbench" aria-label="Interactive project demos">
<div class="benchTitle"><b>Workbench</b><span>1 / 4</span><button id="prevTool" aria-label="Previous demo">←</button><button id="nextTool" aria-label="Next demo">→</button></div>
<div class="demo" id="demo"></div>
<div class="chooser"><button data-tool="3" aria-label="Row operation demo">Rows</button><button data-tool="0" aria-label="Project connections">Map</button><button data-tool="1" aria-label="Soundings Math demo">3D</button><button data-tool="2" aria-label="AtlasFS demo">Files</button></div>
</div>
</div>
"""


def make_home():
    menu = "".join(
        f'<a data-section="{slug}" href="#{slug}">{e(label)}</a>' for slug, label in NAV
    )
    pages = []

    def section(slug, heading, body, category=None):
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
            f'<section hidden class="folioPage" data-view="{slug}" data-section="{category or slug}" data-title="{e(heading,quote=True)}"><div class="folioBox">{crumb}<h2 tabindex="-1">{e(heading)}</h2>{body}</div></section>'
        )

    section("home", "About me", intro())
    section("studio", "3D gallery", studio())
    citation = f"<p>A. Goyal, D. Iliev and R. Guardado. {a(PAPER,PAPER_TITLE)}. <em>IEEE Underwater Technology</em>, 2025.</p>"
    section(
        "research",
        "Research",
        "<p>I use simulations to study physical systems, from radar signals and molecular spectra at GTRI to the swimming motion of zebrafish.</p><h3>Publication</h3>"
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
        f'<p class="degree">{SCHOOL} · {DEGREE} · {YEAR}</p>'
        + "".join(
            f'<h3>{label}</h3><ul class="booklist positions">'
            + "".join(card(k) for k in keys)
            + "</ul>"
            for label, keys in [
                (
                    "Research and engineering",
                    [
                        "spectroscopy",
                        "radar",
                        "ibm",
                        "sandia",
                        "emory",
                        "makerspace",
                        "rahnev",
                    ],
                ),
                ("Teaching and leadership", ["physics-ta", "club", "bloomberg"]),
            ]
        ),
    )
    section(
        "projects",
        "Projects",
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
        section("project-" + key, i["title"], project_detail(key, i), "projects")
    section(
        "writeups",
        "Writeups",
        '<ul class="booklist">'
        + "".join(
            f'<li><h4>{a("#writeup-"+key,title)}</h4><p>{e(parts[0][1])}</p></li>'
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
        section("writeup-" + key, title, text, "writeups")
    count = sum(len(c["topics"]) for c in COURSES.values())
    index = f'<p>These notes connect {count} ideas from {len(COURSES)} courses I’ve taken with examples from my work, including projects outside class. Select a course to read its notes or {a("#tree","explore the tree")}.</p>'
    for path in PATHS:
        index += f'<h3>{e(path["title"])}</h3><ul class="booklist">'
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
            section("note-" + c["id"], c["code"] + " · " + c["title"], text, "notes")
        index += "</ul>"
    section("notes", "Course notes", index)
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
    section("tags", "Skills", taglist)
    return f"""<div id="personal" hidden>
<div class="folioWrap">
<div class="systemBar">
<a href="#home" class="brand" aria-label="Dobromir Iliev, home">Dobromir Iliev</a>
<span class="location" id="where">Home</span>
<a href="{PDF}" class="mobileCV" target="_blank" rel="noopener" title="Open résumé (PDF)">Résumé</a>
<div class="quick"><label><input id="quickSearch" autocomplete="off" type="search" aria-label="Search the website" placeholder="Search"><kbd>/</kbd></label><div id="matches" hidden></div></div>
</div>
<header class="identity">
<img class="portrait" width="132" height="132" src="assets/channel.webp" alt="Illustrated portrait of Dobromir Iliev from Dobi Games">
<div class="nameplate"><h1>Dobromir Iliev</h1>
<p>Computer Science at Georgia Tech</p><small>B.S. · {YEAR}</small></div>
<a class="studioLink" href="#studio"><div class="samplePair" aria-hidden="true"><img src="assets/saddle.webp" width="320" height="180" alt=""><img src="assets/waves.webp" width="320" height="180" alt=""></div><span>3D gallery →</span></a>
</header>
<div class="folioDesk">
<nav class="mast" aria-label="Personal website">
<b>Explore</b>{menu}
<a class="galleryNav" data-section="studio" href="#studio">3D gallery</a>
<b>Links</b>
<a href="{GH}">GitHub</a>
<a href="{LINKEDIN}">LinkedIn</a>
<a href="{CHANNEL}">Dobi Games</a>
</nav>
<div role="main" id="chapters">{"".join(pages)}</div>
</div>
<div class="mobileLinks">{a(GH,"GitHub")} · {a(LINKEDIN,"LinkedIn")} · {a(CHANNEL,"Dobi Games")}</div>
<div class="signoff"><span>© Dobromir Iliev</span><span>Atlanta, GA</span>{a(GH+"/dobromiriiliev.github.io","Source code")}</div>
</div></div>"""
