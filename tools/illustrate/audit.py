"""Read-only workflow check against a project's real README and directory layout."""

import os
from dataclasses import replace
import reviewed
from generate import target, assemble, checked_example, native, blob
from repo import ART, MARKER, git_blob_id, make_files, original, ready, tree, require


def verify():
    require(
        native() and os.environ["GITHUB_EVENT_NAME"] == "workflow_dispatch",
        "Read-only checks only",
    )
    p = target()
    if not p:
        print("Skipped an ineligible project or stale run.")
        return
    files = tree(p)
    name, manual = original(p, files)
    if not ready(files, manual):
        return
    approved = reviewed.regenerate(p, files, blob)
    if (
        approved
        and MARKER in manual
        and not make_files(p, files, name, manual, approved)
    ):
        print("Reproduced the live reviewed walkthrough and SVG exactly.")
    # Add two inputs in memory only. No code from the caller runs here.
    source = "example_for_documentation_check.py"
    require(source not in files, "Test fixture name occupied")
    notes = "\n\nPersonal notes preserved after a feature refresh.\n"
    old = manual
    for i in (1, 2):
        sample = f"def feet_to_inches(x):return x*12\nfeet_to_inches({i})"
        files[source] = dict(
            type="blob", mode="100644", size=len(sample), sha=git_blob_id(sample)
        )
        data = [dict(path=source, content=sample)]
        project = replace(p, head=str(i) * 40)
        spec = assemble(project, checked_example(project, data, []), data, [])
        result = make_files(project, files, name, old, spec)
        require(
            set(result) == {name, ART} and f">{12*i}<" in result[ART], "Failed render"
        )
        require(result[name].count(MARKER) == 1, "Repeated marker")
        if i == 1:
            if MARKER not in manual:
                require(result[name].startswith(manual), "Original Markdown changed")
            old = result[name] + notes
        else:
            require(result[name].endswith(notes), "Personal notes lost")
        for key, value in result.items():
            files[key] = dict(
                type="blob",
                mode="100644",
                size=len(value.encode()),
                sha=git_blob_id(value),
            )
    print("Verified two simulated updates against the current README. No commits made.")


if __name__ == "__main__":
    verify()
