"""Run with the same Chrome and Python dependencies as test_portfolio.py."""

from contextlib import ExitStack
from http.client import HTTPConnection
from http.server import ThreadingHTTPServer
from io import BytesIO
import json
import re
import threading
from unittest.mock import patch
from urllib.parse import urlsplit, parse_qs
from zipfile import ZipFile

from playwright.sync_api import sync_playwright, expect
from reportlab.pdfgen.canvas import Canvas
from test_portfolio import COURSES, docs
from scan_projects import scan, suitable
from repo import Project, git_blob_id
from connections import RULES, apply, identify
from study import server

catalog = json.loads((docs / "study/courses.json").read_text())


def design_laws():
    css = (docs / "study/atlas.css").read_text()
    assert dict(re.findall(r"--s(\d+):\s*(\d+)px", css)) == {
        str(i): str(4 * i) for i in (1, 2, 3, 4, 5, 6, 8)
    }
    sections = re.split(r"/\*\s*0[1-4] • [a-z]+\s*\*/", css)
    assert len(sections) == 5
    components = "".join(sections[2:])
    assert not re.search(
        r"#[\da-fA-F]{6}\b|#[\da-fA-F]{8}\b|backdrop-filter|linear-gradient", components
    )
    for value in re.findall(
        r"(?<!-)(?:padding|margin|gap)(?:-(?:inline|block|top|right|bottom|left))?:\s*([^;}]+)",
        components,
    ):
        assert not re.search(r"\d+(?:px|em|rem|%)", value), value
    assert not re.search(
        r"\b(?:import|from) ", (docs / "study/controls.js").read_text()
    )
    assert "innerHTML" not in (docs / "study/app.js").read_text()
    assert "innerHTML" not in (docs / "study/controls.js").read_text()
    print(
        "Spacing tokens, paint tokens, component boundaries and inert rendering passed"
    )


def check_connections():
    ids = {t["id"] for c in catalog for t in c["topics"]}
    assert len(catalog) == len(COURSES) and all(
        t in ids or t is None for _, t, _, _ in RULES.values()
    )
    source = "import numpy as np\nvalues = np.var([1, 3, 7, 9])\n"
    p = Project(22, "test", "main", "id", "head")
    row = dict(
        type="blob",
        mode="100644",
        size=len(source),
        path="model.py",
        sha=git_blob_id(source),
    )
    for path in (
        "private/x.py",
        "secrets.js",
        "tests/spec.py",
        "vendor/model.py",
        ".env",
        "foo.min.js",
    ):
        assert not suitable(path, row, 22)
    assert "variance" not in identify(
        "model.py",
        "# np.var(x)\n"
        + "print('an independent piece of software that has no statistics')\n",
    )
    first = scan(p, {"model.py": row}, {}, lambda *_: source)
    seen = scan(p, {"move.py": dict(row, path="move.py")}, first, lambda *_: 1 / 0)
    assert seen["links"]["variance"] == "move.py"
    update = "import numpy as np\nprint(np.random.normal(2, 4, 10))\n"
    later = scan(
        p, {"move.py": dict(row, sha=git_blob_id(update))}, seen, lambda *_: update
    )
    assert "random" in later["links"] and "variance" not in later["links"]
    assert not scan(p, {}, later)["links"]
    items = {"x": {"skills": ["Manual"]}}
    courses = {
        "math3740": {
            "topics": [{"id": "math3740-3", "examples": ["old"]}],
            "examples": {},
        }
    }
    apply(items, courses, {}, {"x": {"id": 22, "name": "test"}}, {"x": seen})
    assert items["x"]["skills"][0] == "Manual" and courses["math3740"]["topics"][0][
        "examples"
    ] == ["old", "x"]
    assert "np.var" not in json.dumps(seen)
    print(
        "Code evidence, opt-outs, renames, changes, deletions and manual links passed"
    )


