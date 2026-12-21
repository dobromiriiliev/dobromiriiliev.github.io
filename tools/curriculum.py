"""Connect concepts from my coursework with examples from across my portfolio."""

from catalog import NEW, SUPPLEMENTS, PUBLIC_WORK, FEED, ITEMS
from connections import apply
from fieldnotes import SKILLS
from topics import attach


def concept(code, title, icon, idea, **examples):
    return dict(
        id=code.lower().replace(" ", ""),
        code=code,
        title=title,
        icon=icon,
        idea=idea,
        examples=examples,
    )


def path(title, color, icon, *courses):
    return dict(title=title, color=color, icon=icon, courses=courses)


# The order inside each branch is a reading path. A project may demonstrate
# several concepts, and each project provides the skills for all its appearances.
PATHS = [
    path(
        "Software",
        "#7bddff",
        11,
        concept(
            "CS 1331",
            "Objects",
            28,
            "Give each part of a program its own state and behavior.",
            pilot="Represent a browser control as a numbered action.",
            helix="Represent source expressions as nodes in a syntax tree.",
            capture="Keep the two recordings together as one editable pair.",
        ),
        concept(
            "CS 1332",
            "Data structures",
            3,
            "Choose how to store information based on the operations it needs.",
            helix="Walk a syntax tree to check the meaning of a program.",
            atlasfs="Look up the machines that hold each file chunk.",
            soundings="Connect related questions in a graph.",
            lens="Find matching lines while preserving their source locations.",
        ),
        concept(
            "CS 2340",
            "Software design",
            29,
            "Separate responsibilities so each part can change independently.",
            central="Bring file search and launching into one desktop interface.",
            capture="Separate media conversion from timeline construction.",
            relay="Separate proposing a patch, testing it and applying it.",
            pilot="Refresh the available actions after each browser interaction.",
            dobi="Connect video editing with tools for studying audience retention.",
        ),
        concept(
            "CS 2110",
            "Architecture",
            34,
            "Trace what happens between a program and the hardware that runs it.",
            helix="Simplify intermediate instructions before generating code.",
            atlasfs="Protect a shared chunk while a write is in progress.",
            relayipc="Move data between processes through shared memory and pipes.",
            makerspace="Choose CPU and GPU resources for a compute job.",
        ),
    ),
    path(
        "Algorithms",
        "#c7a5ff",
        20,
        concept(
            "MATH 2106",
            "Proofs",
            10,
            "Explain why a step is valid for every case under consideration.",
            companion="Show why row operations preserve a solution set.",
            shadowboxing="Eliminate a configuration when it contradicts a clue.",
        ),
        concept(
            "CS 2051",
            "Discrete math",
            18,
            "Use logic and graphs to express relationships among finite choices.",
            shadowboxing="Translate spatial clues into logical constraints.",
            folding="Connect lattice configurations with legal moves.",
        ),
        concept(
            "MATH 3012",
            "Combinatorics",
            20,
            "Analyze the ways a set of objects can be arranged.",
            folding="Study possible paths between protein configurations.",
            shadowboxing="Constrain the ways to fill five interdependent grids.",
        ),
        concept(
            "CS 3510",
            "Algorithm design",
            7,
            "Choose which possibilities to examine and which to discard.",
            qscope="Choose the experiment with the highest expected information gain.",
            ibm="Compare two algorithms for retrieving nearby document vectors.",
            shadowboxing="Prune the search with constraints on 979 cells.",
            lens="Rank excerpts by relevance to a query.",
        ),
    ),
    path(
        "Language",
        "#ff9fc8",
        10,
        concept(
            "ENGL 1102",
            "Writing",
            4,
            "Develop an explanation around a question and the evidence for it.",
            zebrafish="Explain how observations of swimming informed a robot design.",
            companion="Turn a linear algebra argument into a sequence of visual steps.",
            dobi="Shape a story through the order and timing of video edits.",
        ),
        concept(
            "LING 2100",
            "Linguistics",
            10,
            "Distinguish the structure of a sentence from its meaning.",
            soundings="Link questions by meaning even when their wording differs.",
            helix="Separate syntax from semantic checks in a programming language.",
        ),
        concept(
            "ML 2500",
            "Culture",
            14,
            "Consider how audiences with different backgrounds interpret an idea.",
            club="Bring student and professional developer communities together.",
            **{
                "physics-ta": "Explain a physics experiment to students with different starting points."
            }
        ),
    ),
    path(
        "Modeling",
        "#77efbf",
        28,
        concept(
            "MATH 1554",
            "Linear algebra",
            29,
            "Represent data and transformations with vectors and matrices.",
            companion="Animate how a matrix transforms a coordinate grid.",
            spectroscopy="Represent molecular systems with networks of tensors.",
            ibm="Encode documents as vectors and compare their distances.",
            rahnev="Connect patterns of brain activity to model representations.",
        ),
        concept(
            "CS 2740",
            "Computation",
            11,
            "Turn mathematical descriptions into calculations a computer can perform.",
            qscope="Simulate a four-qubit model under competing hypotheses.",
            sandia="Compare random sequences generated on different hardware.",
            spectroscopy="Compute simulated spectra for similar compounds.",
        ),
        concept(
            "MATH 2551",
            "Multivariable",
            19,
            "Describe surfaces and quantities that vary across space.",
            zebrafish="Model water flow around the hull of a submersible.",
            **{
                "soundings-math": "Draw surfaces and curves in a three-dimensional scene."
            }
        ),
        concept(
            "MATH 2552",
            "Diff. equations",
            17,
            "Use rates of change to model how a system evolves.",
            zebrafish="Simulate the motion of fluid around a swimming robot.",
            **{
                "physics-ta": "Connect force and acceleration to the motion measured in a lab."
            }
        ),
    ),
    path(
        "Science",
        "#ffcf70",
        19,
        concept(
            "PHYS 2211",
            "Mechanics",
            17,
            "Relate forces and motion to measurements in a physical system.",
            **{
                "physics-ta": "Guide students through experiments on motion and forces.",
                "zebrafish": "Translate a swimming motion into motor control.",
            }
        ),
        concept(
            "APPH 1040",
            "Health science",
            22,
            "Consider what a measurement can tell us about the body.",
            emory="Identify regions of interest in digital tissue samples.",
            rahnev="Study measurements of brain activity from fMRI.",
        ),
        concept(
            "MATH 3740",
            "Probability",
            19,
            "Quantify uncertainty when measurements vary between runs.",
            qscope="Update the likelihood of each hypothesis after a measurement.",
            sandia="Test the reproducibility of Monte Carlo inputs.",
            radar="Distinguish regression errors from random variation.",
            bloomberg="Backtest a strategy using historical options data.",
            emory="Classify tissue regions with a pretrained model.",
            dobi="Compare audience retention at different moments in a video.",
        ),
    ),
    path(
        "Engineering",
        "#ff9d7b",
        13,
        concept(
            "ECE 1100",
            "Prototyping",
            16,
            "Test an engineering idea by connecting hardware and software.",
            zebrafish="Connect a printed hull to motors controlled with ROS.",
            makerspace="Match compute jobs to available GPU hardware.",
        ),
        concept(
            "PUBP 1142",
            "Teamwork",
            36,
            "Coordinate roles and share results across a team.",
            club="Work with engineers to organize developer events for students.",
            zebrafish="Coordinate simulation, fabrication and robot control.",
            qscope="Build the simulation and inference loop for a hackathon team.",
        ),
        concept(
            "VIP 2601",
            "Project teams",
            13,
            "Make experiments repeatable for others using shared infrastructure.",
            makerspace="Specify resources and submit repeatable jobs with Slurm.",
            sandia="Automate six workflows for running scientific calculations.",
            radar="Run numerical checks in a shared build pipeline.",
        ),
    ),
]

