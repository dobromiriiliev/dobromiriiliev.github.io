"""Public portfolio facts. Only add material cleared for public display."""

from fieldnotes import DETAILS, CONNECTIONS

NAME = "Dobromir Iliev"
ACCOUNT = "dobromiriiliev"
WEB = f"https://{ACCOUNT}.github.io/"
GH = f"https://github.com/{ACCOUNT}"
LINKEDIN = "https://www.linkedin.com/in/dobiiliev/"
PAPER = "https://doi.org/10.1109/UT61067.2025.10947443"
PAPER_TITLE = "A Novel Underwater Biomimetic Propulsion System Derived from Zebrafish Neurological Analysis"
PDF = "Dobromir-Iliev-Resume.pdf"
DEGREE = "B.S. in Computer Science"
YEAR = "Expected May 2028"
SCHOOL = "Georgia Institute of Technology"
BIO = "I study computer science at Georgia Tech. I build tools for scientific computing, machine learning and distributed systems."
Q = GH + "/qscope"
QREF = Q + "/blob/92922b21e55acf921de0c2ea0298be26703a5d3e/"
ZEBRA = (
    GH
    + "/An-Innovative-Energy-Efficient-Biomimetic-Propulsion-System-for-Submersibles-Derived-from-Zebrafish"
)
FOLD = GH + "/Combinatorial-Analysis-of-Folding-Pathways"
MATH = GH + "/1554-Visual-Companion"
CHANNEL = "https://www.youtube.com/channel/UC-Y4Vx_gghr7o3rSFTOWSig"


def item(key, short, title, role, time, skills, summary, links=(), *, body=""):
    return dict(
        id=key,
        short=short,
        title=title,
        role=role,
        time=time,
        skills=skills.split("|"),
        summary=summary,
        body=body,
        related=[],
        reasons={},
        links=list(links),
    )


def branch(key, title, color, icon, intro, *projects):
    return dict(
        id=key, title=title, color=color, icon=icon, intro=intro, items=list(projects)
    )