def fixture_request(path, token=None, params=None, method=None):
    if path == "/login/oauth2/token":
        if method == "DELETE":
            return {}, ""
        assert (
            params["code"] == "demo"
            and params["redirect_uri"] == server.BASE + server.CALLBACK
        )
        return {"access_token": "fixture-value"}, ""
    assert token == "fixture-value"
    if path.startswith("/api/v1/courses?"):
        if path.endswith("page=2"):
            return [{"id": 17, "name": "Second class"}], ""
        return [
            {"id": 16, "name": "Studio"}
        ], '<https://fixture.invalid/api/v1/courses?page=2>; rel="next"'
    if "/modules?" in path:
        return [{"id": 3, "name": "Vectors", "items_count": 3, "items": []}], ""
    if "/modules/3/items" in path:
        return [
            {"title": "Basis", "type": "Page", "page_url": "basis"},
            {"title": "HW", "type": "Assignment", "content_id": 2},
            {"title": "Test", "type": "Quiz", "html_url": "https://fixture.invalid/q"},
        ], ""
    if path.endswith("/pages/basis"):
        return {
            "body": "<p>A basis is an independent spanning collection of vectors.</p>"
        }, ""
    if path.endswith("/assignments/2"):
        return {"description": "Find the basis."}, ""
    raise AssertionError(path)


def oauth(base):
    with patch.multiple(
        server,
        CANVAS="https://fixture.invalid",
        ID="example",
        SECRET="unused",
        request=fixture_request,
    ):
        h = HTTPConnection(urlsplit(base).netloc)

        def exchange(path, key="", post=False):
            h.request(
                "POST" if post else "GET",
                "/study/canvas/" + path,
                headers={"Cookie": key, "Origin": base},
            )
            r = h.getresponse()
            data = r.read()
            assert b"fixture-value" not in data
            return r, json.loads(data or b"{}")

        r, _ = exchange("login")
        state = parse_qs(urlsplit(r.headers["Location"]).query)["state"][0]
        key = r.headers["Set-Cookie"].split(";")[0]
        assert "HttpOnly" in r.headers["Set-Cookie"]
        assert exchange("callback?code=demo&state=bad", key)[0].status == 403
        callback = "callback?code=demo&state=" + state
        r, _ = exchange(callback, key)
        assert r.status == 303 and exchange(callback, key)[0].status == 403
        client = r.headers["Set-Cookie"].split(";")[0]
        assert (
            exchange("classes")[0].status == 401
            and len(exchange("classes", client)[1]) == 2
        )
        assert exchange("course/99", client)[0].status == 404
        docs = exchange("course/16", client)[1]["modules"][0]["items"]
        assert (
            "spanning" in docs[0]["body"]
            and docs[1]["description"]
            and "body" not in docs[2]
        )
        assert exchange("logout", client, True)[0].status == 200
        assert exchange("classes", client)[0].status == 401
        h.close()
        print(
            "Simulated Canvas authorization, pagination, course selection, replay prevention and logout passed"
        )


def cartridge():
    buf = BytesIO()
    with ZipFile(buf, "w") as z:
        z.writestr(
            "imsmanifest.xml",
            '<manifest><resources><resource identifier="r" href="wiki/notes.html"/></resources></manifest>',
        )
        z.writestr(
            "course_settings/module_meta.xml",
            "<modules><module><title>Motion</title><items><item><title>Velocity</title><identifierref>r</identifierref></item></items></module></modules>",
        )
        z.writestr(
            "wiki/notes.html",
            '<p>Velocity is the derivative of displacement over time.</p><img src="https://invalid.example/tracker"><script>window.injected=true</script>',
        )
    return {
        "name": "demo.imscc",
        "mimeType": "application/zip",
        "buffer": buf.getvalue(),
    }


def pdf():
    stream = BytesIO()
    canvas = Canvas(stream)
    canvas.drawString(
        50, 740, "Acceleration is the rate of change of velocity over time."
    )
    canvas.save()
    return {
        "name": "Force.pdf",
        "mimeType": "application/pdf",
        "buffer": stream.getvalue(),
    }


