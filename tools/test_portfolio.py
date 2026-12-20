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

        def frame():
            page.evaluate(
                "new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))"
            )

        def go(slug):
            page.evaluate("id=>location.hash=id", slug)
            page.wait_for_function("id=>location.hash.slice(1)===id", arg=slug)
            frame()

        def click(sel):
            page.locator(sel).first.click()
            frame()

        def verify_geometry():
            bad = page.evaluate(
                """()=>[...document.querySelectorAll('a.category,a.leaf')].filter(a=>a.offsetWidth).filter(a=>{
                 const r=a.getBoundingClientRect(), s=document.querySelector('#stage').getBoundingClientRect()
                 return r.top<s.top||r.bottom>s.bottom||r.left<s.left||r.right>s.right||document.elementFromPoint(r.x+r.width*.5,r.y+r.height*.5)?.closest('a')!==a
            }).map(a=>a.hash)"""
            )
            assert not bad, (page.viewport_size, bad)
            assert page.evaluate(
                """()=>['body','#bar','#address','main','#stage','#controls'].every(s=>{const el=document.querySelector(s);return el.scrollWidth<=el.clientWidth+1})"""
            ), page.viewport_size

        def signature():
            return page.evaluate(
                """()=>{const c=document.querySelector('canvas'),ctx=c.getContext('2d'),pixels=ctx.getImageData(0,0,c.width,c.height).data;let n=0;for(let i=0;i<pixels.length;i+=68)n=(n*31+pixels[i+2])>>>0;return n}"""
            )

        def detail(slug):
            assert page.locator("#detailTitle").inner_text() == ITEMS[slug]["title"]
            assert page.locator(".paper").evaluate(
                "el=>el.scrollWidth<=el.clientWidth+1"
            ), slug

        frame()
        assert signature()
        assert page.locator(".leaf").count() == len(ITEMS)
        assert page.locator(".category").count() == len(BRANCHES)
        assert page.locator("a.resume").get_attribute("href") == PDF or url.startswith(
            "file:"
        )
        if preview:
            page.screenshot(path=docs / "preview.png")
        for w, h in [
            (1440, 900),
            (1366, 768),
            (1280, 720),
            (1024, 768),
            (941, 720),
            (820, 980),
            (768, 1024),
            (680, 740),
            (605, 815),
            (412, 915),
            (390, 844),
            (375, 667),
            (320, 640),
        ]:
            page.set_viewport_size(dict(width=w, height=h))
            frame()
            verify_geometry()
        print("Desktop, tablet and phone hit targets passed")
        page.set_viewport_size(dict(width=390, height=844))
        click('.category[href="#physics"]')
        click('.file[href="#qscope"]')
        detail("qscope")
        click(".favorite")
        click("#back")
        assert page.locator(".file").count() == len(BRANCHES[0]["items"])
        click("#forward")
        detail("qscope")
        click("#menu")
        click('a.nav[href="#favorites"]')
        assert page.locator("tbody tr").count() == 1
        page.reload(wait_until="load", timeout=40000)
        page.locator("tbody tr").wait_for()
        click("tbody .favorite")
        assert page.locator("tbody tr").count() == 0
        click("#switch")
        click("#help")
        assert page.locator("#tips").is_visible()
        page.keyboard.press("Escape")
        assert not page.locator("#tips").is_visible()
        print("Mobile field browsing, favorites, help and history passed")
        for w in (320, 1280):
            page.set_viewport_size(dict(width=w, height=800))
            for slug, item in ITEMS.items():
                go(slug)
                detail(slug)
                for label, link in item["links"]:
                    assert page.locator('#inspector a[href="' + link + '"]').count(), (
                        slug,
                        label,
                    )
                assert page.locator("#inspector .skills a").count() == len(
                    item["skills"]
                )
                assert page.locator("#inspector .related a").count() == len(
                    item["related"]
                )
            print(
                len(ITEMS),
                "project panels and all skills, related work and sources passed at",
                w,
            )
        go("about")
        click("#clear")
        assert page.locator("#recent a").count() == 0
        click(".close")
        click('.leaf[href="#qscope"]')
        click(".skills a")
        assert page.locator("#find").input_value() == "Qiskit"
        assert page.locator("tbody tr").count() >= 1
        page.keyboard.press("/")
        page.keyboard.type("linux")
        assert page.locator("tbody tr").count() >= 3
        page.locator("#find").fill("nonsense query")
        click("#clearSearch")
        assert page.locator("tbody tr").count() == len(ITEMS)
        page.select_option("#field", "tools")
        assert page.locator("tbody tr").count() == len(BRANCHES[3]["items"])
        page.select_option("#order", "title")
        assert page.locator("tbody tr a").first.inner_text() == "Dobi Central"
        click("#switch")
        print("Index, skill links, live search, filters and sorting passed")
        page.locator('a.leaf[href="#qscope"]').hover()
        assert page.locator(".relatedNode").count() == len(ITEMS["qscope"]["related"])
        page.mouse.move(1, 1)
        click("#wires g rect")
        assert page.locator("#detailTitle").inner_text() == BRANCHES[0]["title"]
        click(".close")
        shots = set()
        for i, bn in enumerate(BRANCHES):
            click('.category[href="#' + bn["id"] + '"]')
            assert page.locator("#shape").input_value() == str(i)
            assert page.locator(".file").count() == len(bn["items"])
            click(".close")
            page.select_option("#shape", str(i))
            frame()
            shots.add(signature())
        assert len(shots) == 6 and 0 not in shots
        page.select_option("#shape", "0")
        frame()
        initial = signature()
        page.locator("#plot").focus()
        page.keyboard.press("ArrowLeft")
        frame()
        assert signature() != initial
        click("#reset")
        assert signature() == initial
        click("#grow")
        assert signature() != initial
        click("#shrink")
        click("#reset")
        box = page.locator("#plot").bounding_box()
        x = box["x"] + box["width"] / 2
        y = box["y"] + box["height"] / 2
        page.mouse.move(x, y)
        page.mouse.down()
        page.mouse.move(x + 50, y + 30, steps=4)
        page.mouse.up()
        frame()
        assert signature() != initial
        click("#reset")
        click("#spin")
        frame()
        assert signature() != initial
        click("#spin")
        click("#expand")
        assert page.locator(".max").count() == 1
        page.keyboard.press("Escape")
        assert page.locator(".max").count() == 0
        assert not errors, errors
        print("All 3D surfaces, pointer, keyboard and display controls passed")
        if not url.startswith("file:"):
            text = b.new_page(java_script_enabled=False)
            text.goto(url, wait_until="load", timeout=40000)
            assert text.locator("main article").count() == len(ITEMS)
            assert text.locator("main article").first.is_visible()
            print("No-script portfolio passed")
        b.close()


if __name__ == "__main__":
    verify_pdf()
    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(Quiet, directory=str(docs)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    try:
        verify_browser(
            next(
                (a for a in sys.argv if a.startswith(("https:", "file:"))),
                f"http://127.0.0.1:{server.server_port}/",
            ),
            "--preview" in sys.argv,
        )
    finally:
        server.shutdown()