BRANCHES = [
    branch(
        "physics",
        "Scientific computing",
        "#57e0ff",
        "atom",
        "How do you test a model when the system itself is hard to measure?",
        item(
            "qscope",
            "Q-Scope",
            "Q-Scope",
            "Quantum hackathon · Team project",
            "2026",
            "Qiskit|Python|Bayesian inference|Active learning|Simulation",
            "For our Georgia Tech Quantum Hackathon project I simulated 98 experiments and used each measurement to choose the next one.",
            [
                ("Repository", Q),
                ("My contribution", Q + "/blob/main/TEAM.md"),
                ("Validation notes", QREF + "docs/VALIDATION.md"),
                ("Saved results", QREF + "assets/results/qscope_results.json"),
            ],
        ),
        item(
            "spectroscopy",
            "Spectroscopy",
            "Quantum spectroscopy",
            "Georgia Tech Research Institute",
            "Dec 2026 – Present",
            "Tensor networks|Numerical modeling|Quantum physics|Simulation",
            "I use tensor networks to simulate molecular spectra and compare chemically similar compounds.",
        ),
        item(
            "radar",
            "Radar simulation",
            "Radar simulation",
            "Research assistant · GTRI SEAL",
            "May 2026 – Present",
            "GitLab CI/CD|Regression testing|Simulation|Testing",
            "I automate numerical checks and performance tests for radar simulations at the Georgia Tech Research Institute.",
        ),
        item(
            "zebrafish",
            "Zebrafish",
            "Zebrafish propulsion",
            "Co-author · IEEE Underwater Technology",
            "2025",
            "MATLAB|Fluid dynamics|ROS|Prototyping|Simulation",
            "We studied how zebrafish swim and built a submersible that translates aspects of their movement into motor control.",
            [
                ("IEEE paper", PAPER),
                ("Repository", ZEBRA),
                ("Design log", ZEBRA + "/tree/main/logbook"),
            ],
        ),
    ),
    branch(
        "systems",
        "Systems",
        "#a79aff",
        "cpu",
        "What happens between the first line of a program and the machines that run it?",
        item(
            "helix",
            "Helix",
            "Helix compiler",
            "Compiler project",
            "",
            "C++|Parsing|Compilers|Optimization",
            "My compiler parses expressions, checks their meaning and simplifies the intermediate code before generating instructions.",
        ),
        item(
            "atlasfs",
            "AtlasFS",
            "AtlasFS",
            "Distributed file system",
            "",
            "C++|Linux|TCP/IP|Concurrency",
            "If a storage node stops responding in the middle of a read, AtlasFS looks up another copy of the same chunk and retries the request.",
        ),
        item(
            "relayipc",
            "RelayIPC",
            "RelayIPC",
            "Interprocess communication runtime",
            "",
            "C|Linux|POSIX|Concurrency",
            "I built a runtime for processes to exchange data through pipes, shared memory and Unix-domain sockets.",
        ),
        item(
            "makerspace",
            "AI Makerspace",
            "NVIDIA AI Makerspace",
            "Georgia Tech VIP · HPC engineering",
            "Aug 2024 – Dec 2024",
            "Linux|Slurm|GPU computing|Batch scheduling",
            "I built batch workflows for running CPU and GPU jobs on shared computing clusters.",
        ),
    ),
    branch(
        "learning",
        "Machine learning",
        "#f58cb7",
        "neural",
        "From documents to brain scans, the first engineering question is how to represent the input.",
        item(
            "ibm",
            "IBM Granite",
            "IBM Granite",
            "Machine learning intern",
            "May 2025 – Aug 2025",
            "Python|Docling|FAISS|Qdrant|Docker|Benchmarking|Retrieval",
            "I built a document ingestion pipeline and compared two ways to search document embeddings.",
            [
                (
                    "IBM workshop recap",
                    "https://www.linkedin.com/posts/nfulton_ibm-techxchange-dev-day-ai-workshop-and-activity-7370849581888225280-v3AM",
                )
            ],
        ),
        item(
            "emory",
            "Pathology",
            "Computational pathology",
            "Research intern · Emory University",
            "Jul 2024 – Sep 2024",
            "Python|QuPath|U-Net|DenseNet|Computer vision|Deep learning",
            "I automated a workflow for identifying and classifying regions of tissue in pathology images.",
        ),
        item(
            "rahnev",
            "Rahnev Lab",
            "Rahnev Lab",
            "Research · Georgia Tech",
            "",
            "Deep learning|fMRI|Neuroscience",
            "I worked with deep learning methods for analyzing functional MRI data in brain–computer interface research.",
        ),
        item(
            "soundings",
            "Soundings",
            "Soundings Graph",
            "Interactive study tool · macOS",
            "2026",
            "Python|Swift|Data visualization|Retrieval|Search",
            "I use Soundings to follow connections between study questions, even when the questions use different terminology.",
        ),
    ),
    branch(
        "tools",
        "Developer tools",
        "#ffac70",
        "terminal",
        "Small tools that make code review, source navigation and production work easier to repeat.",
        item(
            "relay",
            "Relay",
            "Relay",
            "Local coding assistant",
            "2026",
            "Python|Local models|Testing|Git",
            "I use Relay to propose and test code changes locally before I apply the patch.",
        ),
        item(
            "lens",
            "Token Lens",
            "Token Lens",
            "Developer tooling",
            "2026",
            "Python|Retrieval|Benchmarking|Search",
            "Given a long log or a folder of source files, Token Lens returns excerpts with their original line numbers.",
        ),
        item(
            "pilot",
            "Screen Pilot",
            "Screen Pilot",
            "Browser automation",
            "2026",
            "Python|Playwright|Accessibility",
            "Screen Pilot gives me a numbered view of the controls available in a separate browser session.",
        ),
        item(
            "capture",
            "Dual Capture",
            "Dual Capture",
            "Video workflow · macOS",
            "2026",
            "Python|FFmpeg|FCPXML",
            "Dual Capture prepares an editable Final Cut timeline from two recordings of the same session.",
        ),
        item(
            "central",
            "Dobi Central",
            "Dobi Central",
            "Project launcher · macOS",
            "2026",
            "JavaScript|CSS|Search|Interface design",
            "Dobi Central is the launcher I use on my Mac to open my projects and the tools I made for them.",
        ),
    ),
    branch(
        "teaching",
        "Teaching & media",
        "#ffda72",
        "layers",
        "I use animation, experiments and video to make technical ideas easier to see.",
        item(
            "companion",
            "1554 Visuals",
            "MATH 1554 Visual Companion",
            "Open-source mathematics resource",
            "",
            "Python|Manim|Linear algebra|Data visualization|Animation",
            "I made 42 animated scenes for the first chapter of Georgia Tech’s introductory linear algebra course.",
            [("Repository", MATH), ("Course map", MATH + "/blob/main/course_map.yaml")],
        ),
        item(
            "physics-ta",
            "Physics labs",
            "Physics teaching",
            "Undergraduate teaching assistant · Georgia Tech",
            "May 2025 – Present",
            "Mechanics|Electromagnetism|Teaching",
            "I teach mechanics and electromagnetism in undergraduate physics labs.",
        ),
        item(
            "club",
            "Developer Club",
            "Google Developer Club",
            "Founder and executive team member",
            "Aug 2026 – Present",
            "Community|Technical events|Mentoring",
            "I helped connect students with more than 20 developers through IBM TechXchange and DevFest.",
        ),
        item(
            "dobi",
            "Dobi Games",
            "Dobi Games",
            "Creator · Video and analytics",
            "",
            "Video production|Python|Data visualization|FCPXML",
            "I make gaming videos and build software to understand how people watch them.",
            [("YouTube channel", CHANNEL)],
        ),
        item(
            "soundings-math",
            "Soundings Math",
            "Soundings Math",
            "Mathematical animation · macOS",
            "2026",
            "C++|JavaScript|Data visualization|Animation",
            "I use my scene editor to animate a mathematical surface and trace the curves I want to explain.",
        ),
    ),
    branch(
        "math",
        "Applied math",
        "#68e6b2",
        "sigma",
        "Models for counting possibilities, testing randomness and comparing decisions under uncertainty.",
        item(
            "folding",
            "Protein folding",
            "Protein folding",
            "Computational modeling",
            "",
            "Python|Combinatorics|Lattice models|Simulation|Data visualization",
            "I modeled protein folding as a sequence of steps between configurations on a lattice.",
            [
                ("Repository", FOLD),
                ("Notebook", FOLD + "/blob/main/ProteinNetwork.ipynb"),
            ],
        ),
        item(
            "sandia",
            "Sandia",
            "Sandia National Laboratories",
            "Software engineering intern",
            "May 2023 – May 2024",
            "Python|Bash|Monte Carlo|GPU computing|Simulation",
            "I tested whether simulations produced the same random sequences on CPU and GPU clusters.",
        ),
        item(
            "shadowboxing",
            "Shadowboxing",
            "Shadowboxing",
            "Independent puzzle solution",
            "Dec 2026",
            "Python|OR-Tools|Constraint programming",
            "I solved Jane Street’s December puzzle by turning numerical and spatial clues into constraints.",
            [
                (
                    "Original puzzle",
                    "https://www.janestreet.com/puzzles/shadowboxing-index/",
                )
            ],
        ),
        item(
            "bloomberg",
            "Bloomberg",
            "Bloomberg Accelerator",
            "Student participant",
            "Sep 2024 – Dec 2024",
            "Backtesting|Options|Quantitative finance",
            "I compared option chains across strike prices and expiration dates using the Bloomberg Terminal.",
        ),
    ),
]
ITEMS = {i["id"]: i for b in BRANCHES for i in b["items"]}

