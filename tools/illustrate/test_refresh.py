"""Regression tests for manual edits, feature pushes, racing pushes and retries."""

from dataclasses import replace
import json
import os
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch
import generate as g
import publish
import repo
from test_illustrate import R, PROJ, SRC, RECORD, HEAD


def entries(text):
    return {
        k: dict(
            sha=repo.git_blob_id(v), type="blob", mode="100644", size=len(v.encode())
        )
        for k, v in text.items()
    }


def plan(project, text, source=SRC, record=RECORD):
    files = entries(text)
    name = repo.readme_path(files)
    return repo.make_files(
        project,
        files,
        name,
        text.get(name, ""),
        g.assemble(project, record, source, []),
    )


class Refresh(unittest.TestCase):
    def setUp(self):
        self.manual = "\ufeff# My title  \r\n\r\nAn original **paragraph** 🎨  \r\n[Credits](LICENSE)"
        self.text = {
            "readme.md": self.manual,
            "main.py": SRC[0]["content"],
            "docs/visuals/project-overview.svg": "old artwork",
        }
        self.first = {**self.text, **plan(PROJ, self.text)}
        self.second = replace(PROJ, head="2" * 40)

    def test_two_updates_keep_exact_manual_bytes_including_line_endings(self):
        self.assertTrue(self.first["readme.md"].startswith(self.manual))
        old = "My new intro\n" + self.first["readme.md"] + "\nMy new credits  \n"
        data = {**self.first, "readme.md": old}
        self.assertEqual(plan(self.second, data), {})
        result = plan(
            self.second, data, record={**RECORD, "action_value": "Use new rule"}
        )
        self.assertEqual(set(result), {"readme.md", repo.ART})
        self.assertNotEqual(result[repo.ART], data[repo.ART])
        self.assertTrue(result["readme.md"].startswith("My new intro\n" + self.manual))
        self.assertTrue(result["readme.md"].endswith("\nMy new credits  \n"))
        self.assertEqual(result["readme.md"].count(repo.MARKER), 1)
        self.assertEqual(
            plan(
                self.second,
                {**data, **result},
                record={**RECORD, "action_value": "Use new rule"},
            ),
            {},
        )

    def test_never_claim_existing_artwork_or_edited_region(self):
        original = self.first["readme.md"]
        for edited in (
            original.replace("Apply offset", "edit").replace(
                "How it works", "My own guide"
            ),
            original.replace(repo.END, ""),
            original.replace(repo.MARKER, ""),
            original + original,
            original.replace(HEAD, "9" * 40),
            self.manual,
        ):
            with self.assertRaises(ValueError):
                plan(self.second, {**self.first, "readme.md": edited})
        for broken in (
            {**self.text, repo.ART: "my artwork"},
            {**self.first, repo.ART: "my edit"},
            {k: v for k, v in self.first.items() if k != repo.ART},
        ):
            with self.assertRaises(ValueError):
                plan(self.second, broken)
        files = entries(self.first)
        files[repo.ART]["mode"] = "120000"
        self.assertFalse(repo.ready(files, original))

    def test_new_repo_manual_heading_and_documentation_folder(self):
        first = plan(PROJ, {"main.py": SRC[0]["content"]})
        first["README.md"] = first["README.md"].replace(
            "# Temperature conversion", "# Editable"
        )
        second = plan(
            self.second,
            {**first, "main.py": SRC[0]["content"]},
            record={**RECORD, "lead": "A different explanation."},
        )
        self.assertTrue(second["README.md"].startswith("# Editable"))
        doc = plan(PROJ, {"docs/README.md": "My docs", "main.py": "print('example')"})
        self.assertIn("](visuals/feature-guide.svg)", doc["docs/README.md"])
        self.assertIn("](../main.py)", doc["docs/README.md"])

    def test_app_refresh_ignores_documentation_and_selects_new_implementation(self):
        current = entries({**self.first, "docs/guide.md": "My notes"})
        with patch.object(g, "tree", return_value=entries(self.text)):
            self.assertEqual(
                g.changes(self.second, current, self.first["readme.md"])[1], []
            )
            current.update(entries({"src/new.py": "def new_feature():return True"}))
            self.assertEqual(
                g.changes(self.second, current, self.first["readme.md"])[1],
                ["src/new.py"],
            )
        old = "unchanged\n" * 500
        self.assertIn("feature", g.excerpt(old + "feature()", old)[:1200])

    def test_native_scope_default_branch_preview_and_stale_head(self):
        for n in repo.LOCAL_PROJECTS:
            r = {**R, "id": n, "fork": n == 1017368757}
            self.assertTrue(repo.eligible(r, local=True))
            self.assertFalse(repo.eligible(r))
            for changes in (
                {"private": True},
                {"archived": True},
                {"disabled": True},
                {"visibility": "private"},
                {"topics": ["readme-skip"]},
                {"topics": ["portfolio-hide"]},
            ):
                self.assertFalse(repo.eligible({**r, **changes}, local=True))
        self.assertFalse(repo.eligible({**R, "id": repo.PROFILE}, local=True))
        self.assertFalse(repo.eligible(R, local=True))
        with TemporaryDirectory() as tmp:
            event = Path(tmp) / "push"
            ref = "refs/heads/dev"
            event.write_text(
                json.dumps(
                    dict(repository=r, before="0" * 39 + "1", after=HEAD, ref=ref)
                )
            )
            meta = dict(ref=ref, node_id="BR", object=dict(sha=HEAD))
            with patch.dict(
                os.environ,
                PROJECT_REFRESH="same-repository",
                GITHUB_EVENT_NAME="push",
                GITHUB_EVENT_PATH=str(event),
                GITHUB_REPOSITORY_ID=str(n),
                GITHUB_SHA=HEAD,
                GITHUB_REPOSITORY=repo.USER + "/" + R["name"],
                GITHUB_ACTOR=repo.USER,
                GITHUB_REF=ref,
            ):
                with patch.object(g, "api", side_effect=[r, meta]):
                    self.assertEqual(g.target().number, n)
                with patch.object(
                    g, "api", side_effect=[r, {**meta, "object": {"sha": "f" * 40}}]
                ):
                    self.assertIsNone(g.target())
                with patch.dict(os.environ, GITHUB_REF="refs/heads/feature"):
                    self.assertIsNone(g.target())
                with patch.dict(os.environ, GITHUB_EVENT_NAME="workflow_dispatch"):
                    with self.assertRaises(ValueError):
                        publish.main()
                with patch.object(g, "tree", return_value=entries(self.first)):
                    self.assertEqual(
                        g.changes(PROJ, entries(self.text), self.manual)[1], []
                    )

    def test_full_native_publish_twice_without_an_app_secret(self):
        p = replace(PROJ, number=1412567522)
        files = {"README.md": "My own README\n\n", "main.py": ""}
        stored = {}
        calls = []

        def read(project, row, *limits):
            return stored[row["sha"]]

        def tree(project):
            result = entries(files)
            for key, entry in result.items():
                stored[entry["sha"]] = files[key]
            return result

        def write(route, body):
            self.assertEqual(route, "graphql")
            change = body["variables"]["input"]
            self.assertEqual(change["expectedHeadOid"], p.head)
            self.assertEqual(
                {f["path"] for f in change["fileChanges"]["additions"]},
                {"README.md", repo.ART},
            )
            import base64

            for f in change["fileChanges"]["additions"]:
                files[f["path"]] = base64.b64decode(f["contents"]).decode()
            calls.append(p.head)
            return {"createCommitOnBranch": {"commit": {"oid": "9" * 40}}}

        with TemporaryDirectory() as tmp:
            root = Path(tmp)
            with (
                patch.dict(
                    os.environ,
                    PROJECT_REFRESH="same-repository",
                    GITHUB_EVENT_NAME="push",
                    GITHUB_OUTPUT=str(root / "flags"),
                ),
                patch.object(g, "target", lambda: p),
                patch.object(publish, "target", lambda: p),
                patch.object(repo, "blob", read),
                patch.multiple(g, tree=tree, blob=read, WORK=root),
                patch.multiple(publish, tree=tree, blob=read, WORK=root, api=write),
                patch.object(
                    publish,
                    "get_access",
                    side_effect=AssertionError("Unexpected credentials"),
                ),
                patch.object(g.sys, "argv", ["generate.py", "probe"]),
            ):
                for n in (1, 2):
                    p = replace(p, head=str(n) * 40)
                    prior = tree(p)
                    files["main.py"] = (
                        f"def feet_to_inches(x):return x * 12\nfeet_to_inches({n})"
                    )
                    with patch.object(g, "changes", return_value=(prior, ["main.py"])):
                        g.main()
                        with patch.object(publish, "target", side_effect=[p, None]):
                            publish.main()
                        self.assertEqual(len(calls), n - 1)
                        publish.main()
                    self.assertEqual(len(calls), n)
                    self.assertIn(f">{n*12}<", files[repo.ART])
                    self.assertTrue(files["README.md"].startswith("My own README\n\n"))
                    self.assertEqual(files["README.md"].count(repo.MARKER), 1)
                    files["README.md"] += "\nA personal note.\n"
                self.assertEqual(files["README.md"].count("A personal note"), 2)
