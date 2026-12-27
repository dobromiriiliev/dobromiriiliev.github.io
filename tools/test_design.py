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
    page.evaluate("document.fonts.ready")
    assert page.evaluate("document.documentElement.scrollWidth") <= width, (width,page.url)
    assert page.evaluate("Array.from(document.images).every(i=>i.complete&&i.naturalWidth>0)")
    assert page.locator("main h1").count() == 1


def math(page):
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
        answer("return")
        assert page.locator("#demo-source[open]").count()
    answer("yes")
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
    choose('a[href="#demo-source"]')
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


def check(base):
    errors=[]
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=which("chromium") or which("google-chrome"))
        p=browser.new_page(reduced_motion="reduce")
        p.on("pageerror",lambda e:errors.append(str(e)))
        p.on("response",lambda r:errors.append(r.url) if r.status>=400 else None)
        p.set_default_timeout(5000)
        p.goto(base)
        assert p.locator(".studyCovers a").count()==2
        p.locator('.studyPair a[href="design/"]').click()
        for width in (320,375,768,900,1280,1440):
            p.set_viewport_size({"width":width,"height":850})
            p.goto(base+"design/")
            layout(p,width)
            p.locator(".covers a").first.click()
            layout(p,width)
            math(p)
            if width==1280:
                assert p.evaluate(STEREO)
            p.locator("a.next").click()
            layout(p,width)
            for key in (False,True):
                atlas(p,key)
            p.locator("a.next").click()
            assert p.url.endswith("/design/soundings-math/")
            print(f"Passed at {width}px",flush=True)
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
