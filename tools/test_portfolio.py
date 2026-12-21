"""Run with a Python environment containing requirements-test.txt and a Chrome install."""

import sys, threading, re
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from pathlib import Path
from pypdf import PdfReader
from playwright.sync_api import sync_playwright
from curriculum import COURSES, PATHS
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
    assert set(ids) <= ITEMS.keys() | {"work"} and len(ids) >= 12
    print(
        "One page with",
        len(links),
        "links including",
        len(ids),
        "project and experience links",
    )


def verify_tree_clearance(page):
    """Check projected geometry, including the labels on an edge's own ends."""
    collisions = page.evaluate("""()=>{
      const all = query => [...document.querySelectorAll(query)]
      const scene = document.querySelector(".garden").getBoundingClientRect()
      const labels = all(".garden .beadName").map(el => {
        const r=el.getBoundingClientRect(), k=scene.width
        return {id:el.parentElement.dataset.point,
          l:(r.left-scene.left)/k-1,r:(r.right-scene.left)/k+1,
          t:(r.top-scene.top)/k-1,b:(r.bottom-scene.top)/k+1}
      })
      const hits = []
      for(const [i,a] of labels.entries()) for(const b of labels.slice(i+1))
        if(a.l<b.r && a.r>b.l && a.t<b.b && a.b>b.t) hits.push([a.id,b.id])
      for(const line of all(".wires .strand")){
        const length=line.getTotalLength()
        for(let i=0;i<length;i+=3) {
          const {x,y}=line.getPointAtLength(i)
          const label=labels.find(b=>x>=b.l && x<=b.r && y>=b.t && y<=b.b)
          if(label) {
            hits.push([line.parentNode.dataset.start,line.parentNode.dataset.end,label.id])
            break
          }
        }
      }
      return hits
    }""")
    assert not collisions, collisions[:8]


