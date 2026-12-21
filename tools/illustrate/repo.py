"""Public, pinned-revision GitHub reads and constrained file generation."""

import base64
import hashlib
import json
import os
import posixpath
import re
import shutil
import subprocess
from urllib.parse import quote
from dataclasses import dataclass
from visuals import plain, render, require
from portable import pack, payload

USER = "dobromiriiliev"
OWNER_ID = 127112391
# Keep the App path and same-repository Actions path disjoint, even after renames.
BASELINE = {
    1406328174,
    773537220,
    789190640,
    1017368757,
    776886159,
    789205747,
    1412567522,
}
PROFILE = 776886159
LOCAL_PROJECTS = BASELINE - {PROFILE}
MARKER = "<!-- dobi-readme:v2 "
END = "<!-- /dobi-readme -->"
ART = "docs/visuals/feature-guide.svg"
BLOCK = re.compile(
    re.escape(MARKER) + r"([0-9a-f]{40}) ([0-9a-f]{64}) -->(.*?)" + re.escape(END), re.S
)
DENY = {"portfolio-hide", "readme-skip"}
SKIP = {
    "node_modules",
    "vendor",
    "dist",
    "target",
    "build",
    "out",
    "venv",
    "myenv",
    "__pycache__",
    "coverage",
    "secrets",
    "credentials",
    "third_party",
    "site-packages",
    "packages.lock.json",
    "package-lock.json",
    "yarn.lock",
    "pnpm-lock.yaml",
    "poetry.lock",
    "uv.lock",
}
WRITE = """mutation($input:CreateCommitOnBranchInput!){
  createCommitOnBranch(input:$input){commit{oid url}}
}"""


def api(route, payload=None):
    cli = shutil.which("gh") or "/opt/homebrew/bin/gh"
    args = [cli, "api", "--hostname", "github.com", route]
    if payload is not None:
        args += ["--input", "-"]
    r = subprocess.run(
        args,
        input=json.dumps(payload) if payload is not None else None,
        text=True,
        capture_output=True,
        timeout=65,
        env={**os.environ, "GH_PROMPT_DISABLED": "1", "GH_NO_UPDATE_NOTIFIER": "1"},
    )
    if r.returncode:
        # Errors can echo repository content, paths and credentials. Do not reproduce them.
        status = re.search(r"HTTP (\d{3})", r.stderr)
        raise RuntimeError(
            "GitHub request failed "
            + (status[0] if status else "for " + route.split("?")[0][:32])
        )
    result = json.loads(r.stdout)
    if route == "graphql":
        require(
            not result.get("errors") and result.get("data"), "GitHub rejected request"
        )
        return result["data"]
    return result


def eligible(r, local=False):
    return (
        type(r.get("id")) is int
        and (r["id"] in LOCAL_PROJECTS if local else r["id"] not in BASELINE)
        and r.get("owner", {}).get("id") == OWNER_ID
        and r["owner"].get("login") == USER
        and r.get("private") is False
        and r.get("visibility") == "public"
        and all(r.get(k) is False for k in ("archived", "disabled"))
        and (r.get("fork") is False or (local and r["id"] == 1017368757))
        and not (set(r.get("topics", ())) & DENY)
        and r.get("name", "").lower() not in {USER, ".", ".."}
        and (
            r.get("name", "").lower() != USER + ".github.io"
            or (local and r["id"] == 789205747)
        )
        and re.fullmatch(r"[a-zA-Z0-9_.-]{1,100}", r.get("name", "")) is not None
    )


@dataclass(frozen=True)
class Project:
    number: int
    name: str
    branch: str
    ref_id: str
    head: str


