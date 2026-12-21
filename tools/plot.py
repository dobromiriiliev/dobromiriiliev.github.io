"""Render a small wireframe height field for the header. No script or motion."""
from math import exp, sin, cos
from pathlib import Path


def draw():
    def point(x, y):
        z = 95 * exp(-((x+.34)**2 * 5 + (y-.09)**2 * 4))
        z += 66 * exp(-((x-.66)**2 * 7 + (y+.28)**2 * 6))
        z += 14 * sin(4*x+2*y) * cos(3*y-x)
        return f"{212+124*x+67*y:.1f},{110+16*x-34*y-z:.1f}"

    out = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 424 180">',
           '<g fill="none" stroke-linejoin="round">']
    for t in range(1, 22):
        x = t * 20
        out.append(f'<path stroke="#1f415c" d="M{x} 0v180"/>')
    for t in range(1, 9):
        out.append(f'<path stroke="#1f415c" d="M0 {t*20}h424"/>')
    for k in range(26, -1, -1):
        y = k/13 - 1
        color = "#ffd070" if k == 13 else "#5be0d1" if k < 17 else "#599dc3"
        weight = 2 if k == 13 else 1
        row = [point(i/20-1,y) for i in range(41)]
        if k < 26:
            back = [point(i/20-1,y+1/13) for i in range(40,-1,-1)]
            out.append('<path fill="#102942" d="M'+" ".join(row+back)+'Z"/>')
            out.append('<path stroke="#377794" stroke-width=".8" d="' +
                       "".join(f"M{a}L{b}" for a,b in zip(row[::2],back[::-2][::2]))+'"/>')
        out.append(f'<path stroke="{color}" stroke-width="{weight}" d="M'+" ".join(row)+'"/>')
    return "\n".join(out+["</g></svg>"])+"\n"


if __name__ == "__main__":
    (Path(__file__).resolve().parents[1] / "docs/assets/field.svg").write_text(draw())
