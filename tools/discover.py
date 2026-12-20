"""Read public repository metadata only. No checkout or execution of project code."""

from pathlib import Path
import json, os, re, urllib.request, datetime

ACCOUNT = "dobromiriiliev"
OWNER_ID = 127112391
MANAGED = {
    1412567522: "qscope",
    1406328174: "companion",
    773537220: "zebrafish",
    789190640: "folding",
}
INFRASTRUCTURE = {776886159, 789205747}
SNAPSHOT = Path(__file__).with_name("public_projects.json")
# Only these recognized public topics contribute to the automated classification.
TOPICS = {
    "operating-systems": ("systems", "cs2110", "Operating systems"),
    "distributed-systems": ("systems", "cs2110", "Distributed systems"),
    "networking": ("systems", "cs2110", "Networking"),
    "compiler": ("systems", "cs1332", "Compilers"),
    "deep-learning": ("learning", "math3740", "Deep learning"),
    "machine-learning": ("learning", "math3740", "Machine learning"),
    "computer-vision": ("learning", "math3740", "Computer vision"),
    "artificial-intelligence": ("learning", "cs3510", "Artificial intelligence"),
    "ai": ("learning", "cs3510", "Artificial intelligence"),
    "simulation": ("physics", "cs2740", "Simulation"),
    "quantum-computing": ("physics", "math1554", "Quantum computing"),
    "physics": ("physics", "phys2211", "Physics"),
    "mathematics": ("math", "cs2740", "Mathematics"),
    "linear-algebra": ("math", "math1554", "Linear algebra"),
    "algorithms": ("math", "cs3510", "Algorithms"),
    "data-structures": ("systems", "cs1332", "Data structures"),
    "computer-graphics": ("teaching", "math2551", "Computer graphics"),
    "data-visualization": ("teaching", "cs2340", "Data visualization"),
    "animation": ("teaching", "math2551", "Animation"),
    "video": ("teaching", "cs2340", "Video production"),
    "web-development": ("tools", "cs2340", "Web development"),
    "developer-tools": ("tools", "cs2340", "Developer tools"),
}


def eligible(repo):
    return (
        repo.get("private") is False
        and repo.get("visibility") == "public"
        and repo.get("fork") is False
        and not repo.get("archived")
        and not repo.get("disabled")
        and repo.get("size", 0) > 0
        and repo.get("id") not in INFRASTRUCTURE
        and repo.get("owner", {}).get("id") == OWNER_ID
        and repo["owner"]["login"].lower() == ACCOUNT
        and repo.get("name", "").lower() not in {ACCOUNT, ACCOUNT + ".github.io"}
        and "portfolio-hide" not in repo.get("topics", [])
    )


def snapshot(repos):
    result = {}
    for r in repos:
        if not eligible(r):
            continue
        key = int(r["id"])
        name = r["name"]
        if not re.fullmatch(r"[A-Za-z0-9._-]{1,100}", name) or name in {".", ".."}:
            continue
        row = dict(id=key, name=name)
        if key not in MANAGED:
            language = r.get("language") or ""
            if not re.fullmatch(r"[A-Za-z][A-Za-z0-9 +.#_-]{0,34}", language):
                language = ""
            row.update(
                language=language,
                topics=[t for t in TOPICS if t in r.get("topics", [])],
                date=datetime.date.fromisoformat(r["created_at"][:10]).isoformat(),
            )
        result[key] = row
    return sorted(
        result.values(), key=lambda row: (row.get("date", ""), row["id"]), reverse=True
    )


def request(url):
    headers = {
        "Accept": "application/vnd.github+json",
        "User-Agent": "Dobromir-portfolio-catalog",
    }
    if os.getenv("GH_TOKEN"):
        headers["Authorization"] = "Bearer " + os.environ["GH_TOKEN"]
    with urllib.request.urlopen(
        urllib.request.Request("https://api.github.com" + url, headers=headers),
        timeout=35,
    ) as resp:
        return json.load(resp)


def fetch():
    repos = []
    for page in range(1, 101):
        rows = request(
            f"/users/{ACCOUNT}/repos?type=owner&sort=created&direction=asc&per_page=100&page={page}"
        )
        if not isinstance(rows, list):
            raise ValueError("Invalid repository response")
        repos.extend(rows)
        if len(rows) < 100:
            break
    else:
        raise ValueError("Refusing to use a partial response")
    if not INFRASTRUCTURE.issubset(
        {r["id"] for r in repos if r.get("private") is False}
    ):
        raise ValueError(
            "Missing public portfolio repositories. Preserving the last complete build."
        )
    return snapshot(repos)


def write(data, target=SNAPSHOT):
    raw = json.dumps(data, indent=2, ensure_ascii=False) + "\n"
    if target.exists() and target.read_text() == raw:
        return False
    target.write_text(raw)
    return True


if __name__ == "__main__":
    result = fetch()
    changed = write(result)
    print(f"{len(result)} original public projects. Metadata changed: {changed}.")
    if os.getenv("GITHUB_OUTPUT"):
        with open(os.environ["GITHUB_OUTPUT"], "a") as f:
            print("changed=" + str(changed).lower(), file=f)