def verify_branch_motion(page):
    page.emulate_media(reduced_motion="no-preference")
    # Sample the route before the first paint, in flight and after arrival.
    result = page.evaluate("""async ()=>{
      const node = id => document.querySelector('[data-point="'+id+'"]')
      const center = el => {
        const r=el.getBoundingClientRect()
        return {x:r.left+r.width/2,y:r.top+r.height/2}
      }
      const distance = (a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
      const source=node('cs1332')
      source.click()
      const tip=node('cs1332-1')
      const group=document.querySelector('.wires g[data-end="cs1332-1"]')
      const wire=group.querySelector('.strand')
      const start=distance(center(source),center(tip))
      let error=0, moved=false
      const time=performance.now()
      while(tip.classList.contains('sprouting') && performance.now()-time<3000) {
        const offset=parseFloat(group.style.strokeDashoffset)
        const x=wire.getTotalLength()-offset
        const point=wire.getPointAtLength(x).matrixTransform(wire.getScreenCTM())
        error=Math.max(error,distance(point,center(tip)))
        if(x>2 && offset>2) moved=true
        await new Promise(requestAnimationFrame)
      }
      return [start,error,moved,tip.classList.contains('sprouting'),distance(center(source),center(tip))]
    }""")
    start, error, moved, growing, final = result
    assert start < 1 and error < 1 and moved and not growing and final > 5, result
    page.emulate_media(reduced_motion="reduce")
    page.locator('[data-point="cs1332"]').click()
    assert not page.locator(".sprouting").count()
    print("3D branch origin, moving tip, completion and reduced motion passed")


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
        page.locator(".welcome").wait_for()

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
                """()=>[...document.querySelectorAll('.node:not([hidden])')].filter(a=>{
                 const r=a.getBoundingClientRect(), s=document.querySelector('#stage').getBoundingClientRect()
                 const x=r.x+r.width*.5,y=r.y+r.height*.5
                 return x<s.left||x>s.right||y<s.top||y>s.bottom||document.elementFromPoint(x,y)?.closest('.node')!==a
            }).map(a=>{const r=a.getBoundingClientRect();return a.hash+" under "+document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest("a")?.hash})"""
            )
            assert not bad, (page.viewport_size, bad)
            assert page.evaluate(
                """()=>['body','#bar','#address','main','#stage','#controls'].every(s=>{const el=document.querySelector(s);return el.scrollWidth<=el.clientWidth+1})"""
            ), page.viewport_size

        def signature():
            return page.locator(".node.project").evaluate_all(
                "nodes=>nodes.map(n=>n.style.transform)"
            )

        def skill_id(name):
            return "skill-" + re.sub(
                r"[^a-z0-9]+",
                "-",
                name.lower().replace("+", "-plus").replace("#", "-sharp"),
            ).rstrip("-")

        owners = {}
        expected = set()

        def pair(a, b):
            return tuple(sorted([a, b]))

        for field in BRANCHES:
            for item in field["items"]:
                id = item["id"]
                expected.add(pair(field["id"], id))
                for s in item["skills"]:
                    owners.setdefault(skill_id(s), set()).add(id)
                    expected.add(pair(id, skill_id(s)))
                expected.update(pair(id, k) for k in item["related"])
        nodes = set(owners) | ITEMS.keys() | {b["id"] for b in BRANCHES}

        def graph_edges():
            pairs = page.locator("#connections line").evaluate_all(
                "lines=>lines.filter(e=>e.style.display!=='none').map(e=>[e.dataset.from,e.dataset.to])"
            )
            return {pair(a, b) for a, b in pairs}

        def graph_keys():
            return set(
                page.locator(".node:not([hidden])").evaluate_all(
                    "links=>links.map(a=>a.dataset.key)"
                )
            )

        def verify_graph():
            assert graph_keys() == nodes
            assert graph_edges() == expected
            assert page.locator("#connections line").count() == len(expected)
            reached = {"qscope"}
            while True:
                more = {k for e in expected if set(e) & reached for k in e}
                if not more - reached:
                    break
                reached |= more
            assert reached == nodes
            print(
                len(nodes),
                "nodes and",
                len(expected),
                "verified links in one connected network",
            )

        def related(slug):
            return {
                k
                for a, b in expected
                if slug in {a, b}
                for k in (a, b)
                if k in ITEMS and k != slug
            }

        def node(slug):
            return '.node[data-key="' + slug + '"]'

        def detail(slug):
            assert page.locator("#detailTitle").inner_text() == ITEMS[slug]["title"]
            assert page.locator(".paper").evaluate(
                "el=>el.scrollWidth<=el.clientWidth+1"
            ), slug

        frame()
        assert (
            page.locator(".folioPage[data-section=notes]").count() == len(COURSES) + 1
        )
        assert (
            page.locator(".folioPage[data-section=projects]").count() == len(ITEMS) + 2
        )
        assert page.locator(".folioPage[data-view=tags] details").count() == len(owners)
        assert page.locator(".folioPage[data-view^=writeup-]").count() >= 5
        for w in (320, 390, 768, 1440):
            page.set_viewport_size(dict(width=w, height=900))
            frame()
            assert page.locator("#personal").evaluate(
                "el=>el.scrollWidth<=el.clientWidth+1"
            )
        assert not page.locator(".atlasFeature, .atlasInstrument, .studioLink").count()
        click('.projectShelf h4 a[href="#project-soundings-math"]')
        assert not page.locator('a[href="#studio"],[data-view="studio"]').count()
        assert page.url.endswith("#project-soundings-math")
        scenes = page.locator(".liveTools option").evaluate_all(
            "opts=>opts.map(o=>o.value)"
        )
        assert len(scenes) == 12
        viewer = page.locator(".liveDemo:visible canvas")

        def render_signature():
            return viewer.evaluate("""canvas => {
              const pixels=canvas.getContext("2d").getImageData(0,0,canvas.width,canvas.height).data;
              let sum=0;
              for(let i=0;i<pixels.length;i+=16) sum += pixels[i+1]*(i%521);
              return sum;
            }""")

        models = set()
        for scene in scenes:
            page.locator(".liveTools select").select_option(scene)
            frame()
            value = render_signature()
            assert value and value not in models
            models.add(value)
            viewer.press("ArrowLeft")
            frame()
            assert render_signature() != value, scene
            click(".resetDemo")
            assert render_signature() == value, scene
            page.locator(".liveTools input").press("ArrowRight")
            assert render_signature() != value, scene
        print(
            "Twelve parameterized Soundings Math scenes, keyboard rotation and reset passed"
        )
        for key, item in ITEMS.items():
            go("project-" + key)
            if key == "club" or (
                item.get("auto") and not item.get("atlas") and not item.get("featureSource", {}).get("guide")
            ):
                assert not viewer.count()
                continue
            assert viewer.is_visible(), key
            click(".resetDemo")
            first = render_signature()
            tools = page.locator(".liveTools:visible")
            if tools.locator("button").count():
                tools.locator("button").nth(1).click()
            else:
                tools.locator("input").press(
                    "ArrowRight" if key == "soundings-math" else "End"
                )
            frame()
            assert first and first != render_signature(), key
            click(".resetDemo")
            assert first == render_signature(), key
        go("project-atlasfs")
        for i, expected_read in enumerate(
            ["Reading from C", "Reading from D", "Read unavailable"]
        ):
            page.locator(".liveTools button").nth(i).click()
            assert expected_read in page.locator(".liveReading").inner_text()
        go("cs1332?topic=cs1332-2&project=atlasfs")
        model = page.locator(".garden .modelBranch[data-model=atlasfs]")
        assert model.count() == 1 and not page.locator(".treeDemo").count()
        assert "Read unavailable" in model.locator(".liveReading").inner_text()
        assert "Keyed lookups" in page.locator("#routeTrail").inner_text()
        assert (
            page.locator(
                '.modelStem[data-start="p-atlasfs"][data-end="model-atlasfs"]'
            ).count()
            == 1
        )
        before = render_signature()
        initial = model.bounding_box()
        viewer.press("Shift+ArrowRight")
        frame()
        assert render_signature() != before
        assert model.bounding_box() != initial
        click(".modelLink")
        assert (
            "Read unavailable" in page.locator(".projectDemo .liveReading").inner_text()
        )
        page.go_back()
        frame()
        assert render_signature() == before
        click(".modelBranch .resetDemo")
        click('.example[data-project="atlasfs"]')
        assert not model.count()
        click('.example[data-project="atlasfs"]')
        assert model.is_visible()
        click(".modelLink")
        assert page.url.endswith("#project-atlasfs")
        assert "Reading from A" in page.locator(".liveReading").inner_text()
        print(
            "Project models, inputs, reset, state transfer and branch controls passed"
        )
        go("home")
        for view in page.locator(".folioPage[data-view^=writeup-]").evaluate_all(
            "els=>els.map(el=>el.dataset.view)"
        ):
            go(view)
            assert page.locator("figure:visible").count() == 1
            control = page.locator("figure:visible input")
            control.press("Home")
            drawing = page.locator("figure:visible svg").inner_html()
            control.press("End")
            assert drawing != page.locator("figure:visible svg").inner_html()
            assert page.locator("figure:visible figcaption").inner_text()
        click('.mast a[href="#tags"]')
        page.locator("#findSkill").fill("Slurm")
        assert page.locator("details:visible summary").count() >= 1
        page.locator("#findSkill").fill("")
        click('.mast a[href="#projects"]')
        click('[data-area="systems"]')
        page.locator("#lookup").fill("Keyed lookups")
        assert page.locator(".collection li:visible").count() == 1
        click('[data-area=""]')
        page.locator("#lookup").fill("AtlasFS")
        assert page.locator(".collection li:visible").count() >= 1
        click('.collection a[href="#project-atlasfs"]')
        assert page.locator(".folioPage:visible h2").inner_text().strip() == "AtlasFS"
        click(".folioPage:visible .graphlink a")
        assert page.locator("#orbit").get_attribute("aria-pressed") == "true"
        click(".paper a[href='#project-atlasfs']")
        click(".folioPage:visible .trail>p a")
        assert page.locator('.example.joint[data-project="atlasfs"]').count() == 1
        click('#bar a[href="#home"]')
        click('.mast a[href="#notes"]')
        click('.folioPage:visible a[href="#note-cs1332"]')
        assert "Syntax trees" in page.locator(".folioPage:visible").inner_text()
        click('.folioPage:visible a[href*="?topic="]')
        assert page.locator(".term.chosen").count() == 1
        click('#pathbar a[href="#tree"]')
        print("Homepage, filters, project pages, notes and cross-links passed")
        page.mouse.move(0, 0)
        frame()
        if preview:
            go("home")
            page.screenshot(path=docs / "preview.png")
            go("tree")
        assert page.locator(".course").count() == len(COURSES)
        verify_tree_clearance(page)
        verify_branch_motion(page)
        click(".readerLine a[href*=atlasfs]")
        page.mouse.move(0, 0)
        frame()
        assert page.locator("#routeTrail button").all_text_contents() == [
            "CS 1332",
            "Keyed lookups",
            "AtlasFS",
            "Linux",
        ]
        before = page.locator(".bead").count()
        click('#routeTrail button[data-center="p-atlasfs"]')
        page.locator(".treeView").press("Shift+ArrowRight")
        frame()
        assert page.locator(".bead").count() == before
        assert page.locator(
            ".glowHover[data-start=p-atlasfs][data-end=skill-linux]"
        ).count()
        click('#pathbar a[href="#tree"]')
        click("#mapReset")
        assert page.locator(".track").count() == len(PATHS)
        assert not page.locator("#plot").is_visible()
        click("#sources")
        assert page.locator("#references a").count() == len(
            {c["code"].split()[0] for c in COURSES.values()}
        )
        page.keyboard.press("Escape")
        for width, height in [
            (1440, 900),
            (1280, 720),
            (1024, 720),
            (390, 844),
            (320, 640),
        ]:
            page.set_viewport_size(dict(width=width, height=height))
            frame()
            assert page.locator("#road").evaluate(
                "el=>el.scrollWidth<=el.clientWidth+1"
            )
            assert page.evaluate("document.body.scrollWidth<=innerWidth")
            click("#mapFit")
            first = page.locator('.course[data-point="cs1332"]').element_handle()

            def positions():
                return page.locator(".garden .bead").evaluate_all(
                    "els=>Object.fromEntries(els.map(el=>[el.dataset.point,[el.style.left,el.style.top]]))"
                )

            roots = positions()
            click('.course[data-point="cs1332"]')
            assert first.evaluate("el=>el.isConnected")
            assert page.locator(".course").count() == len(COURSES)
            assert page.locator(".term").count() == len(COURSES["cs1332"]["topics"])
            assert not page.locator(".example").count()
            click('.term[data-point="cs1332-2"]')
            assert page.locator(".example").count() == len(COURSES["cs1332"]["topics"][1]["examples"])
            assert (
                page.locator(
                    '.wires g[data-start="cs1332-2"][data-end="p-atlasfs"]'
                ).count()
                == 1
            )
            click('.example[data-project="atlasfs"]')
            assert page.locator("#inspector").is_hidden()
            assert page.locator(".example.chosen").count() == 1
            click(".openNotes")
            assert page.locator("#projectNotes h3").inner_text() == "AtlasFS"
            click(".openNotes")
            held = positions()
            click('.tech[data-point="skill-linux"]')
            assert page.locator(".example.connected").count() == len(
                owners["skill-linux"]
            )
            assert (
                page.locator(
                    '.wires g[data-start="skill-linux"][data-end="p-relayipc"]'
                ).count()
                == 1
            )
            click('.example[data-project="relayipc"]')
            assert page.locator(".course.chosen").count() == 2
            assert page.locator(".tech.joint[data-point=skill-linux]").count() == 1
            assert page.locator(".garden .modelBranch").count() == 2
            assert page.locator(".modelStem").count() == 2
            assert (
                page.locator(
                    '.wires g[data-start="skill-linux"][data-end="p-relayipc"]'
                ).count()
                == 0
            )
            click('.term[data-point="cs2110-3"]')
            assert page.locator('.example.joint[data-project="atlasfs"]').count() == 1
            assert not page.locator(".sprouting").count()
            verify_tree_clearance(page)
            current = positions()
            assert all(current[k] == v for k, v in {**roots, **held}.items())
            assert page.locator("#mapDepth").get_attribute("aria-pressed") == "true"
            assert page.locator("#mapPan").is_visible()
            assert set(
                page.locator(".bead").evaluate_all("els=>els.map(el=>el.dataset.level)")
            ) == set("012345")
            click("#mapDepth")
            assert page.locator("#mapPan").is_hidden()
            flat = positions()
            assert current != flat
            click("#mapDepth")
            tilted = positions()
            assert current == tilted

            # The clicked node is the orbit center, even in Fit mode.
            def center(selector):
                r = page.locator(selector).bounding_box()
                return (r["x"] + r["width"] / 2, r["y"] + r["height"] / 2)

            pivot = '[data-point="cs2110-3"]'
            before = center(pivot)
            where = page.url
            # A drag over an actual model must turn every open model and
            # the map together. Buttons and sliders retain their own input.
            canvases = page.locator(".garden .modelBranch canvas")

            def renders():
                return canvases.evaluate_all("cs=>cs.map(c=>c.toDataURL())")

            pixels = renders()
            x, y = center('.modelBranch[data-model="atlasfs"] canvas')
            page.mouse.move(x, y)
            page.mouse.down()
            page.mouse.move(x + 70, y + 35, steps=4)
            frame()
            assert max(abs(a - b) for a, b in zip(before, center(pivot))) < 1
            page.mouse.up()
            frame()
            assert page.url == where and positions() != tilted
            assert len(pixels) == 2 and all(a != b for a, b in zip(pixels, renders()))
            assert max(abs(a - b) for a, b in zip(before, center(pivot))) < 1
            verify_tree_clearance(page)
            click("#mapFit")
            assert page.locator(".bead").evaluate_all("""nodes=>nodes.every(node=>{
              const r=node.getBoundingClientRect()
              return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest(".bead")===node
            })""")
            click("#mapDepth")
            assert flat == positions()
            click("#mapDepth")
            click("#mapReset")
            assert current == positions()
            assert page.locator(".term").count() == sum(
                len(COURSES[k]["topics"]) for k in ("cs1332", "cs2110")
            )
            assert first.evaluate("el=>el.isConnected")
            assert page.locator(".treeView").evaluate(
                "el=>getComputedStyle(el).overflow==='clip' && !el.scrollLeft && !el.scrollTop"
            )
            click('.course[data-point="math1554"]')
            assert page.locator(".course.chosen").count() == 3
            click('.course[data-point="cs2110"]')
            assert page.locator(".course.chosen").count() == 2
            assert page.locator(".course.chosen[data-point=cs1332]").count()
            click("#back")
            assert page.locator(".course.chosen").count() == 3
            page.reload(wait_until="load", timeout=45000)
            page.locator(".term").first.wait_for()
            assert page.locator(".course.chosen").count() == 3
            click('#pathbar a[href="#tree"]')
            assert page.locator(".constellation").is_visible()
            assert not page.locator(".course.chosen").count()
        print(
            "Simultaneous expansion, deduplication, independent collapse, history and reload passed"
        )
        page.set_viewport_size(dict(width=1440, height=900))
        frame()
        click("#mapFit")

        def matrix():
            return page.locator(".garden").evaluate(
                "el=>{const m=new DOMMatrix(getComputedStyle(el).transform);return [m.a,m.e,m.f]}"
            )

        start = matrix()
        box = page.locator('.course[data-point="cs1332"]').bounding_box()
        px, py = box["x"] + box["width"] / 2, box["y"] + box["height"] / 2
        page.keyboard.down("Shift")
        page.mouse.move(px, py)
        page.mouse.down()
        page.mouse.move(px + 110, py + 112, steps=7)
        page.mouse.up()
        page.keyboard.up("Shift")
        frame()
        moved = matrix()
        assert abs(moved[1] - start[1] - 110) < 1 and abs(moved[2] - start[2] - 112) < 1
        assert not page.locator(".term").count()
        page.mouse.wheel(0, -140)
        page.wait_for_function(
            "k=>new DOMMatrix(getComputedStyle(document.querySelector('.garden')).transform).a > k",
            arg=moved[0],
        )
        zoomed = matrix()
        box = page.locator('.course[data-point="cs1332"]').bounding_box()
        assert abs(box["x"] + box["width"] / 2 - px - 110) < 2
        assert abs(box["y"] + box["height"] / 2 - py - 112) < 2
        click('.course[data-point="cs1332"]')
        assert matrix() == zoomed
        click("#mapBranch")
        assert matrix()[0] > zoomed[0]
        click("#mapMinus")
        assert matrix()[0] < 1.55
        page.locator(".treeView").focus()
        old = matrix()
        page.keyboard.press("ArrowRight")
        assert abs(matrix()[1] - old[1] + 72) < 0.01
        page.keyboard.press("0")
        assert matrix()[0] < old[0]
        click('#pathbar a[href="#tree"]')
        print(
            "Tree pan, drag protection, pointer-anchored zoom, focus, keyboard and fixed coordinates passed"
        )
        reached = set()
        for id, c in COURSES.items():
            go(id)
            assert page.locator(".term").count() == len(c["topics"])
            assert page.locator(".example").count() == 0
            go(id + "?topics=" + ",".join(t["id"] for t in c["topics"]))
            assert set(
                page.locator(".example").evaluate_all(
                    "as=>as.map(a=>a.dataset.project)"
                )
            ) == set(c["examples"])
            for key in c["examples"]:
                go(id + "?project=" + key)
                assert (
                    page.locator("#projectNotes h3").inner_text() == ITEMS[key]["title"]
                )
                assert page.locator("#inspector").is_hidden()
                assert set(
                    page.locator(".tech").evaluate_all("as=>as.map(a=>a.dataset.point)")
                ) == {skill_id(name) for name in ITEMS[key]["skills"]}
                if key != "club" and not ITEMS[key].get("auto"):
                    assert (
                        page.locator(
                            ".garden .modelBranch .liveDemo:visible"
                        ).get_attribute("data-demo-id")
                        == key
                    )
                reached.add(key)
        assert reached == set(ITEMS)
        go("tree")
        page.keyboard.press("/")
        page.keyboard.type("CS 2051")
        page.keyboard.press("Enter")
        frame()
        assert page.locator(".course.chosen small").text_content() == "CS 2051"
        click('#pathbar a[href="#network"]')
        print(
            len(COURSES),
            "courses with all their inline projects, skills, sources and course search passed",
        )
        verify_graph()
        assert page.locator(".node.project").count() == len(ITEMS)
        assert page.locator(".node.field").count() == len(BRANCHES)
        assert page.locator("a.resume").get_attribute("href") == PDF or url.startswith(
            "file:"
        )

        page.mouse.move(2, 2)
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
        click('.node.field[href="#physics"]')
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
                assert page.locator("#inspector .tags a").count() == len(item["skills"])
                assert page.locator("#inspector .related a").count() == len(
                    related(slug)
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
        go("network")
        click(node("qscope"))
        click(".tags a")
        assert page.locator("#detailTitle").inner_text() == "Qiskit"
        assert graph_keys() >= set(["qscope", "skill-qiskit"])
        click("#all")
        page.keyboard.press("/")
        page.keyboard.type("linux")
        assert page.locator("tbody tr").count() >= 3
        page.keyboard.press("Enter")
        frame()
        assert graph_keys() == owners["skill-linux"] | {"skill-linux"}
        page.keyboard.press("/")
        page.keyboard.type("Qiskit")
        click(".matches a")
        assert page.locator("#detailTitle").inner_text() == "Qiskit"
        page.locator("#find").fill("nonsense query")
        click("#clearSearch")
        assert page.locator("tbody tr").count() == len(ITEMS)
        page.select_option("#field", "tools")
        assert page.locator("tbody tr").count() == len(BRANCHES[3]["items"])
        page.select_option("#order", "title")
        assert page.locator('#listing .fielditem[href="#central"]').count() == 1
        click('a.nav[href="#skill-index"]')
        assert page.locator(".allSkills tbody tr").count() == len(owners)
        click('.allSkills .fielditem[href="#skill-python"]')
        assert page.locator("#detailTitle").inner_text() == "Python"
        for slug, projects in owners.items():
            go(slug)
            assert (
                set(
                    page.locator("#inspector .file").evaluate_all(
                        "ns=>ns.map(n=>n.hash.slice(1))"
                    )
                )
                == projects
            )
            keys = graph_keys()
            assert projects | {slug} <= keys, slug
            assert all(pair(slug, i) in graph_edges() for i in projects), slug
            if len(projects) > 1:
                assert keys == projects | {slug}
        print("All", len(owners), "skills and their project lists match the catalog")
        go("network")
        page.mouse.move(2, 2)
        frame()
        for key in [
            "qscope",
            "skill-python",
            "skill-simulation",
            "systems",
            "skill-qiskit",
        ]:
            page.locator(node(key)).hover()
            frame()
            lit = set(
                page.locator("a.lit").evaluate_all("as=>as.map(a=>a.dataset.key)")
            )
            assert lit == {v for e in expected if key in e for v in e}, key
            assert page.locator("line.lit").count() == len(lit) - 1
            page.mouse.move(2, 2)
            frame()
        click(node("qscope"))
        click(node("skill-python"))
        click(node("ibm"))
        detail("ibm")
        click(node("skill-retrieval"))
        click(node("lens"))
        detail("lens")
        click("#back")
        assert page.locator("#detailTitle").inner_text() == "Retrieval"
        click("#all")
        go("network")
        for field in BRANCHES:
            click(node(field["id"]))
            assert page.locator(".file").count() == len(field["items"])
            assert {p["id"] for p in field["items"]} < graph_keys()
            click(".close")
            go("network")
        click("#skills")
        assert not graph_keys() & set(owners)
        click("#related")
        assert len(graph_edges()) == len(ITEMS)
        click("#skills")
        click("#related")
        verify_graph()
        print(
            "Hover, cross-field paths, search, visibility controls and navigation passed"
        )
        assert page.locator("#orbit").get_attribute("aria-pressed") == "true"
        angled = signature()
        click("#orbit")
        initial = signature()
        assert initial != angled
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

        def drag(x, y):
            page.mouse.move(x, y)
            page.mouse.down()
            page.mouse.move(x + 49, y + 33, steps=5)
            page.mouse.up()
            frame()

        box = page.locator(node("qscope")).bounding_box()
        drag(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
        assert sum(a != b for a, b in zip(initial, signature())) == 1
        assert graph_keys() == nodes
        click("#reset")
        box = page.locator("#plot").bounding_box()
        drag(box["x"] + 7, box["y"] + 7)
        assert signature() != initial
        click("#reset")
        page.mouse.move(box["x"] + 8, box["y"] + 8)
        page.mouse.wheel(0, -200)
        page.wait_for_timeout(100)
        assert signature() != initial
        click("#reset")
        click("#orbit")
        rotated = signature()
        assert rotated == angled
        drag(box["x"] + 8, box["y"] + 8)
        assert signature() != rotated
        click("#orbit")
        assert signature() == initial
        click("#expand")
        assert page.locator(".max").count() == 1
        page.keyboard.press("Escape")
        assert page.locator(".max").count() == 0
        assert not errors, errors
        print("Node drag, pan, wheel, fit, 3D rotation and keyboard passed")

        if not url.startswith("file:"):
            text = b.new_page(java_script_enabled=False)
            text.goto(url, wait_until="load", timeout=40000)
            assert text.locator("main article").count() == len(ITEMS)
            assert text.locator("main article").first.is_visible()
            assert text.locator("main p[id^='skill-']").count() == len(owners)
            assert text.locator("#skill-python a").count() == len(
                owners["skill-python"]
            )
            print("No-script portfolio and skill links passed")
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
