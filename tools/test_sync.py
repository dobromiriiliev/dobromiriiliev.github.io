"""Exercise automatic publication in a disposable copy, without network access."""

import json, subprocess, sys, tempfile, shutil
from pathlib import Path
from pypdf import PdfReader
from discover import ACCOUNT, OWNER_ID, SNAPSHOT, snapshot, write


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
        assert all(sample["name"] in t for t in (html, md, pdf))
        assert any(url.endswith("#repo-" + str(sample["id"])) for url in links)
        assert '"course": "math3740"' in html
        assert not write(result + current, dest)
        new = snapshot(
            [{**sample, "name": "renamed-" + "x" * 90, "language": "C#", "topics": []}]
        )
        html, md, pdf, links = build(new + current)
        assert all("renamed-" in t and sample["name"] not in t for t in (html, md, pdf))
        assert "repo-" + str(sample["id"]) in md
        html, md, pdf, links = build(current)
        assert not any("renamed-" in t or sample["name"] in t for t in (html, md, pdf))
        assert not any(url.endswith("#repo-" + str(sample["id"])) for url in links)
    print(
        "Public add, rename, removal, repeat run, privacy exclusions and one-page PDF passed."
    )


if __name__ == "__main__":
    test_sync()
