"""Save only validated public examples. A complete snapshot also drops revoked projects."""

import base64
import os
from pathlib import Path
import re
import sys
from urllib.error import HTTPError
from urllib.parse import quote

from discover import ACCOUNT, MANAGED, request, write, repositories

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE / "illustrate"))
from repo import (
    ART,
    LOCAL_PROJECTS,
    eligible,
    git_blob_id,
    managed,
    require,
)  # noqa: E402
from portable import read  # noqa: E402

DEST = HERE / "feature_guides.json"
# The portfolio itself and the explicitly reviewed Data Prep Kit fork have
# project pages, but are not original project announcements or résumé entries.
SPECIAL = {789205747: "portfolio", 1017368757: "prep-kit"}


def project_key(number):
    return SPECIAL.get(number, MANAGED.get(number, "repo-" + str(number)))


def read_blob(row, limit):
    require(
        row.get("type") == "file"
        and row.get("encoding") == "base64"
        and 0 < row["size"] <= limit,
        "Not a supported file",
    )
    raw = base64.b64decode(row["content"])
    require(len(raw) == row["size"], "Incomplete file")
    text = raw.decode("utf8")
    require(git_blob_id(text) == row["sha"], "Invalid file")
    return text


def checked_pair(number, md, art):
    path = md["path"]
    require(
        re.fullmatch(r"(?:(?:docs|\.github)/)?(?i:readme\.md|readme\.markdown)", path)
        and art["path"] == ART,
        "Unexpected path",
    )
    text = read_blob(md, 240000)
    svg = read_blob(art, 60000)
    files = {
        row["path"]: {"type": "blob", "mode": "100644", "sha": row["sha"]}
        for row in (md, art)
    }
    match = managed(files, text)
    require(match, "No managed block")
    return dict(read(number, path, match[3], svg), svg=art["sha"])


def collect(rows, get=request):
    result = {}
    for r in sorted(rows, key=lambda row: row["id"]):
        number = r["id"]
        if not eligible(r, local=number in LOCAL_PROJECTS) or not r.get(
            "default_branch"
        ):
            continue
        key = project_key(number)
        row = dict(id=number, name=r["name"])
        root = f"/repos/{ACCOUNT}/{r['name']}"
        try:
            revision = get(
                root + "/git/ref/heads/" + quote(r["default_branch"], safe="/")
            )["object"]["sha"]
            require(re.fullmatch("[a-f0-9]{40}", revision), "Invalid revision")
            art = get(root + "/contents/" + ART + "?ref=" + revision)
            md = get(root + "/readme?ref=" + revision)
            row["guide"] = checked_pair(number, md, art)
        except HTTPError as err:
            if err.code != 404:
                raise
        except (
            ValueError,
            KeyError,
            TypeError,
            IndexError,
            OverflowError,
            RecursionError,
        ):
            print("::warning::Skipped a customized or unsupported public walkthrough.")
        # Don't create supplemental pages without a verified project.
        if number not in SPECIAL or "guide" in row:
            result[key] = row
    return result


if __name__ == "__main__":
    data = collect(repositories())
    changed = write(data, DEST)
    print(
        sum("guide" in row for row in data.values()),
        "verified walkthroughs. Snapshot changed:",
        changed,
    )
    if os.getenv("GITHUB_OUTPUT"):
        with open(os.environ["GITHUB_OUTPUT"], "a") as handle:
            print("changed=" + str(changed).lower(), file=handle)
