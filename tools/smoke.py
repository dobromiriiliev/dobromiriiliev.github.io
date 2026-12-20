"""Test generated public artifacts before a scheduled commit."""

from functools import partial
from http.server import ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright
from test_portfolio import Quiet, docs, verify_pdf
from curriculum import COURSES
from catalog import ITEMS, NEW, WEB


def check():
    verify_pdf()
    profile = (docs / "github-profile.md").read_text()
    assert all(WEB + "#" + key in profile for key in ITEMS)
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
            p.locator(".course").first.wait_for()
            assert p.locator(".course").count() == len(COURSES)
            p.screenshot(path=docs / "preview.png")
            p.locator('.course[href="#cs2200"]').click()
            p.locator('.example[href="#atlasfs"]').click()
            assert p.locator("#detailTitle").inner_text() == "AtlasFS"
            p.locator('a.nav[href="#network"]').click()
            assert p.locator(".node.project").count() == len(ITEMS)
            if NEW:
                item = NEW[0]
                p.evaluate("id=>location.hash=id", item["course"])
                p.locator(".example[href='#" + item["id"] + "']").click()
                assert p.locator("#detailTitle").inner_text() == item["title"]
            assert not errors, errors
            browser.close()
    finally:
        server.shutdown()


if __name__ == "__main__":
    check()
