"""Exercise both design case studies on a local build. Requires Chromium and Playwright."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread

from playwright.sync_api import sync_playwright


class Static(SimpleHTTPRequestHandler):
    def log_message(self,*args):
        pass


def layout(page, width):
    page.wait_for_load_state("load")
    page.evaluate("document.fonts.ready")
    page.evaluate("Promise.all(Array.from(document.images,i=>{i.loading='eager';return i.decode()}))")
    assert page.evaluate("document.documentElement.scrollWidth") <= width, (width,page.url)
    assert page.evaluate("Array.from(document.images).every(i=>i.complete&&i.naturalWidth>0)")
    assert page.locator("main h1").count() == 1


def math(page):
    page.wait_for_selector("#angle[aria-valuetext]")
    canvas = page.locator("#model")
    def pixels():
        page.evaluate("new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))")
        return canvas.evaluate("c=>c.toDataURL()")
    def plots():
        return page.locator(".plots strong").all_text_contents()
    initial = pixels()
    assert len(initial)>10000 and plots()==["Opens up","Opens down"]
    canvas.press("ArrowRight")
    assert pixels()!=initial and plots()==["Opens up","Opens down"]
    rotated=pixels()
    page.locator("#comparePlots").press("Enter")
    assert page.locator(".plots strong:visible").count()==1
    page.locator(".plotChoice button").last.click()
    assert page.locator(".plots strong:visible").inner_text()=="Opens down"
    page.locator("#comparePlots").click()
    assert pixels()==rotated and page.locator(".plots strong:visible").count()==2
    page.locator(".choose a").nth(1).click()
    page.locator("#trySketch").click()
    assert page.locator(".plotChoice button:focus").inner_text()=="Slice B"
    page.locator("[data-angle='45']").click()
    page.locator("#comparePlots").click()
    assert page.locator("#angle").input_value()=="45" and plots()==["Straight","Straight"]
    page.locator("[data-angle='0']").click()
    canvas.press("Home")
    assert pixels()==initial
    canvas.scroll_into_view_if_needed()
    box = canvas.bounding_box()
    x,y = [box[a]+box[b]/2 for a,b in (("x","width"),("y","height"))]
    page.mouse.move(x,y)
    page.mouse.down()
    page.mouse.move(x+45,y+21,steps=4)
    page.mouse.up()
    assert pixels()!=initial and plots()==["Opens up","Opens down"]
    page.locator("[data-angle='45']").click()
    assert plots()==["Straight","Straight"]
    assert page.locator("#aShape").get_attribute("d")==page.locator("#bShape").get_attribute("d")
    page.locator("#angle").press("ArrowRight")
    assert plots()==["Opens down","Opens up"]
    page.locator("[data-angle='90']").press("Enter")
    assert plots()==["Opens down","Opens up"] and page.locator("#angle").input_value()=="90"
    page.locator("#reset").press("Enter")
    assert pixels()==initial


def atlas(page, key):
    def choose(sel):
        el = page.locator(sel)
        if key:
            el.press("Enter")
        else:
            el.click()
    def answer(action):
        choose(f"[data-do={action}]")
    choose("#demo-source summary")
    page.wait_for_function("document.querySelector('#demo-source').open")
    for node in ("span","independence"):
        choose(f"[data-node={node}]")
        assert page.locator("#lesson p").inner_text()
        diagram = page.locator(".vectorHelp")
        assert diagram.is_visible() and ("(0, 1)" in diagram.inner_text() if node=="span" else "2 ×" in diagram.inner_text())
        diagram.locator("img").evaluate("i=>i.decode()")
        assert diagram.evaluate("d=>d.scrollWidth<=d.clientWidth")
        answer("return")
        assert page.locator("#demo-source[open]").count()
    answer("yes")
    answer("help")
    assert "(0, 1)" in page.locator(".vectorHelp").inner_text()
    answer("return")
    assert "Try again" in page.locator(".feedback").inner_text()
    if key:
        page.keyboard.press("Tab")
        page.keyboard.press("Tab")
        assert page.locator("[data-do=no]:focus").count()
        page.keyboard.press("Enter")
    else:
        answer("no")
    assert "Correct" in page.locator(".feedback.right").inner_text()
    answer("finish")
    assert page.locator("#count").inner_text()=="Review complete"
    answer("again")
    assert page.locator("#count").inner_text()=="1 review due"
    choose('a[href="#demo-source"]:not([data-try])')
    assert page.locator("#demo-source[open] summary:focus").count()
    choose("#restart")
    assert not page.locator("#demo-source[open]").count()


# Render two synthetic views into a WebGL buffer. No headset session or user data.
STEREO = """async () => {
    const {renderer,place,nextAngle} = await import('/design/xr.js');
    const {Matrix4} = await import('/assets/three.core.min.js');
    const c=document.createElement('canvas');
    c.width=480;c.height=240;
    const gl=c.getContext('webgl');
    const scene=renderer(gl);
    const camera=new Matrix4().identity().elements;
    const projectionMatrix=new Matrix4().makePerspective(-.09,.09,.09,-.09,.1,10).elements;
    const views=[0,1].map(i=>({i,projectionMatrix,transform:{inverse:{
        matrix:new Matrix4().makeTranslation(i?.032:-.032,0,0).elements}}}));
    const layer={framebuffer:null,getViewport:eye=>({x:eye.i*240,y:0,width:240,height:240})};
    const frames=[];
    let angle=0;
    for(let n=0;n<3;n++){
        scene.draw({views},layer,angle,place(camera));
        const sums=views.map(eye=>{
            const a=new Uint8Array(240*240*4);
            gl.readPixels(eye.i*240,0,240,240,gl.RGBA,gl.UNSIGNED_BYTE,a);
            let red=0,yellow=0,total=0;
            for(let i=0;i<a.length;i+=4){
                if(a[i]>220 && a[i+2]<140) {
                    if(a[i+1]<150)red++; else yellow++;
                    total+=i;
                }
            }
            if(red<10 || yellow<10)throw Error('Missing section');
            return total;
        });
        if(sums[0]===sums[1])throw Error('Expected two camera views');
        frames.push(sums[0]);
        angle=nextAngle(angle);
    }
    scene.dispose();
    return new Set(frames).size===3 && angle===0 && gl.getError()===0;
}"""


def history(page,width):
    page.locator('.opening a[href="#iterations"]').click()
    tabs = page.locator(".choose a")
    assert tabs.count()==3 and page.locator(".version:visible").count()==1
    tabs.first.press("ArrowRight")
    assert page.locator("#frame-2").is_visible()
    page.locator("#frame-2 .enlarge").click()
    assert page.locator(".viewer[open]").count()
    page.keyboard.press("Escape")
    tabs.last.click()
    assert page.locator("#frame-3").is_visible()
    layout(page,width)
    page.locator("#layoutMore > summary").click()
    page.locator(".phones a").last.click()
    page.locator(".viewer button").click()
    assert not page.locator(".viewer[open]").count()
    tabs.first.click()
    page.evaluate("window.scrollTo(0,0)")


def interactions(page):
    page.locator("[data-do=yes]").click()
    page.locator(".handout").press("Enter")
    assert "Link only" in page.locator("#demo-source[open] summary").inner_text()
    page.locator("[data-source=copy]").click()
    assert "Try again" in page.locator(".feedback").inner_text()
    page.locator("[data-do=no]").press("Enter")
    assert "p. 7" in page.locator(".passage").inner_text() and page.locator(".feedback.right").is_visible()
    page.locator("#restart").click()
    page.locator("#citations summary").press("Enter")
    sample=page.locator("#sampleCites")
    for combined in (False, True, False):
        page.locator("#compact").set_checked(combined)
        assert sample.locator("q").all_text_contents()==["Two parallel vectors span a line."]*(1 if combined else 2)
        assert sample.locator("strong").all_text_contents()==["Sample handout · p. 7","Review sheet · § 2"]
        assert "External PDF" not in sample.inner_text() and page.locator("#citations .unread").is_visible()
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    page.locator("#citations summary").click()
    page.locator(".community a[data-try=missing]").click()
    assert "Link only" in page.locator(".passage").inner_text()
    assert "Link only" in page.locator("#demo-source summary").inner_text()
    page.locator("[data-source=copy]").press("Enter")
    assert "p. 7" in page.locator(".passage").inner_text()
    page.locator("[data-node=span]").click()
    page.locator("[data-do=return]").click()
    assert "p. 7" in page.locator("#demo-source[open] .passage").inner_text()
    assert "Page 7" in page.locator("#demo-source summary").inner_text()
    page.locator("[data-source=notes]").click()
    assert "§ 3.2" in page.locator(".passage").inner_text()
    page.locator("#restart").click()


GESTURES = """async()=>{
  const {pinchTracker,sampleHands}=await import('/design/xr.js?v=9');
  const sequence=[17,36,24,18,17,20,16,34,35,17,NaN,15,42,17];
  const {feedbackState}=await import('/design/feedback.js');
  const state=feedbackState();
  if([state(0,[{mm:39,armed:true}],false),state(100,[{mm:10}],true),state(780,[{mm:10}],false),state(850,[],false),state(880,[{mm:10}],false),state(920,[],false,true)].join()!=="ready,cut,open,lost,open,controller")return false;
  const track=pinchTracker();
  const steps=sequence.map(v=>track("L",v));
  const input={hand:new Map([["thumb-tip",1],["index-finger-tip",2]])};
  const sample=sequence.map(mm=>sampleHands([input,{}],{getJointPose:joint=>
    Number.isFinite(mm)?{transform:{position:{x:joint===1?0:mm/1000,y:0,z:0}}}:null
  },null,track));
  return [steps,sample].every(set=>set.map((s,i)=>s?i:-1).filter(i=>i>=0).join()==="3,9,13");
}"""


def check_replay(page,width):
    page.locator("#gestureStudy > summary").click()
    page.wait_for_selector("#release[aria-valuetext]")
    def numbers(expected):
        assert [page.locator(s).inner_text() for s in ("#single","#double")]==expected
    numbers(["4 cuts","2 cuts"])
    page.locator("[data-trace=short]").click()
    numbers(["2 cuts","1 cut"])
    page.locator("#release").press("Home")
    numbers(["2 cuts","2 cuts"])
    page.locator("[data-trace=rebound]").click()
    numbers(["3 cuts","3 cuts"])
    page.locator("#release").press("End")
    for _ in range(11):
        page.locator("#release").press("ArrowLeft")
    numbers(["3 cuts","2 cuts"])
    page.locator("[data-mm='29']").click()
    numbers(["3 cuts","3 cuts"])
    page.locator("[data-mm='35']").click()
    numbers(["3 cuts","2 cuts"])
    page.locator("[data-status=lost]").click()
    preview=page.locator("#stereoPreview")
    assert preview.is_visible() and "45 degrees" in preview.get_attribute("aria-label")
    page.locator("#lean").press("End")
    assert "32 cm right" in preview.get_attribute("aria-label")
    before=preview.evaluate("c=>c.toDataURL()")
    page.locator("[data-anchor=head]").click()
    assert before!=preview.evaluate("c=>c.toDataURL()")
    page.locator("[data-anchor=model]").press("Enter")
    assert before==preview.evaluate("c=>c.toDataURL()")
    assert "Tracking lost" in page.locator("#feedback").get_attribute("aria-label")
    page.locator("[data-trace=steady]").click()
    numbers(["2 cuts","2 cuts"])
    page.locator("#original").click()
    numbers(["4 cuts","2 cuts"])
    assert page.locator("#release").input_value()=="35"
    if width==390:
        page.locator("#replay").click()
        page.wait_for_function("document.querySelector('#replay').textContent==='Replay'")
        numbers(["4 cuts","2 cuts"])
        page.locator("#replay").click()
        page.locator("[data-trace=short]").click()
        numbers(["2 cuts","1 cut"])
        page.locator("#original").click()
    assert page.evaluate("document.documentElement.scrollWidth")<=width

def check(base):
    errors=[]
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=which("chromium") or which("google-chrome"))
        p=browser.new_page(reduced_motion="reduce")
        p.on("pageerror",lambda e:errors.append(str(e)))
        p.on("response",lambda r:errors.append(r.url) if r.status>=400 else None)
        p.set_default_timeout(15000)
        p.goto(base)
        assert p.locator(".studyCovers a").count()==2
        p.locator('.studyPair a[href="design/"]').click()
        for width in (320,375,390,768,900,1280,1440):
            p.set_viewport_size({"width":width,"height":844})
            p.goto(base+"design/")
            layout(p,width)
            p.locator("#threshold").press("ArrowRight")
            assert p.locator("#minimum").inner_text()=="85"
            assert "No rows filtered" in p.locator("#sampleResult").inner_text()
            p.locator("#testRun").press("Enter")
            assert "86, 94" in p.locator("#sampleResult").inner_text()
            p.locator("#threshold").press("End")
            p.locator("#testRun").click()
            assert "No scores" in p.locator("#sampleResult").inner_text()
            p.locator("#resetRun").click()
            assert p.locator("#minimum").inner_text()=="80"
            p.locator(".covers a").first.click()
            layout(p,width)
            if width==390:
                assert round(p.locator(".plots").evaluate("e=>e.getBoundingClientRect().bottom"))==677
            history(p,width)
            math(p)
            check_replay(p,width)
            if width==1280:
                assert p.evaluate(STEREO)
                assert p.evaluate(GESTURES)
                counts = p.evaluate("""() => {
                  const input=document.querySelector('#release');
                  return Array.from({length:28},(_,n)=>{
                    input.value=19+n;
                    input.dispatchEvent(new Event('input'));
                    return Array.from(document.querySelectorAll('.counts span'),s=>parseInt(s.textContent))
                  })
                }""")
                for r,row in enumerate(counts,19):
                    assert row==[4 if r<=20 else 2 if r<=42 else 1, 2 if r<=29 else 1, 2, 3 if r<=32 else 2 if r<=42 else 1], (r,row)
                p.locator('#original').click()
                p.locator("#recording > summary").click()
                p.locator("video").evaluate("v=>v.play()")
                p.wait_for_function("document.querySelector('video').currentTime>0")
                assert p.locator("video").evaluate("v=>{v.pause();return Math.round(v.duration)}")==12
            p.locator("a.next").click()
            layout(p,width)
            if width==390:
                assert round(p.locator(".answers").evaluate("e=>e.getBoundingClientRect().bottom"))==722
            history(p,width)
            interactions(p)
            for key in (False,True):
                atlas(p,key)
            p.locator("a.next").click()
            assert p.url.endswith("/design/soundings-math/")
            p.goto(base+"design/patterns/")
            layout(p,width)
            p.locator("[data-angle='45']").click()
            assert p.locator("#aText").inner_text()=="Straight"
            p.locator("[data-note='1']").click()
            assert "Link only" in p.locator(".excerpt").inner_text()
            if width==390:
                for path in ("soundings-math","dobi-atlas"):
                    p.goto(base+"design/"+path+"/?task=1")
                    assert not p.locator(".gallery").is_visible()
                    assert p.locator(".device").is_visible()
                    assert not p.locator("#comparePlots").is_visible()
            print(f"Passed at {width}px",flush=True)
        p.goto(base+"design/soundings-math/?task=1&plots=single")
        assert p.locator('.plots strong:visible').count()==1
        p.locator('.plotChoice button').last.click()
        assert p.locator('.plots strong:visible').inner_text()=='Opens down'
        p.locator('[data-angle="45"]').click()
        assert p.locator('.plots strong:visible').inner_text()=='Straight'
        p.locator('#reset').click()
        assert p.locator('.plots strong:visible').inner_text()=='Opens up'
        assert not errors,errors
        browser.close()


if __name__=="__main__":
    docs=Path(__file__).resolve().parents[1]/"docs"
    with ThreadingHTTPServer(("127.0.0.1",0),partial(Static,directory=str(docs))) as httpd:
        Thread(target=httpd.serve_forever,daemon=True).start()
        try:
            check(f"http://127.0.0.1:{httpd.server_port}/")
        finally:
            httpd.shutdown()
