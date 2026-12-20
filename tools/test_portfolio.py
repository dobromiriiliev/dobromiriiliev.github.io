"""Run with a Python environment containing requirements-test.txt and a Chrome install."""

import sys, threading
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from pathlib import Path
from pypdf import PdfReader
from playwright.sync_api import sync_playwright
from catalog import BRANCHES, ITEMS, WEB, PDF

docs = Path(__file__).resolve().parents[1] / "docs"


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def verify_pdf():
    pdf = PdfReader(docs / PDF)
    assert len(pdf.pages) == 1
    page = pdf.pages[0]
    assert "Dobromir Iliev" in page.extract_text()
    links = [a.get_object()["/A"]["/URI"] for a in page["/Annots"]]
    ids = [u.split("#")[1] for u in links if u.startswith(WEB + "#")]
    assert set(ids) <= ITEMS.keys() and len(ids) >= 12
    print(
        "One page with",
        len(links),
        "links including",
        len(ids),
        "project and experience links",
    )


def verify_browser(url, preview=False):
    errors = []
    with sync_playwright() as pw:
        b = pw.chromium.launch(channel="chrome", headless=True, args=["--disable-gpu"])
        page = b.new_page(
            viewport={"width": 1440, "height": 900}, reduced_motion="reduce"
        )
        page.set_default_timeout(6500)
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on(
            "response",
            lambda r: (
                errors.append(r.url + " " + str(r.status)) if r.status >= 400 else None
            ),
        )
        page.goto(url, wait_until="load", timeout=60000)
        page.evaluate("document.fonts.ready")
        page.locator(".branch").first.wait_for()
        assert page.locator("a.node").count() == 31

        def frame():
            page.evaluate(
                "new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))"
            )

        def go(hash):
            page.evaluate("hash=>location.hash=hash", hash)
            page.wait_for_function("h=>location.hash.slice(1)===h", arg=hash)
            frame()

        def click(sel):
            page.locator(sel).first.click()
            frame()

        print("Landing page", page.title())
        frame()
        if preview:
            page.screenshot(path=docs / "preview.png")
        for w, h in [
            (1440, 900),
            (1280, 720),
            (1024, 768),
            (768, 1024),
            (390, 844),
            (320, 640),
        ]:
            page.set_viewport_size(dict(width=w, height=h))
            frame()
            visible = page.locator(".node:not([hidden])").count()
            assert visible == (7 if w < 600 else 31), (w, visible)
            assert page.evaluate("document.documentElement.scrollWidth===innerWidth")
            bad = page.evaluate(
                """() => [...document.querySelectorAll('.node:not([hidden])')].filter(n=>{
    const {x,y,width,height}=n.getBoundingClientRect();
    return document.elementFromPoint(x+width/2,y+height/2)?.closest('.node')!==n
   }).map(n=>n.hash)"""
            )
            print(w, visible, "unreachable", bad)
            assert not bad, (w, bad)
        page.set_viewport_size(dict(width=390, height=844))
        frame()
        click('.node[href="#physics"]')
        assert page.locator(".detail .result").count() == 4
        click('.detail a[href="#qscope"]')
        assert page.locator(".run").count() == 2
        click(".iconbtn")
        page.set_viewport_size(dict(width=1440, height=900))
        frame()
        page.keyboard.press("/")
        page.keyboard.type("Qiskit")
        assert page.locator("#results .result").count() == 1
        page.keyboard.press("Enter")
        frame()
        page.locator(".detail").wait_for()
        assert page.locator("h1").inner_text() == "Q-Scope"
        click(".chip")
        assert page.locator("#rows a").count() == 1
        click("[data-clear]") if page.locator("[data-clear]").count() else None
        page.locator("input").fill("")
        click('[data-filter="math"]')
        assert page.locator("#rows a").count() == 4
        click("#rows a")
        click(".detail .back")
        assert page.locator("#rows a").count() == 4
        click("#navtree")
        node = page.locator('.node[href="#systems"]')
        initial = node.bounding_box()["x"]
        click("[data-action=plus]")
        assert node.bounding_box()["x"] != initial
        click("[data-action=reset]")
        page.mouse.move(810, 150)
        page.mouse.down()
        page.mouse.move(750, 165, steps=4)
        page.mouse.up()
        assert abs(node.bounding_box()["x"] - initial) > 1
        click("[data-action=reset]")
        assert abs(node.bounding_box()["x"] - initial) < 1
        click("[data-action=motion]")
        assert page.locator(".paused").count() == 0
        click("[data-action=motion]")
        click("[data-action=expand]")
        assert page.locator(".intro:visible").count() == 0
        page.keyboard.press("Escape")
        frame()
        print(
            "Mobile navigation, search, skills, filters, rotation, zoom and reset passed"
        )
        for id, item in ITEMS.items():
            go(id)
            assert page.locator("h1").inner_text() == item["title"], id
            for label, url in item["links"]:
                assert page.locator('a[href="' + url + '"]').count(), (id, label)
            assert page.locator(".detail").evaluate(
                "el=>el.scrollWidth<=el.clientWidth+1"
            ), id
        go("tree")
        assert page.locator(".found").count() == 24
        page.reload()
        page.locator(".intro").wait_for()
        assert page.locator(".found").count() == 24
        click("#navabout")
        click("#clear-progress")
        click("#clear-progress")
        click("#navtree")
        assert page.locator(".found").count() == 0
        assert not errors, errors
        print("All 24 details and source links, saved progress and clearing passed")
        b.close()


if __name__ == "__main__":
    verify_pdf()
    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(Quiet, directory=str(docs)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    try:
        verify_browser(
            next(
                (a for a in sys.argv if a.startswith("https:")),
                f"http://127.0.0.1:{server.server_port}/",
            ),
            "--preview" in sys.argv,
        )
    finally:
        server.shutdown()