def tree(p):
    """Never use a partial recursive response as proof of an empty destination."""
    base = f"repos/{USER}/{p.name}/git/trees/"

    def visit(oid, prefix="", split=False):
        if not split:
            full = api(base + oid + "?recursive=1")
            if full["truncated"] is False:
                for row in full["tree"]:
                    key = prefix + row["path"]
                    yield key, {**row, "path": key}
                return
        level = api(base + oid)
        require(
            level["truncated"] is False,
            "A single directory is too large for safe publication",
        )
        for row in level["tree"]:
            name = row["path"]
            key = prefix + name
            yield key, {**row, "path": key}
            if (
                row["type"] != "tree"
                or name.lower() in SKIP
                or (name.startswith(".") and key != ".github")
            ):
                continue
            # Tens of thousands of raw profiles. The source and examples live elsewhere.
            if p.number == 789190640 and key == "FreeEnergyProfiles":
                continue
            yield from visit(row["sha"], key + "/")

    return dict(visit(p.head, split=p.number == 789190640))


def regular(row):
    return row["type"] == "blob" and row["mode"] in ("100644", "100755")


def safe_file(path, row):
    parts = path.lower().split("/")
    return (
        regular(row)
        and row.get("size", 0) > 0
        and path.isprintable()
        and all(x not in SKIP and not x.startswith(".") for x in parts)
        and not re.search(
            r"(^|[./_-])(key|secret[s]?|token[s]?|credentials?|passwd|password|"
            r"private|personal|auth|cookies?|patient[s]?|users?|customer[s]?|contacts?|"
            r"session[s]?|\.?env|id_rsa|pem|p12|pfx|log|dump|sql|db|sqlite3?)([./_-]|$)",
            path,
            re.I,
        )
    )


def blob(p, row, limit=500000):
    require(regular(row) and row["size"] <= limit, "File too large or not regular")
    data = api(f"repos/{USER}/{p.name}/git/blobs/{row['sha']}")
    require(
        data["sha"] == row["sha"] and data["encoding"] == "base64",
        "Unexpected GitHub blob",
    )
    value = base64.b64decode(data["content"], validate=False)
    require(
        b"\0" not in value and len(value) == row["size"], "Binary or incomplete file"
    )
    return value.decode("utf-8")


def readme_path(files):
    for folder in (".github/", "", "docs/"):
        names = [
            s
            for s in files
            if s.startswith(folder)
            and "/" not in s[len(folder) :]
            and re.fullmatch(r"readme(?:\.[^/]+)?", s[len(folder) :], re.I)
        ]
        if names:
            require(
                len(names) == 1
                and re.fullmatch(
                    "readme\\.(md|markdown)", names[0][len(folder) :], re.I
                )
                and regular(files[names[0]]),
                "An existing non-Markdown or ambiguous README needs review",
            )
            return names[0]
    return "README.md"


def candidates(files):
    return sorted(
        k
        for k, v in files.items()
        if safe_file(k, v)
        and not re.search(
            r"(?i)(^|/)(readme|licen[sc]e|copying|notice|authors|code_of_conduct|security|contributing|"
            r"changelog|funding|support|codeowners|governance)(\..*)?$",
            k,
        )
    )


def original(p, files):
    name = readme_path(files)
    return name, blob(p, files[name], 240000) if name in files else ""


def git_blob_id(text):
    data = text.encode("utf-8")
    return hashlib.sha1(b"blob " + str(len(data)).encode() + b"\0" + data).hexdigest()


def stamp(path, revision, body, svg_id):
    # A content checksum is an edit detector. It never authorizes a push.
    return hashlib.sha256(
        json.dumps([path, revision, body, ART, svg_id], ensure_ascii=False).encode()
    ).hexdigest()


def managed(files, old):
    """Return the owned range, or None for an entirely unmarked README. Fail closed."""
    lower = old.casefold()
    if "dobi-readme" not in lower and not any(k.lower() == ART for k in files):
        return None
    match = BLOCK.search(old)
    if (
        not match
        or lower.count("dobi-readme") != 2
        or ART not in files
        or not regular(files[ART])
        or files[ART]["mode"] != "100644"
        or sum(k.lower() == ART for k in files) != 1
    ):
        raise ValueError(
            "Unowned diagram or missing, edited or repeated README markers"
        )
    revision, expected, body = match.groups()
    require(
        stamp(readme_path(files), revision, body, files[ART]["sha"]) == expected,
        "Manual edit within the feature guide or its diagram",
    )
    return match


