#!/usr/bin/env python3
"""Generate the Play Store and App Store artwork as flat SVG (and PNG exports).

    python3 scripts/store-assets/build.py            # writes docs/store/{play,app-store}/
    python3 scripts/store-assets/build.py --no-png   # SVG only

PNGs are rendered with headless Chrome and flattened to RGB (App Store images must have no alpha).
Fonts: Helvetica Neue / Arial, so the output looks the same on any machine.
"""
import base64, os, subprocess, sys, tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "docs" / "store"
BANNERS = ROOT / "app" / "public" / "banners"
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
FONT = "'Helvetica Neue', Helvetica, Arial, sans-serif"

INK = "#0F1016"
SURFACE = "#171821"
SURFACE2 = "#20212D"
VIOLET = "#6C47FF"
GOLD = "#E7C46A"
TEXT = "#F3F1EA"
MUTED = "#9A9BB0"


def logo() -> str:
    data = (ROOT / "app-icon.svg").read_bytes()
    return "data:image/svg+xml;base64," + base64.b64encode(data).decode()


def banner(name: str) -> str:
    data = (BANNERS / f"{name}.svg").read_bytes()
    return "data:image/svg+xml;base64," + base64.b64encode(data).decode()


def svg(w: int, h: int, body: str) -> str:
    return (f'<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" '
            f'viewBox="0 0 {w} {h}" width="{w}" height="{h}">{body}</svg>\n')


def text(x, y, s, size, fill=TEXT, weight=800, anchor="start", extra=""):
    return (f'<text x="{x}" y="{y}" font-family="{FONT}" font-size="{size}" font-weight="{weight}" '
            f'fill="{fill}" text-anchor="{anchor}" {extra}>{s}</text>')


def rect(x, y, w, h, r=0, fill="#000", extra=""):
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{fill}" {extra}/>'


def circle(cx, cy, r, fill="none", stroke="none", sw=0):
    return f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"/>'


# ---------------------------------------------------------------- feature graphic
def feature() -> str:
    w, h = 1024, 500
    body = ('<defs><radialGradient id="fg-bg" cx="25%" cy="35%" r="90%">'
            '<stop offset="0" stop-color="#350892"/><stop offset="0.55" stop-color="#14065B"/>'
            '<stop offset="1" stop-color="#05053A"/></radialGradient></defs>')
    body += rect(0, 0, w, h, 0, "url(#fg-bg)")
    body += f'<image href="{logo()}" x="60" y="50" width="230" height="230"/>'
    body += text(80, 350, "Nukkad Arcade", 68, TEXT)
    body += text(82, 400, "The Indian Arcade Game", 34, MUTED, 600)
    body += rect(82, 432, 250, 8, 4, GOLD)
    tiles = [("eentfall", 650, 50, -6), ("carrom", 740, 190, 4), ("brick-breaker", 650, 310, 3)]
    for name, x, y, rot in tiles:
        shadow = rect(x, y + 6, 270, 169, 22, "#000", 'opacity="0.35"')
        body += (f'<g transform="rotate({rot} {x + 135} {y + 85})">'
                 f'<clipPath id="c-{name}"><rect x="{x}" y="{y}" width="270" height="169" rx="22"/></clipPath>'
                 f'{shadow}'
                 f'<image href="{banner(name)}" x="{x}" y="{y}" width="270" height="169" '
                 f'preserveAspectRatio="xMidYMid slice" clip-path="url(#c-{name})"/></g>')
    return svg(w, h, body)


# ---------------------------------------------------------------- phone mock screens (390 x 844 design space)
def top_bar(title=""):
    return rect(0, 0, 390, 844, 0, INK) + text(24, 64, title, 22, TEXT)


