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
    PUBLIC_WORK,
)
from curriculum import PATHS, COURSES

NAV = [
    ("home", "Overview"),
    ("experience", "Experience"),
    ("projects", "Projects"),
    ("research", "Research"),
    ("tags", "Skills"),
    ("tree", "Skill tree"),
    ("writeups", "Lab"),
    ("notes", "Notes"),
]

# Shared by the site and README. Order follows the work, not release dates.
EXPERIENCE = [
    ("spectroscopy", "Georgia Tech Research Institute", "Research assistant", ITEMS["radar"]["time"],
     "I model molecular spectra with tensor networks and test radar simulations in GitLab CI."),
    ("ibm", "IBM Granite", "Machine learning intern", ITEMS["ibm"]["time"],
     "I built a document search pipeline that parsed 4–6 PDFs per second and compared FAISS with Qdrant."),
    ("sandia", "Sandia National Laboratories", "Software engineering intern", ITEMS["sandia"]["time"],
     "I automated six workflows with Python and Bash, cutting manual processing time by about 40%."),
]


def selected_projects():
    entries = [
        ("qscope", "Q-Scope", "Python · Qiskit",
         "Our team won the Georgia Tech Quantum Hackathon with a four-qubit simulation I built.", "Repository"),
        ("atlasfs", "AtlasFS", "C++ · Linux",
         "I built a distributed file system that retries a failed read on another server.", "Demo"),
        ("zebrafish", "Zebrafish propulsion", "MATLAB · ROS",
         "I co-authored an IEEE paper on controlling a submersible with neural signals.", "IEEE paper"),
        ("soundings-math", "Soundings Math", "C++ · JavaScript",
         "I built a 3D editor for exploring surfaces, curves and waves.", "Demo"),
    ]
    for _, item in PUBLIC_WORK:
        if item.get("atlas"):
            entries.append((item["id"], item["title"], "JavaScript · IndexedDB",
                            "My Canvas extension links exam topics to lectures and practice problems.", "Repository"))
    return entries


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
    if key == "soundings-math":
        text += '<a class="caseJump" href="design/soundings-math/">Read the interaction design case study →</a>'
    feed = i.get("featureSource")
    if feed or i.get("example") and key != "club":
        if not i.get("auto") or i.get("supplement") or i.get("atlas"):
            text += f'<p class="demoIntro">{e(i["summary"])}</p>'
        if feed:
            text += '<div class="featureIntro" hidden></div>'
        text += f'<div class="projectDemo" data-experiment="{e(key,quote=True)}"></div>'
        if feed:
            text += '<div class="featureBody" hidden></div>'
    if i.get("example"):
        text += (
            f'<h3>{e(i["heading"])}</h3><p>{e(i["body"])}</p><p>{e(i["example"])}</p>'
        )
    elif not i.get("supplement"):
        text += f'<div class="projectFallback"><p>{e(i["summary"])}</p><p>{e(i["body"])}</p></div>'
    if i.get("detected"):
        text += '<details class="evidenceMap"><summary>Skills found in the code</summary><ul>'
        for mark in i["detected"]:
            sid = mark["skill"]
            info = e(sid) + " · " + a(mark["url"], "Source")
            if mark["topic"]:
                c = COURSES[mark["topic"].split("-")[0]]
                t = next(t for t in c["topics"] if t["id"] == mark["topic"])
                info += " · " + trace(c, t, key, c["code"] + " / " + t["title"])
            peers = [p for p in ITEMS.values() if p["id"] != key and sid in p["skills"]]
            if peers and sid not in {
                "JavaScript",
                "Python",
                "C",
                "C++",
                "Java",
                "TypeScript",
            }:
                info += "<br>Also in " + ", ".join(
                    work(p["id"], p["short"]) for p in peers[:4]
                )
            text += "<li>" + info + "</li>"
        text += "</ul></details>"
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
    if i.get("atlas"):
        text += "<p>" + map_link(key, label="Try the basis lesson →") + "</p>"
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
    if not course and ITEMS[key].get("atlas"):
        return a("#math1554?topic=math1554-2&project=" + key + "&core=1", label)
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
    return f'<li><div class="itemTitle"><h4>{work(key,title)}</h4><small>{e(role)}</small></div><p>{e(i["summary"])}</p></li>'


