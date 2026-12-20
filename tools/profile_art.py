"""Export a compact GitHub header from the three public Soundings Math scenes."""

import base64
from pathlib import Path

from playwright.sync_api import sync_playwright

ASSETS = Path(__file__).resolve().parents[1] / "docs" / "assets"
PLATE = """<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Soundings Math</title>
<style>
body {
  margin: 0;
  display: grid;
  height: 100vh;
  grid-template-columns: repeat(3, 1fr);
  align-items: center;
  justify-items: center;
  padding: 0 4%;
  background:
    linear-gradient(#88caff10 1px, transparent 1px) center / 22px 22px,
    linear-gradient(90deg, #88caff10 1px, transparent 1px) center / 22px 22px,
    radial-gradient(ellipse at 50% 115%, #123456, #0a1b32 76%);
}
figure {
  margin: 0;
  position: relative;
  width: 100%;
  height: 100%;
}
img {
  position: absolute;
  height: 112%;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
}
</style>
</head>
<body>
<figure><img alt="Saddle surface" src="saddle.webp"></figure>
<figure><img alt="Interfering waves" src="waves.webp"></figure>
<figure><img alt="Möbius strip" src="mobius.webp"></figure>
</body>
</html>"""


def render():
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel="chrome", headless=True)
        page = browser.new_page(
            viewport={"width": 880, "height": 158}, device_scale_factor=2
        )
        # Inline the same transparent scene exports used in the published demos.
        content = PLATE
        for name in ("saddle", "waves", "mobius"):
            image = (ASSETS / f"{name}.webp").read_bytes()
            content = content.replace(
                f"{name}.webp",
                "data:image/webp;base64," + base64.b64encode(image).decode(),
            )
        page.set_content(content)
        page.evaluate("Promise.all([...document.images].map(image=>image.decode()))")
        page.screenshot(path=ASSETS / "soundings-profile.png")
        browser.close()


if __name__ == "__main__":
    render()
