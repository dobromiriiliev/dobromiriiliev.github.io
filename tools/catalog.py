"""Public portfolio facts. Only add material cleared for public display."""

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


def item(key, short, title, role, time, skills, summary, body, related, links=()):
    return dict(
        id=key,
        short=short,
        title=title,
        role=role,
        time=time,
        skills=skills.split("|"),
        summary=summary,
        body=body,
        related=related.split(),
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
            "I built the quantum simulation and inference loop for a diagnostic that chooses what to measure next.",
            "One coupling in a four-qubit Ising model has drifted. I used Qiskit to predict the outcomes of 98 experiments across 60 hypotheses. After each measurement, the algorithm updates its beliefs and picks the next experiment by expected information gain. Our team won the Georgia Tech Quantum Hackathon.",
            "spectroscopy sandia ibm",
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
            "Small differences in molecular structure can change the peaks in a spectrum. My research focuses on representing those systems computationally and comparing their predicted signatures.",
            "qscope folding",
        ),
        item(
            "radar",
            "Radar simulation",
            "Radar simulation",
            "Research assistant · GTRI SEAL",
            "May 2026 – Present",
            "GitLab CI/CD|Regression testing|Simulation|Testing",
            "I automate numerical checks and performance tests for radar simulations at the Georgia Tech Research Institute.",
            "I integrated regression tests into the build process and examined how output varies across runs. The goal is to tell a genuine change in model behavior from ordinary stochastic variation.",
            "sandia makerspace",
        ),
        item(
            "zebrafish",
            "Zebrafish",
            "Zebrafish propulsion",
            "Co-author · IEEE Underwater Technology",
            "2025",
            "MATLAB|Fluid dynamics|ROS|Prototyping|Simulation",
            "We studied how zebrafish swim and built a submersible that translates aspects of their movement into motor control.",
            "With Anish Goyal and Ricardo Guardado, I worked on a design that connected biological signals, fluid simulation and a physical prototype. We simulated water flow in MATLAB, 3D-printed the hull and used ROS to control motor speed.",
            "folding radar",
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
            "I built a compiler that turns source text into an abstract syntax tree, checks its meaning and generates code.",
            "An intermediate representation gives the compiler a place to simplify programs. I implemented constant folding, constant propagation and dead-code elimination before code generation.",
            "relayipc shadowboxing",
        ),
        item(
            "atlasfs",
            "AtlasFS",
            "AtlasFS",
            "Distributed file system",
            "",
            "C++|Linux|TCP/IP|Concurrency",
            "I built a coordinator that tracks replicas of file chunks across storage nodes and reroutes requests when a node stops responding.",
            "Each chunk has its own reader–writer lock. Independent writes can proceed in parallel while a conflicting write waits. Missed heartbeats trigger a retry against another replica.",
            "relayipc makerspace",
        ),
        item(
            "relayipc",
            "RelayIPC",
            "RelayIPC",
            "Interprocess communication runtime",
            "",
            "C|Linux|POSIX|Concurrency",
            "I built a runtime for processes to exchange data through pipes, shared memory and Unix-domain sockets.",
            "The runtime starts child processes with fork and exec, coordinates shared memory with semaphores and manages file descriptors throughout the process lifecycle.",
            "atlasfs helix relay",
        ),
        item(
            "makerspace",
            "AI Makerspace",
            "NVIDIA AI Makerspace",
            "Georgia Tech VIP · HPC engineering",
            "Aug 2024 – Dec 2024",
            "Linux|Slurm|GPU computing|Batch scheduling",
            "I built batch workflows for running CPU and GPU jobs on shared computing clusters.",
            "Using Slurm, I defined resource requests and job scripts so experiments could run on the appropriate hardware and be repeated under consistent conditions.",
            "sandia atlasfs radar",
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
            "Docling parsed PDFs into text and tables. I split the output into chunks, benchmarked FAISS and Qdrant as alternative vector search backends, integrated more than ten REST APIs and packaged the pipeline with Docker.",
            "soundings relay qscope",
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
            "Python and paquo connected the pipeline to QuPath. A pretrained U-Net segmented tissue regions, then a pretrained DenseNet classified each region of interest.",
            "rahnev soundings",
        ),
        item(
            "rahnev",
            "Rahnev Lab",
            "Rahnev Lab",
            "Research · Georgia Tech",
            "",
            "Deep learning|fMRI|Neuroscience",
            "I worked with deep learning methods for analyzing functional MRI data in brain–computer interface research.",
            "The problem connects a measured pattern of brain activity to a computational representation that a model can use. This work was part of the lab’s research on noninvasive interfaces.",
            "emory spectroscopy",
        ),
        item(
            "soundings",
            "Soundings",
            "Soundings Graph",
            "Interactive study tool · macOS",
            "2026",
            "Python|Swift|Data visualization|Retrieval|Search",
            "I built a study tool that connects questions by meaning and lets me explore related prompts in three dimensions.",
            "The app brings together search, a semantic map and a practice interface. A native Mac interface adds voice input and on-screen text recognition to the study workflow.",
            "ibm companion pilot",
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
            "I built a local coding workflow that separates proposing a patch from applying it.",
            "Relay collects project context, routes a request to a local model and returns a proposed change for review. Test runs and a separate apply step keep the original working tree under my control.",
            "lens ibm relayipc",
        ),
        item(
            "lens",
            "Token Lens",
            "Token Lens",
            "Developer tooling",
            "2026",
            "Python|Retrieval|Benchmarking|Search",
            "I built a tool for finding the relevant lines in large logs and source files.",
            "The tool compares a compact excerpt with its input and tracks how much text each version contains. It keeps line references so I can return to the surrounding source when a result needs context.",
            "relay soundings central",
        ),
        item(
            "pilot",
            "Screen Pilot",
            "Screen Pilot",
            "Browser automation",
            "2026",
            "Python|Playwright|Accessibility",
            "I built a browser automation tool that can work in an isolated Chrome session.",
            "The interface turns visible page controls into numbered actions. Each action returns a fresh view so the next interaction can target the page as it is now.",
            "relay soundings",
        ),
        item(
            "capture",
            "Dual Capture",
            "Dual Capture",
            "Video workflow · macOS",
            "2026",
            "Python|FFmpeg|FCPXML",
            "I built an import tool to take paired recordings into Final Cut Pro.",
            "The tool inspects the source media and prepares an editable timeline. That lets me start with the recordings together and keep the original files intact.",
            "dobi pilot",
        ),
        item(
            "central",
            "Dobi Central",
            "Dobi Central",
            "Project launcher · macOS",
            "2026",
            "JavaScript|CSS|Search|Interface design",
            "I built a desktop app to find and open my projects, files and development tools in one place.",
            "The home screen groups files by purpose and puts recent work beside shortcuts to the tools I use most. This portfolio uses the same pixel landscape, computer and folder icons.",
            "lens relay soundings-math",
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
            "MATH 1554",
            "MATH 1554 Visual Companion",
            "Open-source mathematics resource",
            "",
            "Python|Manim|Linear algebra|Data visualization|Animation",
            "I made 42 animated scenes for the first chapter of Georgia Tech’s introductory linear algebra course.",
            "The sequence follows the course notes. It shows why a row operation preserves the solution set, how columns span a space and what a matrix does to a coordinate grid.",
            "physics-ta soundings-math folding",
            [("Repository", MATH), ("Course map", MATH + "/blob/main/course_map.yaml")],
        ),
        item(
            "physics-ta",
            "Physics labs",
            "Physics teaching",
            "Undergraduate teaching assistant · Georgia Tech",
            "May 2025 – Present",
            "Mechanics|Electromagnetism|Teaching",
            "I teach mechanics and electromagnetism in the PHYS 2211 and 2212 labs.",
            "I guide students from a physical prediction to a measurement, then help them interpret differences between the model and the data they collected.",
            "companion radar",
        ),
        item(
            "club",
            "Developer Club",
            "Google Developer Club",
            "Founder and executive team member",
            "Aug 2026 – Present",
            "Community|Technical events|Mentoring",
            "I helped connect students with more than 20 developers through IBM TechXchange and DevFest.",
            "I worked with Google engineers on club activities around DevFest and Google Summer of Code, giving students a place to discuss projects with working developers.",
            "ibm physics-ta",
        ),
        item(
            "dobi",
            "Dobi Games",
            "Dobi Games",
            "Creator · Video and analytics",
            "",
            "Video production|Python|Data visualization|FCPXML",
            "I make gaming videos and build software to understand how people watch them.",
            "My Watch Lab dashboard compares audience retention across edits. I also built Media Desk to place relevant clips, stills and audio in editable Final Cut timelines.",
            "capture companion",
            [("YouTube channel", CHANNEL)],
        ),
        item(
            "soundings-math",
            "Soundings Math",
            "Soundings Math",
            "Mathematical animation · macOS",
            "2026",
            "C++|JavaScript|Data visualization|Animation",
            "I built a scene editor for illustrating mathematical ideas with animated surfaces, curves and captions.",
            "For a saddle point, I trace two directions through the same point. One curve climbs while the other falls. That scene’s Web 2003 style inspired the colors and controls of this skill tree.",
            "companion soundings central",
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
            "The model enumerates possible paths and estimates free energy from contacts between residues. A network view lets me examine a subset of those paths. This project received an MSOE protein modeling scholarship.",
            "zebrafish spectroscopy companion",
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
            "I repeated simulations with fixed seeds and matching inputs, then compared the generated sequences for exact matches. I also automated six scientific data workflows in Python and Bash.",
            "qscope makerspace radar",
        ),
        item(
            "shadowboxing",
            "Shadowboxing",
            "Shadowboxing",
            "Independent puzzle solution",
            "Dec 2026",
            "Python|OR-Tools|Constraint programming",
            "I solved Jane Street’s December puzzle by turning numerical and spatial clues into constraints.",
            "The five grids span 979 cells. I encoded the rules in OR-Tools CP-SAT so the solver could discard impossible configurations while satisfying the clues together.",
            "helix folding",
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
            "I worked with a hedge fund manager to examine the contracts and backtested a strategy for a student competition. I placed third among Georgia Tech participants.",
            "sandia shadowboxing",
        ),
    ),
]
ITEMS = {i["id"]: i for b in BRANCHES for i in b["items"]}

# A stable repository number survives renames. New public builds are separate
# from the hand-written experience entries above.
from discover import MANAGED, SNAPSHOT, TOPICS
import json

PUBLIC = json.loads(SNAPSHOT.read_text())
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
    field, concept, _ = signals[0] if signals else ("tools", "cs1301", "Programming")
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
        (
            "Topics include " + ", ".join(dict.fromkeys(s[2] for s in signals)) + "."
            if signals
            else "Open the repository for the code and project details."
        ),
        "",
        [("Repository", GH + "/" + name)],
    )
    project["course"] = concept
    project["auto"] = True
    next(b for b in BRANCHES if b["id"] == field)["items"].append(project)
    ITEMS[key] = project
    NEW.append(project)
