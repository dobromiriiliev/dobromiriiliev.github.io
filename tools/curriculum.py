"""Georgia Tech course references for a concept map, not an enrollment record."""

from catalog import NEW

CC = "https://www.cc.gatech.edu/academics/threads/"
CAT = "https://catalog.gatech.edu/programs/"


def concept(code, title, icon, idea, **examples):
    return dict(
        id=code.lower().replace(" ", ""),
        code=code,
        title=title,
        icon=icon,
        idea=idea,
        examples=examples,
    )


def path(title, color, icon, source, *courses):
    return dict(title=title, color=color, icon=icon, source=source, courses=courses)


PATHS = [
    path(
        "CS foundations",
        "#e3edff",
        11,
        CAT + "computer-science-bs/",
        concept(
            "CS 1301",
            "Programming",
            11,
            "Break a repeatable task into inputs, steps and outputs.",
            lens="Find matching source lines and return short excerpts.",
            capture="Read media metadata to prepare an editable timeline.",
            pilot="Turn browser controls into repeatable actions.",
        ),
        concept(
            "CS 1331",
            "Objects & interfaces",
            28,
            "Give each part of a program one responsibility and a clear interface.",
            central="Organize files, tools and launch actions behind a common interface.",
            relay="Separate patch proposals from review and application.",
            pilot="Represent a browser control and the actions it supports.",
        ),
        concept(
            "CS 1332",
            "Data structures",
            3,
            "Choose how to represent a problem so the next operation is simple.",
            helix="Represent source code as an abstract syntax tree.",
            atlasfs="Index file chunks and their replicas by location.",
            soundings="Use a graph to link related questions.",
        ),
        concept(
            "CS 2050",
            "Discrete math",
            18,
            "Use logic, graphs and counting to describe which choices are possible.",
            shadowboxing="Translate spatial and numerical clues into constraints.",
            folding="Count paths between protein configurations on a lattice.",
        ),
        concept(
            "CS 3510",
            "Algorithms",
            20,
            "Choose a search or optimization strategy and study its cost.",
            shadowboxing="Prune impossible combinations across five grids.",
            qscope="Rank 98 measurements by expected information gain.",
            ibm="Benchmark two approaches to nearest-neighbor retrieval.",
        ),
    ),
    path(
        "Systems",
        "#72e1ff",
        39,
        CC + "systems-architecture",
        concept(
            "CS 2110",
            "Computer organization",
            34,
            "Connect program instructions to the way a machine stores and processes data.",
            helix="Translate a program into lower-level instructions.",
            relayipc="Coordinate processes around shared memory.",
        ),
        concept(
            "CS 2200",
            "Systems & networks",
            36,
            "Move data between machines and decide how to handle failure.",
            atlasfs="Route chunk requests to a healthy replica after a missed heartbeat.",
            relayipc="Exchange data over pipes and Unix-domain sockets.",
        ),
        concept(
            "CS 3210",
            "Operating systems",
            27,
            "Coordinate concurrent programs and share finite resources.",
            relayipc="Synchronize processes with semaphores and manage their lifetimes.",
            makerspace="Schedule CPU and GPU jobs on shared clusters.",
            atlasfs="Protect individual chunks with reader–writer locks.",
        ),
    ),
    path(
        "AI",
        "#ffa2c6",
        40,
        CC + "intelligence",
        concept(
            "CS 3600",
            "Search & reasoning",
            7,
            "Use search, constraints or uncertainty to decide which action to take.",
            shadowboxing="Use a constraint solver to search for a consistent solution.",
            qscope="Update the possible diagnoses after each measurement.",
            relay="Route coding tasks to a local language model.",
        ),
        concept(
            "CS 4641",
            "Machine learning",
            15,
            "Represent inputs numerically so a model can compare or classify them.",
            ibm="Compare FAISS and Qdrant on document embeddings.",
            soundings="Retrieve questions that are close in meaning.",
            qscope="Choose experiments adaptively as evidence accumulates.",
        ),
        concept(
            "CS 4644",
            "Deep learning",
            20,
            "Use neural networks to learn patterns in images and other high-dimensional inputs.",
            emory="Segment tissue with U-Net and classify regions with DenseNet.",
            rahnev="Analyze patterns in functional MRI data.",
        ),
    ),
    path(
        "Modeling",
        "#86ecb5",
        44,
        CAT + "modeling-simulation-systems-architecture-computer-science-bs/",
        concept(
            "MATH 1554",
            "Linear algebra",
            18,
            "Use vectors, matrices and transformations to represent a system.",
            companion="Animate how matrices transform a grid and how elimination works.",
            spectroscopy="Use tensor networks to represent molecular systems.",
        ),
        concept(
            "CX 4140",
            "Computational models",
            28,
            "Represent the state of a system and specify how it can change.",
            folding="Estimate energy from contacts in a lattice model.",
            spectroscopy="Compare predicted spectral signatures.",
            bloomberg="Compare option chains and backtest a trading strategy.",
            **{"physics-ta": "Compare a prediction with a lab measurement."}
        ),
        concept(
            "CX 4230",
            "Simulation",
            17,
            "Run a model and check its output against observations or repeat runs.",
            radar="Separate numerical regressions from ordinary simulation noise.",
            sandia="Compare seeded Monte Carlo runs on CPU and GPU clusters.",
            zebrafish="Simulate water flow before testing a physical prototype.",
            qscope="Simulate candidate quantum measurements in Qiskit.",
        ),
    ),
    path(
        "Media",
        "#ffd875",
        41,
        CC + "media",
        concept(
            "CS 2340",
            "Software design",
            29,
            "Build tools around the tasks people need to perform.",
            central="Design a desktop launcher for finding work and opening tools.",
            capture="Turn two recordings into one editable timeline.",
            pilot="Design a consistent interface for navigating a browser.",
        ),
        concept(
            "CS 3451",
            "Computer graphics",
            12,
            "Turn mathematical objects into readable images and animations.",
            **{
                "soundings-math": "Render curves and surfaces with animated traces.",
                "companion": "Animate row operations and linear transformations.",
            }
        ),
        concept(
            "CS 4460",
            "Data visualization",
            19,
            "Choose visual encodings that make relationships and changes easier to see.",
            soundings="Explore relationships between study questions in 3D.",
            dobi="Compare audience retention across video edits.",
            folding="Show how configurations connect along folding paths.",
        ),
    ),
]
COURSES = {c["id"]: c for p in PATHS for c in p["courses"]}
for project in NEW:
    c = COURSES[project["course"]]
    c["examples"][project["id"]] = "Public repository · " + ", ".join(
        project["skills"][:3]
    )
