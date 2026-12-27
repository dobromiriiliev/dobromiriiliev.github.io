"""Check the portfolio's editable Figma downloads and all browser flow targets against the design screens."""
from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
import json
from shutil import which
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1] / 'docs'
def links(nodes):
    for node in nodes:
        if node.get('target'):
            yield node['target']
        yield from links(node.get('nodes',[]))

def check(base):
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=which('chromium') or which('google-chrome'))
        page=b.new_page(reduced_motion='reduce')
        errors=[]
        page.on("pageerror",lambda err:errors.append(str(err)))
        page.on("response",lambda r:errors.append(r.url) if r.status>=400 else None)
        page.set_default_timeout(7500)
        for slug,n,count in [('soundings-math',15,50),('dobi-atlas',23,81)]:
            root=base+'design/'
            data=json.loads((ROOT/'design'/'prototypes'/(slug+'.json')).read_text())
            screens=data['screens']
            ids={s['id'] for s in screens}
            assert len(ids)==n
            page.goto(root)
            assert page.locator('.cardMenu .start[href="'+slug+'/"]').count()==1
            for path in (slug+'/','prototypes/'+slug+'/'):
                page.goto(root+path)
                urls=page.locator('a[download]').evaluate_all("els=>els.map(a=>a.href)")
                assert root+'prototypes/files/'+slug+'.fig' in urls
                with page.expect_download(timeout=20000) as pending:
                    page.locator('a[download][href$="'+slug+'.fig"]').first.click()
                file=pending.value
                assert file.suggested_filename==slug+'.fig' and not file.failure()
                assert file.path().read_bytes()==(ROOT/'design/prototypes/files'/(slug+'.fig')).read_bytes()
            page.wait_for_selector('.layer')
            page.locator('#hotspots').click()
            assert page.locator('#stage.hints').count()==1
            page.locator('#hotspots').click()
            assert page.locator('#scene option').count()==n
            num=0
            for s in screens:
                for width in [320,390,760,1240]:
                    page.set_viewport_size({'width':width,'height':840})
                    page.select_option('#scene',s['id'])
                    page.wait_for_function("s=>document.getElementById('stage').getAttribute('aria-label').endsWith(s)",arg=s['name'])
                    page.evaluate('document.fonts.ready')
                    page.evaluate('Promise.all([...document.images].map(i=>i.decode()))')
                    assert page.evaluate("Array.from(document.querySelectorAll('#stage button')).every(n=>n.getBoundingClientRect().height>=44)")
                    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"),(width,s['name'])
                    assert not page.evaluate("[...document.querySelectorAll('.layer.text')].filter(n=>n.scrollHeight>n.clientHeight+1||n.scrollWidth>n.clientWidth+1).map(n=>n.textContent)"),s['name']
                    # Enlarging the document text previously clipped a vector equation.
                    assert page.evaluate("""() => {
                        const root = document.documentElement;
                        root.style.fontSize = '200%';
                        try {
                            const stage = document.querySelector('#stage').getBoundingClientRect();
                            return root.scrollWidth <= innerWidth && Array.from(document.querySelectorAll('.layer')).every(el => {
                                const box = el.getBoundingClientRect();
                                return box.left >= stage.left - 1 && box.right <= stage.right + 1 &&
                                    el.scrollWidth <= el.clientWidth + 1 && el.scrollHeight <= el.clientHeight + 1;
                            });
                        } finally {root.style.removeProperty('font-size')}
                    }"""), (width,s['name'])
                for i,tgt in enumerate(links(s['nodes'])):
                    assert tgt in ids
                    page.select_option('#scene',s['id'])
                    page.wait_for_function("s=>document.getElementById('stage').getAttribute('aria-label').endsWith(s)",arg=s['name'])
                    button=page.locator('[data-to]').nth(i)
                    assert button.get_attribute('data-to')==tgt
                    if num%2:
                        button.press('Enter')
                    else:
                        button.click()
                    page.wait_for_function("id=>document.querySelector('#scene').value===id",arg=tgt)
                    num+=1
            assert num==count
            if slug=='dobi-atlas':
                page.set_viewport_size({'width':390,'height':844})
                page.select_option('#scene','review')
                for dest in ('correct','evidence','correct','evidence','done'):
                    page.locator('[data-to="'+dest+'"]').click()
                    page.wait_for_function("id=>document.querySelector('#scene').value===id",arg=dest)
                assert page.locator('#stage').get_by_text("Review complete").is_visible()
                page.select_option('#scene','review')
                for dest in ('retry','spanHint','retry','missingHint','copyHint','retrySample','independenceHintSample','retrySample','copyHint','retrySample','correctSample','evidenceSample','done'):
                    page.locator('[data-to="'+dest+'"]').first.click()
                    page.wait_for_function("id=>document.querySelector('#scene').value===id",arg=dest)
                    if dest.startswith('retry'):
                        assert 'Try again' in page.locator('#stage').inner_text()
                    if dest=='evidenceSample':
                        assert 'Page 7' in page.locator('#stage').inner_text()
            else:
                for route in (('ready','pinch','lost','reopen','finish','angle90'),
                              ('ready','pinch','lost','controller','finish','angle90'),
                              ('ready','controllerStart','controller','finish','angle90')):
                    page.select_option('#scene','angle0')
                    for dest in route:
                        page.locator('[data-to="'+dest+'"]').first.press('Enter')
                        page.wait_for_function("id=>document.querySelector('#scene').value===id",arg=dest)
                page.select_option('#scene','angle0')
                page.locator('[data-to=angle45]').press('Enter')
                page.wait_for_selector('.angle[aria-pressed=true]:focus')
                assert page.locator('.angle[aria-pressed=true]').inner_text()=='45°'
            page.locator('#reset').click()
            page.wait_for_function("id=>document.querySelector('#scene').value===id",arg=screens[0]['id'])
            print(slug,n,'screens,',num,'transitions passed',flush=True)
        b.close()
        assert not errors,errors

if __name__=='__main__':
    with ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(ROOT))) as server:
        Thread(target=server.serve_forever,daemon=True).start()
        try:
            check('http://127.0.0.1:%s/'%server.server_port)
        finally:
            server.shutdown()
