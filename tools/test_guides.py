"""Test a second push on the same date, both website views and edit protection."""

import base64
from contextlib import redirect_stdout
from io import StringIO
import json
import sys
from pathlib import Path
from urllib.parse import urlsplit
from sync_guides import collect, DEST
import repo
import generate
from test_refresh import entries

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = dict(
    id=1412567522,
    owner={"login": repo.USER, "id": repo.OWNER_ID},
    name="qscope",
    private=False,
    visibility="public",
    archived=False,
    disabled=False,
    fork=False,
    topics=[],
    default_branch="main",
)


def proposed(n):
    p = repo.Project(PUBLIC["id"], "qscope", "main", "node", str(n) * 40)
    sample = f"def feet_to_inches(x):return x * 12\nfeet_to_inches({n})"
    data = {"README.md": "# Custom title\r\nPersonal notes 🔭\r\n", "main.py": sample}
    files = entries(data)
    sources = [dict(path="main.py", content=sample)]
    draft = generate.curated(p, files, sources, [])
    return repo.make_files(p, files, "README.md", data["README.md"], draft)


def contents(path, s):
    return dict(
        path=path,
        encoding="base64",
        size=len(s.encode()),
        sha=repo.git_blob_id(s),
        type="file",
        content=base64.b64encode(s.encode()).decode(),
    )


def offline():
    def fetch(pair):
        def get(url):
            if "/git/ref/" in url:
                return dict(object=dict(sha="0" * 40))
            assert url.endswith("?ref=" + "0" * 40)
            path = repo.ART if "/contents/" in url else "README.md"
            return contents(path, pair[path])

        with redirect_stdout(StringIO()):
            return collect([PUBLIC], get)["qscope"]

    a, b = proposed(1), proposed(2)
    first, second = fetch(a), fetch(b)
    assert first["guide"]["svg"] != second["guide"]["svg"]
    assert second["guide"]["figure"]["steps"][-1][1] == ["24"]
    assert "Personal notes" not in str(first)
    assert fetch({**a, "README.md": "Intro\n" + a["README.md"] + "After"}) == first
    assert "guide" not in fetch({**a, "README.md": b["README.md"]})
    assert "guide" not in fetch(
        {**a, "README.md": a["README.md"].replace("How it works", "Personal")}
    )
    assert "guide" not in fetch({**a, repo.ART: a[repo.ART] + " "})
    for replace in (
        {"private": True},
        {"visibility": "private"},
        {"topics": ["portfolio-hide"]},
        {"topics": ["readme-skip"]},
        {"archived": True},
        {"fork": True},
        {"id": repo.PROFILE},
    ):
        assert collect([{**PUBLIC, **replace}], None) == {}
    print(
        "Two feature pushes, source identity, privacy, hand edits and mixed revisions passed."
    )


def browser():
    from playwright.sync_api import sync_playwright
    from curriculum import COURSES
    from catalog import ITEMS

    base = "https://dobromiriiliev.github.io/"
    feed = json.loads(DEST.read_text())
    docs = ROOT / "docs"
    with sync_playwright() as pw:
        b = pw.chromium.launch(channel="chrome", headless=True, args=["--disable-gpu"])
        errors = []

        def tab(simulation=None):
            page = b.new_page(
                viewport={"width": 1280, "height": 860}, reduced_motion="reduce"
            )
            page.set_default_timeout(7000)
            page.on("pageerror", lambda e: errors.append(str(e)))

            def handle(route):
                url = urlsplit(route.request.url)
                if url.hostname == "dobromiriiliev.github.io":
                    file = (docs / (url.path.lstrip("/") or "index.html")).resolve()
                    if docs in file.parents and file.is_file():
                        return route.fulfill(path=file)
                cors = {"Access-Control-Allow-Origin": "*"}
                if simulation and url.hostname == "raw.githubusercontent.com":
                    key = repo.ART if url.path.endswith(repo.ART) else "README.md"
                    return route.fulfill(body=simulation[key], headers=cors)
                if simulation and url.hostname == "api.github.com":
                    return route.fulfill(json=PUBLIC, headers=cors)
                route.abort()

            page.route("**/*", handle)
            return page

        p = tab()
        for key, row in feed.items():
            g = row.get("guide")
            if not g or key not in ITEMS:
                continue
            p.goto(base + "#project-" + key)
            view = p.locator(".folioPage:visible")
            view.locator(".featureIntro").wait_for()
            assert g["lead"] in view.inner_text()
            assert g["caption"] in view.inner_text()
            demo = view.locator('.liveDemo[data-mode="walkthrough"]')
            assert demo.locator("canvas").is_visible()
            assert g["alt"] in demo.locator("canvas").get_attribute("aria-label")
            prev = demo.locator("canvas").evaluate("c=>c.toDataURL()")
            demo.locator("input").press("End")
            assert prev != demo.locator("canvas").evaluate("c=>c.toDataURL()")
            if view.locator(".switchDemo").count():
                view.locator(".switchDemo").click()
                assert view.locator('[data-mode="demo"]').is_visible()
                view.locator(".switchDemo").click()
                assert demo.is_visible()
            course = next(c for c, v in COURSES.items() if key in v["examples"])
            p.goto(base + "#" + course + "?project=" + key)
            host = p.locator(f'.modelBranch[data-model="{key}"]')
            host.locator("canvas").wait_for()
            assert g["alt"] in host.locator("canvas").get_attribute("aria-label")
            p.locator(".openNotes").click()
            assert g["lead"] in p.locator("#projectNotes").inner_text()
            assert g["details"][0][1] in p.locator("#projectNotes").inner_text()
        p.close()
        if "qscope" in feed and feed["qscope"].get("guide"):
            # The browser sees the new pair before any Pages rebuild.
            test = proposed(2)
            for start in ("project-qscope", "cs3510?project=qscope"):
                p = tab(test)
                p.goto(base + "#" + start)
                p.locator(
                    ".liveDemo:visible .liveTitle strong", has_text="Feet to inches"
                ).wait_for()
                p.goto(
                    base
                    + (
                        "#cs3510?project=qscope"
                        if start == "project-qscope"
                        else "#project-qscope"
                    )
                )
                p.locator(
                    ".liveDemo:visible .liveTitle strong", has_text="Feet to inches"
                ).wait_for()
                assert "Personal notes" not in p.locator("body").inner_text()
                p.close()
            p = tab({**test, "README.md": proposed(1)["README.md"]})
            p.goto(base + "#project-qscope", wait_until="networkidle")
            assert (
                feed["qscope"]["guide"]["lead"]
                in p.locator(".folioPage:visible").inner_text()
            )
            p.close()
        assert not errors, errors
        print(
            "Project and tree controls, original demos, offline fallback and new push before rebuild passed."
        )
        b.close()


if __name__ == "__main__":
    browser() if "--browser" in sys.argv else offline()