def latest(static=False):
    """Only projects that passed public discovery, newest repository first."""
    from datetime import date

    rows = []
    for repo, item in PUBLIC_WORK:
        key = item["id"]
        updated = date.fromisoformat(repo["updated"])
        title = e(item["title"])
        route = "#" + ("" if static else "project-") + key
        tags = item["skills"][:4]
        skills = " · ".join(
            e(skill) if static else skill_link(key, skill) for skill in tags
        )
        source = a(GH + "/" + repo["name"], "Source code")
        tree = "" if static else (map_link(key, label="Skill tree") if item.get("atlas") else a(path_for(key), "Skill tree"))
        summary = item["summary"]
        if item.get("auto") and not item.get("atlas"):
            summary = ""
        rows.append(
            f"""<li data-public-id="{repo['id']}">
<div><small>Updated <time datetime="{updated.isoformat()}">{updated.strftime('%b %d, %Y')}</time></small>
<h4><a href="{route}">{title}</a></h4>
{f'<p>{e(summary)}</p>' if summary else ''}
<div class="buildSkills">{skills}</div></div>
<div class="evidence">{a(route, 'Project details' if item.get('auto') or static else 'Try the demo')}{tree}{source}</div></li>"""
        )
    navigation = (
        '<nav class="buildLinks" aria-label="Explore my work">'
        + a("#work" if static else "#projects", "All projects")
        + ("" if static else a("#tree", "3D skill tree"))
        + a(PDF, "Résumé")
        + a(GH, "GitHub")
        + "</nav>"
    )
    if not rows:
        return navigation + "<p>Visit the project index for my other work.</p>"
    return navigation + '<ol class="selectedWork buildList">' + "".join(rows) + "</ol>"


def intro():
    roles = []
    for key, org, title, date, summary in EXPERIENCE:
        details = (
            work("spectroscopy", "Spectroscopy") + " · " + work("radar", "Radar testing")
            if key == "spectroscopy" else work(key, "Document retrieval →" if key == "ibm" else "CPU and GPU testing →")
        )
        roles.append(f"""<li>
<div class="jobHeader"><h4>{e(org)}</h4><small>{e(date)}</small></div>
<div class="jobRole">{e(title)}</div><p>{e(summary)}</p>
<div class="jobLinks">{details}</div></li>""")
    rows = []
    for key, title, stack, summary, action in selected_projects():
        link = dict(ITEMS[key]["links"]).get(action, "#project-" + key)
        rows.append(f"""<li><div class="projectHeader"><h4>{work(key,title)}</h4>
<span>{e(stack)}</span></div><p>{e(summary)}</p>
<a class="proof" href="{e(link,quote=True)}" aria-label="{e(title)} · {action}">{'Code' if action == 'Repository' else action} →</a></li>""")
    return f"""
<section class="studyPair" aria-label="Product design case studies">
<div class="sectionHead"><h3>Design case studies</h3><a href="design/">Design portfolio →</a></div>
<div class="studyCovers">
<a href="design/soundings-math/"><img src="design/surface.svg" width="360" height="240" alt="">
<span><small>01 / 3D interaction</small><strong>Soundings Math</strong>Compare two curves without moving the camera.<b>Explore the surface →</b></span></a>
<a href="design/dobi-atlas/"><img src="design/evidence.svg" width="360" height="240" alt="">
<span><small>02 / Study tools</small><strong>Dobi Atlas</strong>Check a practice answer against the course notes.<b>Try a review →</b></span></a>
</div></section>
<div class="sectionHead" style="padding:14px 0 18px;flex-wrap:wrap;gap:8px"><h3>Engineering, analytics and operations</h3><a href="work/">Explore six work samples →</a></div>
<div class="welcome">
<section class="career">
<div class="sectionHead"><h3>Experience</h3>{a("#experience", "All roles →")}</div>
<ol class="jobList">{"".join(roles)}</ol>
</section>
<section class="projectShelf">
<div class="sectionHead"><h3>Selected projects</h3>{a("#projects", "All projects →")}</div>
<ul class="selectedWork">{"".join(rows)}</ul>
</section>
</div>
<div class="mapStrip"><h3>Skills in practice</h3>
<p>Follow a course concept into a project, or see which projects share a skill.</p>
<nav aria-label="Interactive views">{a("#tree","3D skill tree →")}{a("#network","Project network →")}</nav></div>
"""


