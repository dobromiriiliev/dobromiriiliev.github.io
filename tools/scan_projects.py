"""Scan pinned public blobs without executing projects. Persist rule IDs, never excerpts."""

import hashlib
import json
import os
from pathlib import Path
import re
from concurrent.futures import ThreadPoolExecutor
from connections import STORE, EXT, identify
from sync_guides import project_key
from discover import repositories, write
from repo import LOCAL_PROJECTS, eligible, tree, Project, safe_file, api, blob, USER
from urllib.parse import quote


def suitable(path, row, number):
    if path.startswith(("docs/study/vendor/", "tools/study_")):
        return False
    if not safe_file(path, row) or row["size"] > 350000 or row["size"] < 38:
        return False
    if number == 1017368757 and not path.startswith("examples/pdf-processing-1/"):
        return False
    if not re.fullmatch(r"[\w./+-]{1,180}", path) or path.rsplit(".", 1)[-1] not in EXT:
        return False
    return not re.search(
        r"(?i)(?:^|/)(?:vendor|assets|third.party|output|generated|fixtures|demo.data|tests?|examples/data-files|tools/illustrate|tools/(?:connections|scan_projects|test_\w+|fieldnotes|topics|catalog|profile_art|home|curriculum|smoke)\.py)(?:/|$)|\.min\.",
        path,
    )


def scan(project, files, prior, read=blob, limit=60):
    paths = {f: r for f, r in files.items() if suitable(f, r, project.number)}
    version = hashlib.sha256(
        Path(__file__).with_name("connections.py").read_bytes()
    ).hexdigest()[:12]
    if prior.get("version") != version or prior.get("id") != project.number:
        prior = {}
    old = prior.get("blobs", {})
    # Track by blob, so a rename changes the evidence link without a new read.
    unique = {row["sha"]: row for row in paths.values()}
    existing = {h: old[h] for h in sorted(unique) if h in old}
    missing = sorted(
        set(unique) - set(existing),
        key=lambda h: (unique[h]["path"].count("/"), unique[h]["path"]),
    )

    def inspect(h):
        row = unique[h]
        try:
            return h, identify(row["path"], read(project, row))
        except (UnicodeError, ValueError, RecursionError):
            return h, []

    with ThreadPoolExecutor(3) as pool:
        existing.update(pool.map(inspect, missing[:limit]))
    links = {}
    for f in sorted(paths, key=lambda f: (f.count("/"), len(f), f)):
        for signal in existing.get(paths[f]["sha"], []):
            links.setdefault(signal, f)
    if len(missing) > limit:
        print("Additional files queued for the next scheduled scan.")
    return dict(
        id=project.number,
        version=version,
        links=dict(sorted(links.items())),
        blobs=dict(sorted(existing.items())),
    )


def main():
    prior = json.loads(STORE.read_text()) if STORE.exists() else {}
    data = {}
    for r in sorted(repositories(), key=lambda r: r["id"]):
        n = r["id"]
        if (
            not eligible(r, local=n in LOCAL_PROJECTS)
            or not r.get("default_branch")
            or not r.get("size")
        ):
            continue
        key = project_key(n)
        branch = r["default_branch"]
        ref = api(f"repos/{USER}/{r['name']}/git/ref/heads/" + quote(branch, safe="/"))
        p = Project(n, r["name"], branch, ref["node_id"], ref["object"]["sha"])
        data[key] = scan(p, tree(p), prior.get(key, {}))
    changed = write(data, STORE)
    print(
        "Public projects scanned",
        len(data),
        "detected links",
        sum(len(r["links"]) for r in data.values()),
    )
    if os.getenv("GITHUB_OUTPUT"):
        with open(os.environ["GITHUB_OUTPUT"], "a") as out:
            print("changed=" + str(changed).lower(), file=out)


if __name__ == "__main__":
    main()