assert set(ITEMS) == set(DETAILS)
for key, project in ITEMS.items():
    title, explanation, example = DETAILS[key]
    project.update(heading=title, body=explanation, example=example)
for line in CONNECTIONS:
    pair, reason = line.split(" | ")
    a, b = pair.split()
    for start, end in ((a, b), (b, a)):
        assert start != end and end not in ITEMS[start]["related"]
        ITEMS[start]["related"].append(end)
        ITEMS[start]["reasons"][end] = reason

# A stable repository number survives renames. New public builds are separate
# from the hand-written experience entries above.
from discover import MANAGED, SNAPSHOT, TOPICS
import json

PUBLIC = json.loads(SNAPSHOT.read_text())
FEED = json.loads(SNAPSHOT.with_name("feature_guides.json").read_text())
SUPPLEMENTS = []
NEW = []
public_by_id = {r["id"]: r for r in PUBLIC}
for number, key in MANAGED.items():
    old = next(u for label, u in ITEMS[key]["links"] if label == "Repository")
    if number not in public_by_id:
        ITEMS[key]["links"] = [
            (label, u) for label, u in ITEMS[key]["links"] if not u.startswith(old)
        ]
        continue
    new = GH + "/" + public_by_id[number]["name"]
    ITEMS[key]["links"] = [
        (label, u.replace(old, new)) for label, u in ITEMS[key]["links"]
    ]
