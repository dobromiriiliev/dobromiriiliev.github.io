"""Separate trusted runner. No downloaded code, model server or checked-out target."""

import base64
import hmac
import json
import os
import time
import urllib.request
import urllib.error
from generate import target, context, reconstruct, WORK, FIXTURE, native
from repo import ART, WRITE, api, tree, blob, require, make_files

BROKER = "https://dobromir-readme-hook.dobromiriiliev.workers.dev/issue"


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        raise ValueError("Unexpected broker redirect")


def get_access(p):
    msg = json.dumps(
        dict(name=p.name, id=p.number, head=p.head, iat=int(time.time()))
    ).encode()
    secret = os.environ.pop("README_BRIDGE").encode()
    require(len(secret) > 40, "Missing broker configuration")
    proof = hmac.digest(secret, msg, "sha256").hex()
    req = urllib.request.Request(
        BROKER,
        data=msg,
        headers={
            "User-Agent": "Dobi-Readmes/1.0",
            "X-Bridge": proof,
            "Content-Type": "application/json",
        },
    )
    try:
        with urllib.request.build_opener(NoRedirect).open(req, timeout=30) as response:
            token = response.read(4096).decode()
            require(
                response.status == 200
                and token.startswith("ghs_")
                and token.isprintable(),
                "No installation token",
            )
            print("::add-mask::" + token, flush=True)
            return token
    except urllib.error.HTTPError as err:
        if err.code == 409:
            return None
        raise


def commit_body(p, changes):
    require(
        set(changes) == {ART, next(k for k in changes if k != ART)},
        "Unexpected changes",
    )
    return {
        "branch": {"id": p.ref_id},
        "expectedHeadOid": p.head,
        "message": {"headline": "Refresh the illustrated feature walkthrough"},
        "fileChanges": {
            "additions": [
                {"path": k, "contents": base64.b64encode(v.encode()).decode()}
                for k, v in changes.items()
            ]
        },
    }


def main():
    require(
        os.environ["GITHUB_EVENT_NAME"]
        == ("push" if native() else "repository_dispatch"),
        "Preview cannot publish",
    )
    p = target()
    if not p or p == FIXTURE:
        return
    data = context(p)
    if not data:
        return
    files, name, old, sources, series = data
    path = WORK / "proposal.json"
    require(not path.is_symlink() and path.stat().st_size < 28000, "Invalid proposal")
    draft = json.loads(path.read_text())
    require(p.head == draft["head"] and p.number == draft["id"], "Proposal is stale")
    spec = reconstruct(p, files, sources, series, draft["proposal"])
    # Ignore all proposed Markdown, links, file paths and SVG content. Rebuild locally.
    result = make_files(p, files, name, old, spec)
    if not result or p != target():
        return
    token = None
    if not native():
        token = get_access(p)
        if token is None:
            return
        os.environ["GH_TOKEN"] = token
    try:
        if p != target():
            return
        res = api(
            "graphql", {"query": WRITE, "variables": {"input": commit_body(p, result)}}
        )
        oid = res["createCommitOnBranch"]["commit"]["oid"]
        from dataclasses import replace

        after = replace(p, head=oid)
        saved = tree(after)
        for k, v in result.items():
            require(blob(after, saved[k]) == v, "Readback failed")
        print("Verified the README and diagram at " + oid)
    finally:
        try:
            if token:
                api_revoke(token)
        except OSError:
            print("Installation token will expire automatically")


def api_revoke(token):
    req = urllib.request.Request(
        "https://api.github.com/installation/token",
        headers={"Authorization": "Bearer " + token, "User-Agent": "Dobi-Readmes"},
        method="DELETE",
    )
    with urllib.request.build_opener(NoRedirect).open(req, timeout=15):
        pass


if __name__ == "__main__":
    main()