def screen_home() -> str:
    b = rect(0, 0, 390, 844, 0, INK)
    b += circle(46, 78, 20, VIOLET) + text(76, 84, "Player", 17, TEXT, 700)
    b += text(24, 142, "GOOD EVENING", 11, MUTED, 700, extra='letter-spacing="1.5"')
    b += text(24, 178, "Ready to play", 30, TEXT)
    b += rect(24, 200, 342, 74, 18, "#3A3226")
    b += text(44, 232, "Daily Challenge", 20, TEXT) + rect(44, 244, 66, 22, 11, GOLD)
    b += text(77, 260, "PLAY", 11, "#2A1E00", 800, "middle")
    names = ["eentfall", "carrom", "memory", "snake", "sweet-swap", "2048"]
    for i, n in enumerate(names):
        x = 24 + (i % 2) * 175
        y = 300 + (i // 2) * 168
        b += rect(x, y, 167, 158, 16, SURFACE)
        b += (f'<clipPath id="h{i}"><rect x="{x}" y="{y}" width="167" height="104" rx="16"/></clipPath>'
              f'<image href="{banner(n)}" x="{x}" y="{y}" width="167" height="104" '
              f'preserveAspectRatio="xMidYMid slice" clip-path="url(#h{i})"/>')
        b += rect(x, y + 90, 167, 14, 0, SURFACE)
        b += text(x + 12, y + 128, n.replace("-", " ").title(), 14, TEXT, 700)
        b += rect(x + 12, y + 138, 60, 6, 3, SURFACE2)
    return b


def screen_eentfall() -> str:
    b = rect(0, 0, 390, 844, 0, "#0D0E15")
    for x, w, label in ((40, 66, "HOLD"), (114, 126, "SCORE"), (248, 102, "NEXT")):
        b += rect(x, 100, w, 74, 12, "#181B29") + text(x + w / 2, 117, label, 9, MUTED, 600, "middle")
    b += text(177, 152, "12,480", 22, TEXT, 800, "middle")
    b += rect(40, 190, 310, 620, 8, "#121420")
    cols = {"I": "#B8502F", "J": "#B83272", "L": "#2C7FB0", "O": "#1B8A78", "S": "#4B58C4", "T": "#D08F0E", "Z": "#5E8C32"}
    cell = 31
    rows = {1: "....TTT...", 2: ".....T....", 8: "..........", 12: "J.........", 13: "JJ..OO.ZZ.", 14: "JJLLOOZZ.I",
            15: "SSLTTTZLSI", 16: "ZSSTSOOLSI", 17: "ZZSTTOOLLI", 18: "LLZZSSTTJI", 19: "LZZSSSTJJJ"}
    for r, line in rows.items():
        for c, ch in enumerate(line):
            if ch in cols:
                x, y = 40 + c * cell + 1, 190 + r * cell + 1
                half = (cell - 2) / 2
                b += rect(x, y, cell - 2, cell - 2, 2, cols[ch])
                for jx, jy, jw, jh in ((0, half - 1, cell - 2, 2), (18, 0, 2, half), (9, half, 2, half)):
                    b += rect(x + jx, y + jy, jw, jh, 0, "#140C08", 'opacity="0.4"')
    for c in (3, 4, 5):
        b += rect(40 + c * cell + 2, 190 + 11 * cell + 2, cell - 4, cell - 4, 2, "none", 'stroke="#D08F0E" stroke-width="2" opacity="0.6"')
    b += rect(40 + 4 * cell + 2, 190 + 10 * cell + 2, cell - 4, cell - 4, 2, "none", 'stroke="#D08F0E" stroke-width="2" opacity="0.6"')
    return b


def screen_carrom() -> str:
    b = rect(0, 0, 390, 844, 0, "#20140D")
    b += rect(24, 96, 342, 60, 16, "#2E1E16") + circle(54, 126, 17, "#26242B") + text(82, 124, "Bot Master", 15, TEXT, 800)
    b += text(82, 144, "covers BLACK", 11, "#A99BFF", 700)
    b += rect(24, 172, 342, 342, 26, "#381D11") + rect(48, 196, 294, 294, 8, "#EBD5A8")
    for cx, cy in ((60, 208), (330, 208), (60, 478), (330, 478)):
        b += circle(cx, cy, 15, "#0A0507")
    b += circle(195, 343, 44, "none", "#7A321E", 2) + circle(195, 343, 12, "#B83232")
    import math
    for i in range(6):
        a = i * math.pi / 3
        b += circle(195 + math.cos(a) * 24, 343 + math.sin(a) * 24, 10, "#F7F2E6" if i % 2 else "#26242B")
    for i in range(12):
        a = i * math.pi / 6 + 0.26
        b += circle(195 + math.cos(a) * 44, 343 + math.sin(a) * 44, 10, "#F7F2E6" if i % 2 else "#26242B")
    b += circle(195, 458, 14, "#FAF7F0", "#C52834", 3)
    b += text(195, 540, "You: pocket WHITE coins", 14, "#E5BF70", 700, "middle")
    b += rect(24, 556, 342, 60, 16, "#38251B") + circle(54, 586, 17, "#F7F2E6") + text(82, 584, "You", 15, TEXT, 800)
    b += text(82, 604, "covers WHITE · 3 of 9", 11, MUTED, 700)
    b += rect(24, 632, 342, 46, 23, "#26170E") + circle(195, 655, 19, "#E5BF70")
    return b


def screen_memory() -> str:
    b = rect(0, 0, 390, 844, 0, INK)
    b += text(24, 92, "LEVEL 3", 11, MUTED, 700) + text(24, 122, "1,240", 30, TEXT)
    b += text(366, 92, "MISTAKES", 11, MUTED, 700, "end") + text(366, 122, "1 / 8", 30, TEXT, 800, "end")
    b += rect(24, 142, 342, 6, 3, GOLD)
    colors = ["#FFB020", "#38B6FF", "#FF4F7B", "#22D69A", "#A268FF", "#FF7A45"]
    n = 0
    for r in range(5):
        for c in range(4):
            x, y = 24 + c * 87, 176 + r * 118
            face = (r + c) % 3 != 0
            b += rect(x, y, 78, 108, 14, "#F2EBDB" if face else "#2A1F6B")
            if face:
                b += rect(x + 22, y + 34, 34, 40, 10, colors[n % 6])
                n += 1
            else:
                b += rect(x + 10, y + 10, 58, 88, 8, "none", 'stroke="#E7C46A" stroke-width="2" opacity="0.5"')
    return b


def screen_bricks() -> str:
    b = rect(0, 0, 390, 844, 0, "#0A0C16")
    b += text(24, 92, "LVL 3", 12, "#67E8F9", 700) + text(195, 94, "4,820", 22, TEXT, 800, "middle")
    for i in range(3):
        b += rect(300 + i * 28, 82, 22, 8, 4, "#06B6D4")
    pal = ["#06B6D4", "#10B981", "#F59E0B", "#F43F5E", "#A855F7", "#3B82F6"]
    for r in range(6):
        for c in range(8):
            if (r, c) in {(5, 2), (5, 3), (4, 5), (5, 6)}:
                continue
            b += rect(24 + c * 43, 150 + r * 34, 40, 28, 5, pal[r % 6])
    b += circle(230, 470, 9, "#F8FAFC") + rect(150, 560, 110, 18, 9, "#06B6D4")
    b += rect(225, 400, 3, 60, 1, "#38BDF8", 'opacity="0.35"')
    return b


# ---------------------------------------------------------------- store screenshot
SLIDES = [
    ("A whole arcade", "in your pocket", VIOLET, screen_home),
    ("Eentfall with", "pure touch controls", "#0E7C86", screen_eentfall),
    ("Carrom against", "the bot or friends", "#B4561A", screen_carrom),
    ("Memory that", "gets harder", "#B4264B", screen_memory),
    ("Smash bricks,", "grab power-ups", "#2D5BD6", screen_bricks),
]


def screenshot(w: int, h: int, slide) -> str:
    l1, l2, color, screen = slide
    head = h * 0.2
    pw = w * 0.80
    ph = pw * 844 / 390
    px = (w - pw) / 2
    py = head
    inset = pw * 0.022
    sw = pw - inset * 2
    scale = sw / 390
    fs = w * 0.078
    body = rect(0, 0, w, h, 0, color)
    body += text(w / 2, h * 0.075, l1, fs, "#FFFFFF", 800, "middle")
    body += text(w / 2, h * 0.075 + fs * 1.18, l2, fs, "#FFFFFF", 800, "middle")
    body += rect(px, py, pw, ph, pw * 0.11, "#000", 'opacity="0.35" transform="translate(0 12)"')
    body += rect(px, py, pw, ph, pw * 0.11, "#0B0B10")
    body += (f'<clipPath id="screen"><rect x="{px + inset}" y="{py + inset}" width="{sw}" height="{ph - inset * 2}" '
             f'rx="{pw * 0.09}"/></clipPath>'
             f'<g clip-path="url(#screen)"><g transform="translate({px + inset} {py + inset}) scale({scale})">{screen()}</g></g>')
    body += rect(px + pw / 2 - pw * 0.13, py + inset * 1.6, pw * 0.26, pw * 0.05, pw * 0.025, "#0B0B10")
    return svg(w, h, body)


def write(path: Path, content: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(content)


def to_png(svg_path: Path, w: int, h: int) -> None:
    from PIL import Image
    png = svg_path.with_suffix(".png")
    page = Path(tempfile.mkdtemp()) / "p.html"
    page.write_text(f'<html><body style="margin:0"><img src="file://{svg_path}" width="{w}" height="{h}" '
                    f'style="display:block"></body></html>')
    subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--force-device-scale-factor=1",
                    "--hide-scrollbars", f"--window-size={w},{h}", f"--screenshot={png}", f"file://{page}"],
                   check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    img = Image.open(png).convert("RGB")
    if img.size != (w, h):
        img = img.crop((0, 0, w, h))
    img.save(png, optimize=True)


def main() -> None:
    png = "--no-png" not in sys.argv
    jobs = []
    play, apple = OUT / "play", OUT / "app-store"
    jobs.append((play / "feature-graphic-1024x500.svg", feature(), 1024, 500))
    for i, slide in enumerate(SLIDES, 1):
        jobs.append((play / f"phone-{i}-1080x1920.svg", screenshot(1080, 1920, slide), 1080, 1920))
        jobs.append((apple / f"iphone-6.9-{i}-1320x2868.svg", screenshot(1320, 2868, slide), 1320, 2868))
        jobs.append((apple / f"iphone-6.5-{i}-1284x2778.svg", screenshot(1284, 2778, slide), 1284, 2778))
    for path, content, w, h in jobs:
        write(path, content)
        if png:
            to_png(path, w, h)
        print(path.relative_to(ROOT))


if __name__ == "__main__":
    main()
