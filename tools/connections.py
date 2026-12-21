"""Allowlisted, auditable examples of course concepts in public source files."""

import json
from pathlib import Path
import re
from urllib.parse import quote

STORE = Path(__file__).with_name("connections.json")
# A tool can be a skill without implying a particular course concept.
# Topic IDs refer only to the established course map. Never create courses here.
RULES = {
    "numpy": (
        "NumPy",
        None,
        "Array calculations in Python.",
        r"(?m)^\s*(?:from numpy(?:\.|\s)|import numpy\b)",
    ),
    "plot": (
        "Matplotlib",
        "engl1102-2",
        "Plots make the measurements easier to compare.",
        r"\b(?:plt|ax)\.(?:plot|scatter|bar|hist|plot_surface)\s*\(",
    ),
    "scipy": (
        "SciPy",
        None,
        "Scientific functions from SciPy.",
        r"(?m)^\s*(?:from scipy[.\s]|import scipy\b)",
    ),
    "data": (
        "pandas",
        None,
        "Tabular data processing.",
        r"\b(?:pd|pandas)\.(?:DataFrame|read_csv|read_parquet)\(",
    ),
    "paired": (
        "Paired tests",
        "vip2601-4",
        "A paired test compares corresponding measurements under two conditions.",
        r"\bttest_rel\s*\(",
    ),
    "random": (
        "Random sampling",
        "math3740-2",
        "A sampler draws observations from a distribution.",
        r"\b(?:rng|random|np\.random)\.(?:choice|normal|uniform|multinomial|binomial|poisson|sample|randn)\(",
    ),
    "variance": (
        "Variance",
        "math3740-3",
        "Variance or standard deviation quantifies spread across observations.",
        r"\b(?:np|statistics|numpy)\.(?:std|var|stdev|variance)\(",
    ),
    "bayes": (
        "Bayesian inference",
        "math3740-1",
        "An observation changes the relative weights of the hypotheses.",
        r"(?i)\b(?:update_posterior|bayesian_update|bayes_update|posterior_update)\s*\(",
    ),
    "entropy": (
        "Information gain",
        "cs3510-1",
        "Expected information gain scores a choice by how much uncertainty it can remove.",
        r"\b(?:expected_information_gain|information_gain)\s*\(",
    ),
    "linear": (
        "Linear algebra",
        "math1554-2",
        "A matrix operation changes how vectors are represented.",
        r"\b(?:np\.linalg\.(?:eig|svd|solve|qr)|apply_matrix|np\.matmul)\(",
    ),
    "product": (
        "Tensor networks",
        "math1554-4",
        "A tensor contraction sums over a common index.",
        r"\b(?:np|torch|numpy)\.(?:einsum|tensordot)\(",
    ),
    "similarity": (
        "Cosine similarity",
        "math1554-3",
        "Compare two vectors by the angle between them.",
        r"\b(?:cosine_similarity|cosineSimilarity)\(",
    ),
    "neighbors": (
        "Nearest neighbors",
        "cs3510-2",
        "A nearest-neighbor search retrieves nearby vectors.",
        r"\b(?:NearestNeighbors|knn_search|kneighbors|KNeighborsClassifier)\(",
    ),
    "field": (
        "Vector fields",
        "math2551-4",
        "Sample a field on a grid or draw arrows at its points.",
        r"\b(?:quiver|ArrowVectorField|StreamLines)\(",
    ),
    "curve": (
        "Parametric curves",
        "math2551-1",
        "A parameter determines the coordinates along a curve.",
        r"\b(?:ParametricFunction|ParametricCurve|plot_parametric_curve)\(",
    ),
    "surface": (
        "Parametric surfaces",
        "math2551-2",
        "A surface maps two coordinates into three-dimensional space.",
        r"\b(?:Surface|ParametricSurface|ParametricGeometry)\(",
    ),
    "ode": (
        "Numerical integration",
        "math2552-4",
        "A solver advances a model through time.",
        r"\b(?:odeint|solve_ivp|ode45|runge_kutta|euler_step)\(",
    ),
    "pool": (
        "Parallel processing",
        "cs2110-4",
        "A pool divides work among multiple workers.",
        r"\b(?:ProcessPoolExecutor|multiprocessing\.Pool|ThreadPoolExecutor|worker_threads\.Worker)\s*\(",
    ),
    "mutex": (
        "Synchronization",
        "cs2110-3",
        "A lock restricts access to shared state.",
        r"\b(?:threading\.Lock|asyncio\.Lock|pthread_mutex_lock|std::lock_guard|std::scoped_lock)\b",
    ),
    "mem": (
        "Shared memory",
        "cs2110-2",
        "Different processes can refer to the same memory region.",
        r"\b(?:shm_open|shmget|SharedMemory)\(",
    ),
    "path": (
        "Graph search",
        "cs2051-3",
        "Search for paths between vertices of a graph.",
        r"\b(?:shortest_path|dijkstra|breadth_first_search|depth_first_search|astar_path)\(",
    ),
    "traverse": (
        "Tree traversal",
        "cs1332-5",
        "A traversal visits each reachable node of a tree.",
        r"\b(?:ast\.walk|preorder_traversal|inorder_traversal|postorder_traversal|walkTree)\(",
    ),
    "tree": (
        "Parsing",
        "cs1332-1",
        "A parser represents expressions as nodes in a syntax tree.",
        r"\b(?:ast\.parse|parseExpression|acorn\.parse)\(",
    ),
    "index": (
        "Text indexing",
        "cs1332-4",
        "An index retrieves documents by matching terms.",
        r"\b(?:TfidfVectorizer|inverted_index|createInvertedIndex|fts5)\b",
    ),
    "hash": (
        "Hash tables",
        "cs1332-2",
        "A key selects a value in a table.",
        r"\b(?:HashMap|unordered_map|Hashtable|defaultdict)\b|new Map\(",
    ),
    "interface": (
        "Interfaces",
        "cs1331-3",
        "An interface specifies the operations an implementation must expose.",
        r"(?m)^\s*(?:export\s+|public\s+)?interface\s+\w+\s*(?:extends|\{)",
    ),
    "events": (
        "Event handling",
        "cs2340-2",
        "A listener responds to an action without polling for it.",
        r"\.addEventListener\(",
    ),
    "three": (
        "3D graphics",
        "cs2740-1",
        "Coordinates and matrices represent the scene independently of its camera.",
        r"\bnew (?:THREE\.)?(?:Matrix4|PerspectiveCamera|Vector3|WebGLRenderer)\(",
    ),
    "tests": (
        "Testing",
        "ece1100-4",
        "A browser test checks the behavior of connected parts of an application.",
        r"\b(?:sync_playwright|async_playwright)\(|@playwright/test",
    ),
    "orders": (
        "Combinatorics",
        "math3012-1",
        "Generate combinations or permutations of a collection.",
        r"\b(?:itertools\.)?(?:combinations|permutations)\(",
    ),
    "web": (
        "HTTP APIs",
        None,
        "Read or serve data over HTTP.",
        r"\b(?:FastAPI|fetch|requests\.get|requests\.post|urlopen)\(",
    ),
    "sql": (
        "SQL",
        None,
        "Store or query relational records.",
        r"\b(?:sqlite3\.connect|create_engine|psycopg\.connect)\(",
    ),
    "storage": (
        "IndexedDB",
        None,
        "Store structured records in the browser.",
        r"\bindexedDB\.open\(",
    ),
    "ml": (
        "Deep learning",
        None,
        "Build or run a neural model.",
        r"\b(?:torch\.nn|nn\.Linear|tf\.keras|nn\.Conv2d)\b",
    ),
    "ui": (
        "React",
        None,
        "Build an interface from components.",
        r"""from\s+['"]react['"]""",
    ),
    "manim": (
        "Manim",
        None,
        "Animate mathematical scenes.",
        r"(?m)^\s*from manim\s+import\b",
    ),
    "ros": (
        "ROS",
        "ece1100-4",
        "A ROS node exchanges messages through a topic.",
        r"\brospy\.(?:Subscriber|Publisher)\(",
    ),
    "quantum": (
        "Qiskit",
        None,
        "Build or simulate a quantum circuit.",
        r"\bQuantumCircuit\(",
    ),
    "solver": (
        "Constraint programming",
        "cs2051-1",
        "Translate conditions into logical constraints.",
        r"\b(?:cp_model\.CpModel|CpSolver)\(",
    ),
    "dedup": (
        "Deduplication",
        "cs1332-2",
        "A document hash helps find identical text before comparing near matches.",
        r"\b(?:Ededup|EdedupTransform|EdedupTransformConfiguration|ededup|ExactDedup)\w*\(",
    ),
}
EXT = {
    "py": "Python",
    "js": "JavaScript",
    "mjs": "JavaScript",
    "ts": "TypeScript",
    "jsx": "JavaScript",
    "tsx": "TypeScript",
    "rs": "Rust",
    "cpp": "C++",
    "c": "C",
    "go": "Go",
    "java": "Java",
    "swift": "Swift",
    "jl": "Julia",
    "ipynb": "Python",
}
for ext, name in EXT.items():
    RULES["lang-" + ext] = (name, None, "Implementation language.", None)