for repo in PUBLIC:
    if repo["id"] in MANAGED:
        continue
    name = repo["name"]
    lang = repo["language"]
    signals = [TOPICS[t] for t in repo["topics"]]
    field, concept, _ = signals[0] if signals else ("tools", "cs2340", "Programming")
    skills = list(
        dict.fromkeys(([lang] if lang else []) + [s[2] for s in signals])
    ) or ["Programming"]
    key = "repo-" + str(repo["id"])
    label = name if len(name) <= 23 else name[:20] + "…"
    project = item(
        key,
        label,
        name,
        "Public GitHub project",
        repo["date"],
        "|".join(skills),
        (
            "Primary language on GitHub is " + lang + "."
            if lang
            else "Public project on GitHub."
        ),
        [("Repository", GH + "/" + name)],
        body=(
            "Topics include " + ", ".join(dict.fromkeys(s[2] for s in signals)) + "."
            if signals
            else "Open the repository for the code and project details."
        ),
    )
    project["course"] = concept
    project["auto"] = True
    # Stay inside public discovery. A rename follows the ID, while removal
    # or a visibility change drops the feature and its edges on rebuild.
    if repo["id"] == 1505314524:
        root = GH + "/" + name
        project.update(
            short="Dobi Atlas", title="Dobi Atlas", atlas=True,
            role="Canvas study maps · Chrome extension and Mac reader",
            time="2026",
            skills=["JavaScript", "IndexedDB", "Tree traversal", "Event handling"],
            summary="I built Dobi Atlas to turn my Canvas materials into a map of what I need to practice before an exam.",
            heading="How I check whether I understand a concept",
            body="I kept opening the same slides, problem sets and syllabus to figure out what I had missed. In Atlas I start with an exam, pick a concept and follow the link back to the page that introduced it. I can also start with my own notes.",
            example="For a basis problem I want to know why a particular set fails. Try the three sets above. A third vector can look different from both of the others and still lie in their plane. In Atlas I can work through a problem, check my reasoning and come back to the concept on my review timeline.",
            links=[("Repository", root), ("Chrome release", root + "/releases/latest"),
                   ("Setup guide", root + "#connect-your-school"), ("Privacy", root + "/blob/HEAD/PRIVACY.md")],
        )
        for peer, reason in [
            ("companion", "I used linear algebra visualizations to connect a calculation to its geometry."),
            ("soundings-math", "Both tools let me rotate a mathematical example and inspect it from another angle."),
        ]:
            for start, end in [(project, peer), (ITEMS[peer], key)]:
                start["related"].append(end)
                start["reasons"][end] = reason
    next(b for b in BRANCHES if b["id"] == field)["items"].append(project)
    ITEMS[key] = project
    NEW.append(project)


# The website, profile, LinkedIn destination and PDF use the same public order.
PUBLIC_WORK = [
    (repo, ITEMS[MANAGED.get(repo["id"], "repo-" + str(repo["id"]))]) for repo in PUBLIC
]


# Two reviewed walkthroughs live outside the original-project announcements.
# Keep the fork explicitly attributed and out of the résumé and profile feed.
for key, title, role, summary, skills, field, topic in [
    (
        "portfolio",
        "Interactive portfolio",
        "Personal website",
        "I built this website around a 3D tree that connects the concepts I studied with the projects where I used them.",
        "JavaScript|Python|Data visualization",
        "tools",
        "cs1332-3",
    ),
    (
        "prep-kit",
        "Data Prep Kit",
        "Public fork of Data Prep Kit",
        "The upstream PDF example removes duplicate documents before filtering the remaining text for quality.",
        "Python|Document processing",
        "learning",
        "cs2340-5",
    ),
]:
    source = FEED.get(key)
    if not source or not source.get("guide"):
        continue
    extra = item(
        key,
        "Portfolio" if key == "portfolio" else title,
        title,
        role,
        "",
        skills,
        summary,
        [("Repository", GH + "/" + source["name"])],
    )
    extra.update(auto=True, supplement=True, course=topic.split("-")[0], topic=topic)
    next(b for b in BRANCHES if b["id"] == field)["items"].append(extra)
    ITEMS[key] = extra
    SUPPLEMENTS.append(extra)

for row, project in PUBLIC_WORK:
    source = FEED.get(project["id"])
    if source and source["id"] == row["id"] and source["name"] == row["name"]:
        project["featureSource"] = source
for project in SUPPLEMENTS:
    project["featureSource"] = FEED[project["id"]]