# Release gates from design/COURSE-ATLAS.md, measured in the rendered interface.
def geometry(p):
    return p.evaluate("""()=>{
       const rect=e=>e.getBoundingClientRect(),bounds=rect(document.querySelector('#plane'))
       const nodes=[...document.querySelectorAll('#nodes > *')].map(rect)
       const bad=nodes.some((a,i)=>a.left<bounds.left-1||a.top<bounds.top-1||a.right>bounds.right+1||a.bottom>bounds.bottom+1||
           nodes.slice(i+1).some(b=>a.left<b.right&&b.left<a.right&&a.top<b.bottom&&b.top<a.bottom))
       const tiny=[...document.querySelectorAll('button')].filter(e=>e.offsetHeight&&e.offsetHeight<(innerWidth<=760?44:36))
       return [bad,document.documentElement.scrollWidth>innerWidth,tiny.map(e=>e.textContent)]
    }""")


def contrast(p):
    def luminance(color):
        values = [int(v) / 255 for v in re.findall(r"\d+", color)[:3]]
        assert len(values) == 3, color
        return sum(
            w * (x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4)
            for x, w in zip(values, [0.2126, 0.7152, 0.0722])
        )

    for selector in (
        "#page .primary",
        "#nodes .current",
        "#nodes .core",
        "#nodes .branch:not(.current)",
        "#journal",
        "#chart",
    ):
        fg, bg = p.locator(selector).first.evaluate(
            "e=>{const s=getComputedStyle(e);return [s.color,s.backgroundColor]}"
        )
        lo, hi = sorted(map(luminance, [fg, bg]))
        assert (hi + 0.05) / (lo + 0.05) >= 4.5, (selector, fg, bg)


