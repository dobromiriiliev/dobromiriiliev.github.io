"""Exercise automatic publication in a disposable copy, without network access."""

import json, subprocess, sys, tempfile, shutil
from pathlib import Path
from pypdf import PdfReader
from discover import ACCOUNT, OWNER_ID, SNAPSHOT, snapshot, write, project_summary


def test_sync():
    source = SNAPSHOT.parent.parent
    sample = dict(
        name="Example-Vision",
        id=190000000011,
        owner={"login": ACCOUNT, "id": OWNER_ID},
        created_at="2026-12-20T18:00:00Z",
        size=15,
        visibility="public",
        private=False,
        archived=False,
        fork=False,
        topics=["computer-vision", "not-a-public-summary"],
        language="Python",
        description="Do not publish this arbitrary text.",
    )
    for diff in [
        {"private": True},
        {"visibility": "private"},
        {"owner": {"id": 1, "login": "someone"}},
        {"fork": True},
        {"size": 0},
        {"archived": True},
        {"disabled": True},
        {"topics": ["portfolio-hide"]},
        {"name": "../../unsafe"},
        {"name": ACCOUNT},
    ]:
        assert not snapshot([{**sample, **diff}]), diff
    result = snapshot([sample, sample])
    assert len(result) == 1 and "not-a-public-summary" not in str(result)
    assert "arbitrary text" not in str(result)
    summary = project_summary(result, {})
    assert sample["name"] in summary and "Python" in summary
    assert "arbitrary text" not in summary and "not-a-public-summary" not in summary
    prior = {r["id"]: r for r in result}
    assert sample["name"] not in project_summary([], prior)
    assert sample["name"] not in project_summary(result, prior)
    later = snapshot([{**sample, "pushed_at": "2027-01-22T14:00:00Z"}])
    assert later[0]["date"] == result[0]["date"]
    assert later[0]["updated"] == "2027-01-22"
    assert sample["name"] not in project_summary(later, prior)
    with tempfile.TemporaryDirectory() as tmp:
        root = Path(tmp)
        shutil.copytree(
            source / "tools",
            root / "tools",
            ignore=shutil.ignore_patterns("__pycache__"),
        )
        shutil.copytree(source / "docs" / "assets", root / "docs" / "assets")
        dest = root / "tools" / SNAPSHOT.name
        current = json.loads(SNAPSHOT.read_text())

        def build(data):
            write(data, dest)
            subprocess.run(
                [sys.executable, str(root / "tools" / "build.py")], check=True
            )
            read = lambda file: (root / "docs" / file).read_text()
            assert 'location.replace("../#latest")' in read("share/latest.html")
            featured = (
                read("index.html")
                .split('data-view="latest"', 1)[1]
                .split("</section>", 1)[0]
            )
            assert featured.count("data-public-id=") == len(data)
            assert (
                "arbitrary text" not in featured
                and "not-a-public-summary" not in featured
            )
            for row in data:
                assert f'data-public-id="{row["id"]}"' in featured
                assert f'https://github.com/{ACCOUNT}/{row["name"]}"' in featured
                assert row["updated"] in featured
            profile = read("github-profile.md")
            assert "share/latest.html" in profile
            visible, index = profile.split("<details>", 1)
            assert index.count("#readme)") == len(data)
            for row in data:
                assert f'https://github.com/{ACCOUNT}/{row["name"]}#readme)' in index
            assert visible.startswith("# Dobromir Iliev\n")
            assert "Dobromir-Iliev-Resume.pdf" in visible
            if any(r["id"] == 1505314524 for r in data):
                assert 'location.replace("../#dobi-atlas")' in read("share/dobi-atlas.html")
                assert visible.index("## Experience") < visible.index("## Selected projects") < visible.index("Dobi Atlas")
                assert visible.count("**[Dobi Atlas]") == 1
                assert "| **[Dobi Atlas]" in visible and "#project-repo-1505314524" in visible
            else:
                assert "Dobi Atlas" not in read("share/dobi-atlas.html")
                assert "Dobi Atlas" not in visible and "#dobi-atlas" not in visible
            assert "#network)" in visible and "#tree)" in visible
            assert "![" not in visible and "preview.png" not in visible
            assert visible.count("**[Q-Scope]") == 1
            assert all(
                "#project-" + key in visible
                for key in ("soundings-math", "qscope", "atlasfs")
            )
            assert len(visible.replace("|", " ").replace("·", " ").split()) < 190
            assert profile.count("<details>") == profile.count("</details>") == 1
            assert "New on GitHub" not in visible and "atlasInstrument" not in read("index.html")
            pdf = PdfReader(root / "docs" / "Dobromir-Iliev-Resume.pdf")
            assert len(pdf.pages) == 1
            links = [a.get_object()["/A"]["/URI"] for a in pdf.pages[0]["/Annots"]]
            return (
                read("index.html"),
                read("github-profile.md"),
                pdf.pages[0].extract_text(),
                links,
            )

        html, md, pdf, links = build(result + current)
        assert all(sample["name"] in t for t in (html, md))
        assert sample["name"] not in pdf and "Latest public project" not in pdf
        assert (
            "github.com/" + ACCOUNT + "/" + sample["name"]
            in md.split("<details>", 1)[1]
        )
        assert any(url.endswith("#work") for url in links)
        assert not any(url.endswith("#repo-" + str(sample["id"])) for url in links)
        assert '"course": "math3740"' in html
        assert not write(result + current, dest)
        new = snapshot(
            [{**sample, "name": "renamed-" + "x" * 90, "language": "C#", "topics": []}]
        )
        draft = project_summary(new, prior)
        assert "renamed-" in draft and sample["name"] not in draft
        html, md, pdf, links = build(new + current)
        assert all("renamed-" in t and sample["name"] not in t for t in (html, md))
        assert "renamed-" not in pdf and sample["name"] not in pdf
        assert "repo-" + str(sample["id"]) in md
        html, md, pdf, links = build(current)
        assert not any("renamed-" in t or sample["name"] in t for t in (html, md, pdf))
        assert not any(url.endswith("#repo-" + str(sample["id"])) for url in links)
        if any(r["id"] == 1505314524 for r in current):
            renamed = [{**r, "name": "renamed-atlas"} if r["id"] == 1505314524 else r
                       for r in current]
            html, md, _, _ = build(renamed)
            assert all(f"github.com/{ACCOUNT}/renamed-atlas" in doc for doc in (html, md))
            assert "Dobi Atlas" in md and "atlasInstrument" not in html
        html, md, pdf, links = build([])
        assert 'class="atlasInstrument"' not in html
        assert (
            "Latest public project ·" not in md
            and "Latest public project   " not in pdf
        )
    print(
        "Public add, rename, removal, repeat run, privacy exclusions and one-page PDF passed."
    )


if __name__ == "__main__":
    test_sync()
