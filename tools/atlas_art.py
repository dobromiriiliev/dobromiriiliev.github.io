"""Render the profile link at 2× with the portfolio font. Run on artwork changes."""
from base64 import b64encode
from pathlib import Path
from playwright.sync_api import sync_playwright

ASSETS = Path(__file__).resolve().parents[1] / "docs" / "assets"
FONT = b64encode((ASSETS / "dm-sans.woff2").read_bytes()).decode()


def markup():
    # Axonometric projection of a unit basis, matching the third direction
    # in the public lesson. Keep labels horizontal at GitHub column widths.
    def point(x, y, z=0):
        return f"{747 + 84*x - 61*y},{176 - 26*x - 40*y - 96*z}"

    grid = []
    for n in range(-6, 10):
        t = n / 4
        grid += [f"M{point(-1.5,t)}L{point(2.25,t)}",
                 f"M{point(t,-1.5)}L{point(t,2.25)}"]
    o, u, v, w = (point(*p) for p in [(0,0), (1,0), (0,1), (0,0,1)])
    uv, uw, vw, top = (point(*p) for p in [(1,1), (1,0,1), (0,1,1), (1,1,1)])
    return f"""<!doctype html><style>
    @font-face{{font-family:DM;src:url(data:font/woff2;base64,{FONT})}}
    body{{margin:0;font:600 18px DM,sans-serif}}svg{{display:block}}
    </style>
    <svg width="960" height="256" viewBox="0 0 960 256" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <pattern id="points" width="20" height="20" patternUnits="userSpaceOnUse">
          <circle cx="10" cy="10" r="1" fill="#406184" opacity=".55"/>
        </pattern>
        <linearGradient id="shade">
          <stop stop-color="#081b30"/><stop offset="1" stop-color="#081b30" stop-opacity="0"/>
        </linearGradient>
      </defs>
      <rect width="960" height="256" fill="#081b30"/>
      <rect width="960" height="256" fill="url(#points)"/>
      <path d="{' '.join(grid)}" fill="none" stroke="#2b4b68"/>
      <rect x="490" width="210" height="256" fill="url(#shade)"/>
      <rect width="305" height="256" fill="#fbf6e7"/>
      <path d="M0 0h305v6H0Z" fill="#ffcb61"/>
      <g fill="#102942">
        <text x="28" y="55" style="font:700 14px monospace;letter-spacing:2px" fill="#375a72">CHROME EXTENSION</text>
        <text x="26" y="119" style="font:800 49px DM;letter-spacing:-2px">Dobi Atlas</text>
        <text x="28" y="155" style="font:22px Georgia,serif">A study map for Canvas</text>
        <path d="M28 181H274" stroke="#adbabe"/>
        <text x="28" y="220" fill="#085771">Try the 3D lesson</text>
        <path d="M192 213h23m-8-8 8 8-8 8" fill="none" stroke="#085771" stroke-width="2.5"/>
      </g>
      <g fill="none" stroke-linecap="round">
        <path d="M368 131C422 131 439 209 506 209H614" stroke="#507194" stroke-width="2"/>
        <path d="M305 131H368C425 131 434 78 495 78" stroke="#6de7db" stroke-width="3"/>
        <path d="M495 78C608 78 579 176 683 176H747" stroke="#ffcd66" stroke-width="3"/>
        <circle cx="367" cy="131" r="13" fill="#0e2b47" stroke="#81cfff" stroke-width="3"/>
        <circle cx="495" cy="78" r="9" fill="#6de7db"/>
        <circle cx="506" cy="209" r="7" fill="#7693b0"/>
      </g>
      <text x="331" y="104" fill="#9ed8ff" font-size="17">MATH 1554</text>
      <text x="441" y="50" fill="#98f8e4" font-size="21">Span and basis</text>
      <text x="483" y="188" fill="#b4c8dc" font-size="16">Eigenvalues</text>
      <path d="M{o}L{v} {uv} {u}Z" fill="#40cbce" fill-opacity=".25" stroke="#4cead9"/>
      <path d="M{w}L{vw} {top} {uw}Z" fill="#ffd169" fill-opacity=".16" stroke="#ffdc90" stroke-width="1.7"/>
      <path d="M{u}L{uw}M{v}L{vw}M{uv}L{top}" stroke="#ffdc90" stroke-dasharray="4 4" stroke-width="1.6"/>
      <g stroke-width="4" fill="none" stroke-linejoin="round">
        <path d="M{o}L{u}m-14-3 14 3-10 10" stroke="#4cead9"/>
        <path d="M{o}L{v}m6 12-6-12 14 1" stroke="#b6aaff"/>
        <path d="M{o}L{w}m-7 12 7-12 7 12" stroke="#ffcd66"/>
      </g>
      <circle cx="747" cy="176" r="5" fill="white"/>
      <g font-size="22"><text x="844" y="156" fill="#4cead9">u</text>
      <text x="660" y="137" fill="#b6aaff">v</text>
      <text x="738" y="64" fill="#ffcd66">w</text></g>
      <text x="700" y="228" fill="#ffdc90" style="font:700 15px monospace;letter-spacing:1px">RANK 3 · BASIS</text>
    </svg>"""


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel="chrome")
        page = browser.new_page(viewport={"width": 960, "height": 256}, device_scale_factor=2)
        page.set_content(markup())
        page.evaluate("document.fonts.ready")
        page.screenshot(path=ASSETS / "atlas-profile.png")
        browser.close()
