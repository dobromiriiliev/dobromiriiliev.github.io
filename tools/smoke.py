"""Test generated public artifacts before a scheduled commit."""

from functools import partial
from http.server import ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright
from test_portfolio import Quiet, docs, verify_pdf
from curriculum import COURSES
from catalog import ITEMS, NEW, WEB, PUBLIC_WORK


def check():
    verify_pdf()
    profile = (docs / "github-profile.md").read_text()
    assert all(
        WEB + "#" + key in profile for key in ITEMS if not ITEMS[key].get("supplement")
    )
    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(Quiet, directory=str(docs)))
    Thread(target=server.serve_forever, daemon=True).start()
    errors = []
    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch(
                channel="chrome", headless=True, args=["--disable-gpu"]
            )
            p = browser.new_page(viewport={"width": 1440, "height": 900})
            p.set_default_timeout(8000)
            p.on("pageerror", lambda e: errors.append(str(e)))
            p.goto(f"http://127.0.0.1:{server.server_port}/")
            p.locator(".welcome").wait_for()
            portrait = p.locator(".portrait")
            assert portrait.get_attribute("src") == "assets/channel.webp"
            assert portrait.is_visible() and portrait.evaluate(
                "img => img.naturalWidth > 0"
            )
            assert not p.locator(
                ".mast .i, .folioPage h2 .i, .selectedWork .i, #nav .i"
            ).count()
            assert (
                p.locator('.folioPage[data-section="projects"]').count()
                == len(ITEMS) + 2
            )
            p.locator(".studioLink").click()
            assert p.locator(".liveTools option").count() == 12
            p.locator(".liveTools select").select_option("waves")
            assert (
                p.locator(".liveTools input").get_attribute("aria-label")
                == "Wave phase"
            )
            assert not p.locator('a[href="#studio"]').count()
            p.locator(".systemBar .brand").click()
            assert p.locator("#demo .experiment svg").is_visible()
            p.locator("#nextTool").click()
            p.locator(".pivot").click()
            assert p.locator(".mapLeaves a").count() == 3
            p.locator("#nextTool").click()
            assert p.locator("#saddle").is_visible()
            p.locator("#nextTool").click()
            p.locator('[data-replica="0"]').click()
            assert "02" in p.locator(".demoLegend").inner_text()
            p.locator("#quickSearch").fill("Keyed lookups")
            assert (
                p.locator("#matches a")
                .first.get_attribute("href")
                .startswith("#cs1332?")
            )
            p.keyboard.press("Escape")
            p.locator('.mast a[href="#tree"]').click()
            p.locator(".course").first.wait_for()
            assert p.locator(".course").count() == len(COURSES)
            assert p.locator("#mapPan").is_visible()
            assert p.locator("#mapDepth").get_attribute("aria-pressed") == "true"
            p.emulate_media(reduced_motion="reduce")
            p.evaluate('location.hash="cs1332?topic=cs1332-2&project=atlasfs"')
            p.locator(".garden .modelBranch").wait_for()
            p.mouse.move(0, 0)
            p.evaluate("document.fonts.ready")
            p.screenshot(path=docs / "preview.png")
            p.locator('#pathbar a[href="#tree"]').click()
            p.emulate_media(reduced_motion="no-preference")
            p.locator('.course[href="#cs1332"]').click()
            assert not p.locator(".example").count()
            p.locator('.term[data-point="cs1332-2"]').click()
            p.locator('.example[data-project="atlasfs"]').click()
            p.locator(".modelBranch .liveTools button").first.click()
            assert (
                "Reading from C" in p.locator(".modelBranch .liveReading").inner_text()
            )
            assert p.locator("#projectNotes h3").inner_text() == "AtlasFS"
            assert not p.locator(".bead .i, .bead img").count()
            assert p.locator("#routeTrail button").all_text_contents() == [
                "CS 1332",
                "Keyed lookups",
                "AtlasFS",
            ]
            assert p.locator("#inspector").is_hidden()
            p.locator('.tech[data-point="skill-linux"]').click()
            p.locator('.example[data-project="relayipc"]').click()
            assert p.locator('.example.chosen[data-project="relayipc"]').count() == 1
            assert p.locator(".course.chosen").count() == 2
            assert p.locator(".modelBranch").count() == 2
            p.locator("#mapFit").click()
            p.locator('.term[data-point="cs2110-3"]').click()
            assert p.locator('.example.joint[data-project="atlasfs"]').count() == 1
            p.locator("#mapDepth").click()
            assert p.locator("#mapPan").is_hidden()
            p.locator("#mapDepth").click()
            assert p.locator("#mapPan").is_visible()
            assert p.locator(".course").count() == len(COURSES)
            p.locator('a.nav[href="#network"]').click()
            assert p.locator("#orbit").get_attribute("aria-pressed") == "true"
            assert p.locator(".node.project").count() == len(ITEMS)
            if NEW:
                item = NEW[0]
                course = COURSES[item["course"]]
                topic = next(t for t in course["topics"] if item["id"] in t["examples"])
                p.evaluate(
                    "id=>location.hash=id", course["id"] + "?topic=" + topic["id"]
                )
                p.locator(".example[data-project='" + item["id"] + "']").click()
                assert p.locator(".modelBranch").count() == int(
                    "guide" in item.get("featureSource", {})
                )
                assert p.locator("#projectNotes h3").inner_text() == item["title"]
            p.goto(
                f"http://127.0.0.1:{server.server_port}/share/latest.html",
                wait_until="commit",
            )
            p.wait_for_url("**/#latest")
            p.locator('[data-view="latest"]:visible h2').wait_for()
            entries = p.locator(".buildList li")
            assert entries.count() == len(PUBLIC_WORK)
            for n, (repo, item) in enumerate(PUBLIC_WORK):
                row = entries.nth(n)
                assert row.get_attribute("data-public-id") == str(repo["id"])
                assert (
                    row.locator("h4 a").get_attribute("href")
                    == "#project-" + item["id"]
                )
                assert row.locator("time").get_attribute("datetime") == repo["updated"]
            if PUBLIC_WORK:
                entries.first.locator(".evidence a").nth(1).click()
                p.locator(
                    '.garden .example.chosen[data-project="'
                    + PUBLIC_WORK[0][1]["id"]
                    + '"]'
                ).wait_for()
            assert not errors, errors
            browser.close()
    finally:
        server.shutdown()


if __name__ == "__main__":
    check()