def browser(base):
    with sync_playwright() as pw:
        b = pw.chromium.launch(channel="chrome", headless=True, args=["--disable-gpu"])
        p = b.new_page(viewport={"width": 1440, "height": 900}, reduced_motion="reduce")
        errors, external = [], []
        p.on("pageerror", lambda e: errors.append(str(e)))
        p.on(
            "request",
            lambda r: (
                external.append(r.url)
                if not r.url.startswith((base + "/", "blob:" + base + "/", "data:"))
                else None
            ),
        )
        p.set_default_timeout(6000)
        p.goto(base + "/study/#cs1332")
        p.locator("#nodes .current").wait_for()
        p.evaluate("document.fonts.ready")
        contrast(p)
        report = p.evaluate(
            """async(courses)=>{
          const {card,COUNT,DAY,schedule,nextCard,stats}=await import('./practice.js')
          const r=schedule(null,2,0),s=schedule(r,3,DAY)
          if(nextCard({0:r},DAY)!==0||nextCard({0:r},0)!==1||stats({0:s},DAY).stable!==1||stats({0:s},s.due).stable!==0)throw Error('Review timing')
          let count=0,worked=0,distinct=COUNT
          for(const c of courses)for(const t of c.topics){
            const prompts=new Set()
            for(let i=0;i<COUNT;i++){
               const q=card(c,t,i)
               if(!q.a||!q.q||/undefined|NaN/.test(q.a+q.q))throw Error(t.id+' '+i)
               if(q.type==='Worked problem')worked++
               count++;prompts.add(q.q)
            }
            distinct=Math.min(distinct,prompts.size)
          }
          return {count,worked,distinct}
        }""",
            catalog,
        )
        print("Practice bank", report)
        assert report["distinct"] == 240
        for width, height in [(1440, 900), (390, 844), (320, 650), (844, 510)]:
            p.set_viewport_size({"width": width, "height": height})
            for c in catalog:
                p.evaluate(
                    "id=>{history.replaceState(null,'','#'+id);dispatchEvent(new HashChangeEvent('hashchange'))}",
                    c["id"],
                )
                result = geometry(p)
                assert result == [False, False, []], (width, c["id"], result)
        print("Course geometry, command heights and color contrast passed")
        p.set_viewport_size({"width": 1440, "height": 900})
        p.goto(base + "/study/#cs1332")
        expect(p.locator("#page h2")).to_have_text("Syntax trees")
        plane = p.locator("#plane")
        plane.press("ArrowRight")
        plane.press("+")
        expect(p.locator("#scale")).to_have_text("115%")
        plane.press("Home")
        xy = plane.bounding_box()
        mouse = p.mouse
        before = p.locator("#nodes .branch").nth(1).get_attribute("style")
        mouse.move(xy["x"] + 12, xy["y"] + 15)
        mouse.down()
        mouse.move(xy["x"] + 102, xy["y"] + 46, steps=6)
        mouse.up()
        assert before != p.locator("#nodes .branch").nth(1).get_attribute("style")
        p.locator("#fit").click()
        p.locator("#page textarea").fill("Remember the right child")
        expect(p.locator(".folio small")).to_have_text("Saved on this device.")
        p.locator("#page .primary").click()
        assert p.locator("#answer,.ratings").count() == 0
        p.get_by_text("Show answer", exact=True).click()
        p.get_by_text("Good", exact=True).click()
        expect(p.locator("#page")).to_contain_text("1 / 240 seen")
        p.reload()
        expect(p.locator("#page")).to_contain_text("1 / 240 seen")
        p.locator("[data-tab=read]").click()
        expect(p.locator("#page textarea")).to_have_value("Remember the right child")
        p.locator("#add").click()
        p.locator("dialog input:not([type=file])").fill("Test class")
        build = p.get_by_text("Build roadmap", exact=True)
        build.click()
        expect(p.locator("dialog")).to_contain_text("No lessons found")
        p.locator("dialog input[type=file]").set_input_files([cartridge(), pdf()])
        p.locator("dialog textarea").fill(
            "# Scalars\nSpeed is a scalar measure of how fast a body moves.\n# Motion in space\nAn orbit is the path of an object around a central point."
        )
        build.click()
        expect(p.locator("#chartTop h1")).to_have_text("Test class")
        assert p.locator("#nodes .branch").count() == 4 and not p.evaluate(
            "window.injected"
        )
        p.reload()
        expect(p.locator("#chartTop h1")).to_have_text("Test class")
        p.locator("#nodes .branch").nth(2).click()
        expect(p.locator("#page")).to_contain_text("Velocity is the derivative")
        p.locator("#nodes .branch").nth(3).click()
        expect(p.locator("#page")).to_contain_text("Acceleration is the rate")
        p.context.set_offline(True)
        p.locator("#page .primary").click()
        p.get_by_text("Show answer", exact=True).click()
        p.get_by_text("Again", exact=True).click()
        expect(p.locator("#page")).to_contain_text("1 / 240 seen")
        assert p.evaluate("""async()=>{
           const s=await import('./store.js'),b=JSON.parse(await s.backup()),c=b.courses[0]
           await s.forget(c,true)
           if(JSON.parse(await s.backup()).courses.length)return false
           await s.restore(b,[])
           return JSON.parse(await s.backup()).courses[0].topics.length===4&&Object.keys(b.files).length===2
        }""")
        assert not errors and not external, (errors, external)
        b.close()
        print(
            "Navigation, rotation, notes, review, import, offline practice, backup and restore passed"
        )


if __name__ == "__main__":
    design_laws()
    check_connections()
    with ThreadingHTTPServer(
        ("127.0.0.1", 0), server.Handler
    ) as httpd, ExitStack() as cleanup:
        base = server.BASE = f"http://127.0.0.1:{httpd.server_port}"
        threading.Thread(target=httpd.serve_forever, daemon=True).start()
        cleanup.callback(httpd.shutdown)
        oauth(base)
        browser(base)