def ready(files, old):
    try:
        managed(files, old)
    except (ValueError, KeyError):
        print(
            "::warning::Preserved manual README or artwork changes. Feature guide paused for this repository."
        )
        return False
    for target in ("docs", "docs/visuals"):
        require(
            target not in files or files[target]["type"] == "tree",
            "Destination path blocked",
        )
    return bool(candidates(files))


def esc(text, limit=350):
    s = plain(text, limit)
    require(
        not re.search(r"[<>\[\]`\\]|(?:^|\s)@[a-z0-9]|(?:^|\s)#\d+", s, re.I),
        "Use plain prose without raw markup or mentions",
    )
    return s.replace("*", r"\*").replace("|", r"\|")


def make_files(p, files, oldpath, old, spec):
    require(ready(files, old), "Already illustrated or no usable evidence")
    require(
        spec["head"] == p.head and spec["id"] == p.number,
        "Draft refers to another revision",
    )
    require(oldpath == readme_path(files), "Unexpected README path")
    require(
        oldpath not in files or files[oldpath]["mode"] == "100644",
        "Unsupported README file mode",
    )
    root = posixpath.dirname(oldpath) or "."

    def href(path):
        return quote(posixpath.relpath(path, root), safe="/-._")

    def link(pair):
        name, path = pair
        require(
            path in files and safe_file(path, files[path]) and path != oldpath,
            "Missing/unsafe evidence path",
        )
        return f"[{esc(name, 36)}]({href(path)})"

    evidence = spec["sources"]
    require(
        isinstance(evidence, list) and 1 <= len(evidence) <= 5,
        "Supply 1 to 5 evidence links",
    )
    require(
        any(path in candidates(files) for _, path in evidence), "Need project evidence"
    )
    links = " · ".join(link(pair) for pair in evidence)
    title = esc(spec["title"], 90)
    alt = esc(spec["alt"], 320)
    figure = render(spec["figure"], spec["alt"])
    block = [
        "## Feature walkthrough",
        esc(spec["lead"], 440),
        links + " · [Portfolio](https://dobromiriiliev.github.io/)",
        f"[![{alt}]({href(ART)})]({href(evidence[0][1])})",
        esc(spec["caption"], 450),
    ]
    details = spec["details"]
    require(
        isinstance(details, list) and 1 <= len(details) <= 4,
        "Explain the working example",
    )
    block += ["### " + esc(spec.get("section", "How it works"), 70)]
    for name, text in details:
        block.append(f"**{esc(name, 56)}** · {esc(text, 600)}")
    if spec.get("try"):
        block += ["### Try the example", esc(spec["try"], 500)]
    owned = managed(files, old)
    newline = "\r\n" if "\r\n" in old else "\n"
    inner = (newline * 2) + (newline * 2).join(block) + (newline * 2)
    figure = pack(figure, payload(p.number, oldpath, inner, spec))
    svg_id = git_blob_id(figure)
    checksum = stamp(oldpath, p.head, inner, svg_id)
    part = f"{MARKER}{p.head} {checksum} -->" + inner + END
    if owned:
        if inner == owned[3] and files[ART]["sha"] == svg_id:
            return {}
        # Never trim, reflow, re-encode newlines, or replace text outside these offsets.
        body = old[: owned.start()] + part + old[owned.end() :]
    elif old:
        padding = (
            ""
            if old.endswith(newline * 2)
            else newline if old.endswith(newline) else newline * 2
        )
        body = old + padding + part + newline
    else:
        body = "# " + title + newline * 2 + part + newline
    require(
        len(body.encode()) <= 240000, "Updated README would exceed the readback limit"
    )
    return {oldpath: body, ART: figure}