def identify(path, source):
    ext = path.rsplit(".", 1)[-1]
    if ext not in EXT:
        return []
    if ext == "ipynb":
        try:
            cells = json.loads(source)["cells"]
            source = "\n".join(
                "".join(c["source"]) for c in cells if c.get("cell_type") == "code"
            )
        except (ValueError, KeyError, TypeError, AttributeError):
            return []
    source = re.sub(r"(?ms)/\*.*?\*/|^\s*(?:#|//).*?$", "", source)
    if len(source.strip()) < 38:
        return []
    signals = ["lang-" + ext]
    for k, (_, _, _, pattern) in RULES.items():
        if pattern and re.search(pattern, source):
            signals.append(k)
    return signals


def apply(items, courses, glossary, feed, rows=None):
    if rows is None:
        rows = json.loads(STORE.read_text())
    for key, record in rows.items():
        p = items.get(key)
        if not p or key not in feed or feed[key]["id"] != record["id"]:
            continue
        seen = set()
        for signal, path in record["links"].items():
            if signal not in RULES:
                continue
            skill, topic, why, _ = RULES[signal]
            if skill not in p["skills"]:
                p["skills"].append(skill)
            glossary.setdefault(skill, why)
            if topic:
                course = courses[topic.split("-")[0]]
                target = next(t for t in course["topics"] if t["id"] == topic)
                course["examples"].setdefault(key, why)
                if key not in target["examples"]:
                    target["examples"].append(key)
            if (skill, topic) in seen:
                continue
            seen.add((skill, topic))
            p.setdefault("detected", []).append(
                dict(
                    skill=skill,
                    topic=topic,
                    why=why,
                    url="https://github.com/dobromiriiliev/"
                    + feed[key]["name"]
                    + "/blob/HEAD/"
                    + quote(path),
                )
            )