COURSES = {c["id"]: c for p in PATHS for c in p["courses"]}
attach(COURSES)
for extra in SUPPLEMENTS:
    c = COURSES[extra["course"]]
    c["examples"][extra["id"]] = extra["summary"]
    next(t for t in c["topics"] if t["id"] == extra["topic"])["examples"].append(
        extra["id"]
    )

for project in NEW:
    if project.get("atlas"):
        for concept_id, explanation in [
            ("math1554-2", "Test when a third vector adds a dimension to a span."),
            ("cs2051-3", "Follow prerequisite links from an exam topic to an earlier idea."),
            ("cs2340-4", "Use practice results to decide which concept to revisit."),
        ]:
            c = COURSES[concept_id.split("-")[0]]
            c["examples"][project["id"]] = explanation
            next(t for t in c["topics"] if t["id"] == concept_id)["examples"].append(project["id"])
        continue
    c = COURSES[project["course"]]
    c["examples"][project["id"]] = "Public repository · " + ", ".join(
        project["skills"][:3]
    )

    label = project["skills"][-1]
    topic = next((t for t in c["topics"] if t["title"].lower() == label.lower()), None)
    if not topic:
        topic = dict(
            id=c["id"] + "-auto-" + project["id"],
            title=label,
            idea="Public projects grouped by their GitHub language or topic.",
            examples=[],
        )
        c["topics"].append(topic)
    topic["examples"].append(project["id"])


# Add evidence after the hand-written curriculum is built. Manual edges win.
sources = {project["id"]: row for row, project in PUBLIC_WORK}
sources.update({project["id"]: FEED[project["id"]] for project in SUPPLEMENTS})
apply(ITEMS, COURSES, SKILLS, sources)