def lab():
    return f"""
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
<div class="trailLink">{a("#project-soundings-math","Change the cross sections →")}</div>
</div>
<div hidden data-demo="2">
<h4>{work("atlasfs","AtlasFS")}</h4>
<p>Take a storage server offline. The client tries another copy of the same chunk. Turn off all three to see what happens when there’s no replica left to read.</p>
<div class="trailLink">{a("#project-atlasfs","Trace the read in 3D →")}</div>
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
        if category and slug != "latest":
            previous = {
                "projects": "Projects",
                "notes": "Course notes",
                "writeups": "Lab",
            }[category]
            crumb = (
                '<nav class="backlink">' + a("#" + category, "← " + previous) + "</nav>"
            )
        else:
            crumb = ""
        pages.append(
            f'<section hidden class="folioPage" data-view="{slug}" data-section="{category or slug}" data-title="{e(heading,quote=True)}"><div class="folioBox">{crumb}<h2 tabindex="-1">{e(heading)}</h2>{body}</div></section>'
        )

    section("home", "Overview", intro())
    section("latest", "Public repositories", latest(), "projects")
    citation = f"<p>A. Goyal, D. Iliev and R. Guardado. {a(PAPER,PAPER_TITLE)}. <em>IEEE Underwater Technology</em>, 2025.</p>"
    section(
        "research",
        "Research",
        "<p>I use simulations to study physical systems, from radar signals and molecular spectra at GTRI to the swimming motion of zebrafish.</p><h3>Publication</h3>"
        + '<div class="publication">' + citation + '</div>'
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
                        "makerspace",
                        "emory",
                        "sandia",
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
        '<p class="latestEntry">'
        + a("#latest", "Public repositories →") + " · " + a("#network", "Explore the network →")
        + "</p>"
        + '<label class="filterSite">Find a project or skill <input type="search" id="lookup" placeholder="e.g. simulation"></label><nav class="folderTabs" aria-label="Filter projects by field"><button data-area="" aria-pressed="true">All</button>'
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
        "Interactive lab",
        lab() + '<h3>Engineering writeups</h3><ul class="booklist">'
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
    index += ' <p><a href="study/">Open Course Atlas or import a class →</a></p>'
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
                + a("study/#" + c["id"], "Study this course in 3D →")
                + " · "
                + a("#" + c["id"], "See the project connections")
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
<nav class="actionsBar" aria-label="Contact and résumé">{a(GH,"GitHub")}{a(LINKEDIN,"LinkedIn")}<a href="{PDF}" class="mobileCV" target="_blank" rel="noopener" title="Open résumé (PDF)">Résumé <small>PDF</small></a></nav>
<div class="quick"><label><input id="quickSearch" autocomplete="off" type="search" aria-label="Search the website" placeholder="Search"><kbd>/</kbd></label><div id="matches" hidden></div></div>
</div>
<header class="identity">
<img class="portrait" width="96" height="96" src="assets/channel.webp" alt="Illustrated portrait of Dobromir Iliev">
<div class="nameplate"><h1>Dobromir Iliev</h1>
<p>Product design &amp; software engineering</p>
<small>Georgia Tech · B.S. in Computer Science · {YEAR}</small></div>
<div class="headerPlot" aria-hidden="true"></div>
</header>
<div class="folioDesk">
<nav class="mast" aria-label="Portfolio sections">{menu}</nav>
<div role="main" id="chapters">{"".join(pages)}</div>
</div>

<div class="signoff"><span>© Dobromir Iliev</span><span>Atlanta, GA</span>{a(CHANNEL, "Dobi Games")}{a(GH+"/dobromiriiliev.github.io","Source code")}</div>
</div></div>"""
