#!/usr/bin/env python3
"""Paint the Play Again icon in the same pixel style as the arcane ability icons.
Usage: python3 game/tools/prepare-restart-icon.py
Build-time dependency: Pillow. Writes assets/arcane-restart-pixel.svg.

The ability icons are painted artwork reduced to a 320 x 320 grid, quantized without dithering
and framed by the shared gold-and-ruby frame. This icon follows the same pipeline: it is painted
at 4x with soft glows, reduced to the 320 grid, quantized to at most 96 colors, then wrapped in
the exact frame paths from assets/arcane-frame.svg.

Motif: a golden replay arc of mana circles a medallion of Frieren's face, taken cell for cell from her
sprite, for a new journey beginning again.
"""
import math
import random
import re
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

root = Path(__file__).resolve().parents[1]
SIZE, SCALE = 320, 4
BIG = SIZE * SCALE
INTERIOR = (34, 41, 286, 279)
CENTER = (160 * SCALE, 160 * SCALE)


def frame_pixel(x, y):
    left, top, right, bottom = INTERIOR
    if not (left <= x < right and top <= y < bottom):
        return True
    return (x < 51 or x >= 269) and (y < 61 or y >= 259)


def layer():
    return Image.new('RGBA', (BIG, BIG), (0, 0, 0, 0))


def glow(image, radius):
    return image.filter(ImageFilter.GaussianBlur(radius * SCALE))


def over(base, top):
    base.alpha_composite(top)


def polar(radius, degrees, center=CENTER):
    angle = math.radians(degrees)
    return center[0] + radius * math.cos(angle), center[1] + radius * math.sin(angle)


# ---------------------------------------------------------------- background
canvas = Image.new('RGBA', (BIG, BIG), (6, 10, 20, 255))
pixels = canvas.load()
for y in range(0, BIG, 2):
    for x in range(0, BIG, 2):
        d = math.dist((x, y), CENTER) / (BIG * .62)
        t = max(0, 1 - d)
        r, g, b = 7 + 22 * t**1.6, 12 + 46 * t**1.5, 26 + 74 * t**1.3
        for dy in (0, 1):
            for dx in (0, 1):
                pixels[x+dx, y+dy] = (int(r), int(g), int(b), 255)

# magic circle with runes, as in the ability icons
rings = layer()
draw = ImageDraw.Draw(rings)
for radius, width, alpha in ((122, 3, 120), (114, 2, 90)):
    r = radius * SCALE
    draw.ellipse((CENTER[0]-r, CENTER[1]-r, CENTER[0]+r, CENTER[1]+r), outline=(120, 170, 230, alpha), width=width*SCALE)
for i in range(12):
    x, y = polar(118 * SCALE, i * 30 + 15)
    s = (5 if i % 3 else 7) * SCALE
    draw.polygon([(x, y-s), (x+s*.6, y), (x, y+s), (x-s*.6, y)], fill=(170, 210, 255, 150))
over(canvas, glow(rings, 1.2))
over(canvas, rings)

# drifting sparks
random.seed(7)
sparks = layer()
draw = ImageDraw.Draw(sparks)
for _ in range(46):
    x, y = random.uniform(40, 280) * SCALE, random.uniform(46, 274) * SCALE
    if math.dist((x, y), CENTER) < 92 * SCALE:
        continue
    s = random.choice((1, 1, 2, 2, 3)) * SCALE
    color = random.choice(((255, 244, 206), (198, 222, 255), (255, 214, 140)))
    draw.polygon([(x, y-s*2.2), (x+s*.45, y-s*.45), (x+s*2.2, y), (x+s*.45, y+s*.45),
                  (x, y+s*2.2), (x-s*.45, y+s*.45), (x-s*2.2, y), (x-s*.45, y-s*.45)], fill=color + (230,))
over(canvas, glow(sparks, 1.5))
over(canvas, sparks)

# ---------------------------------------------------------------- replay arc
START, END = -44, -44 + 266   # clockwise sweep with the gap at the top, like ↻
RADIUS, THICK = 104 * SCALE, 18 * SCALE


def arc_band(radius, thick, color, start=START, end=END):
    band = layer()
    d = ImageDraw.Draw(band)
    r = radius
    d.arc((CENTER[0]-r, CENTER[1]-r, CENTER[0]+r, CENTER[1]+r), start, end, fill=color, width=int(thick))
    return band


# Arrowhead: symmetric about the arc's centre line, pointing along the clockwise sweep.
MID = RADIUS - THICK/2
head_angle = END - 2
tip = polar(MID, head_angle + 30)
base_out = polar(MID + THICK * 1.7, head_angle)
base_in = polar(MID - THICK * 1.7, head_angle)


def arrowhead(color, grow=0):
    head = layer()
    d = ImageDraw.Draw(head)
    cx = (tip[0] + base_out[0] + base_in[0]) / 3
    cy = (tip[1] + base_out[1] + base_in[1]) / 3
    pts = [(px + (px-cx) * grow, py + (py-cy) * grow) for px, py in (tip, base_out, base_in)]
    d.polygon(pts, fill=color)
    return head


aura = arc_band(RADIUS - THICK/2, THICK * 2.4, (255, 170, 60, 150))
over(aura, arrowhead((255, 170, 60, 150), .35))
over(canvas, glow(aura, 7))
# portrait medallion: over the arc's glow, under the arc itself
# A teal backdrop like her HUD portrait; her face is added after quantization so its
# pixels stay exact.
MEDALLION = 84
disk = layer()
d = ImageDraw.Draw(disk)
for step in range(MEDALLION, 0, -1):
    t = step / MEDALLION
    r = step * SCALE
    d.ellipse((CENTER[0]-r, CENTER[1]-r, CENTER[0]+r, CENTER[1]+r),
              fill=(int(20 + 40 * (1-t)), int(51 + 70 * (1-t)), int(59 + 70 * (1-t)), 255))
over(canvas, disk)
rim = layer()
ImageDraw.Draw(rim).ellipse((CENTER[0]-(MEDALLION+1)*SCALE, CENTER[1]-(MEDALLION+1)*SCALE,
                             CENTER[0]+(MEDALLION+1)*SCALE, CENTER[1]+(MEDALLION+1)*SCALE), outline=(14, 8, 14, 255), width=2*SCALE)
over(canvas, rim)
body = arc_band(RADIUS - THICK/2, THICK, (210, 128, 38, 255))
over(body, arrowhead((210, 128, 38, 255)))
over(canvas, body)
arc_cover = body.getchannel('A').resize((SIZE, SIZE), Image.Resampling.BOX)
over(canvas, arc_band(RADIUS - THICK/2 + 2*SCALE, THICK * .62, (246, 196, 92, 255)))
inner = arrowhead((246, 196, 92, 255), -.22)
over(canvas, inner)
over(canvas, glow(arc_band(RADIUS - THICK/2 + 3*SCALE, THICK * .22, (255, 248, 222, 255)), .6))
over(canvas, arc_band(RADIUS - THICK/2 + 3*SCALE, THICK * .18, (255, 250, 232, 255), START + 6, END - 4))
# the tail dissolves into sparks, so the arc reads as motion
tail = layer()
td = ImageDraw.Draw(tail)
for i in range(16):
    a = START - 4 - i * 2.1
    x, y = polar(MID + random.uniform(-THICK*.5, THICK*.5), a)
    s = (5 - i * .25) * SCALE
    td.ellipse((x-s, y-s, x+s, y+s), fill=(255, 210 - i*4, 120, max(40, 230 - i * 12)))
over(canvas, glow(tail, 2))
over(canvas, tail)

# ---------------------------------------------------------------- reduce to the icon grid
small = canvas.convert('RGB').resize((SIZE, SIZE), Image.Resampling.BOX)
small = small.quantize(colors=96, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert('RGB')

# Frieren's face: the original sprite cells (hair, ears, face and collar), 4 grid units per sprite
# pixel, clipped to the medallion. Same pixels and palette as the battle sprite and HUD portrait.
from xml.etree import ElementTree as ET
FACE_SCALE, FACE_CENTER = 4, (64, 35)
for e in ET.parse(root/'assets/frieren-original.svg').getroot().iter():
    if e.tag.split('}')[-1] != 'rect':
        continue
    sx, sy = int(e.get('x')), int(e.get('y'))
    if not (40 <= sx <= 84 and 20 <= sy <= 56) or (sx >= 80 and sy >= 40):
        continue   # head, ears and collar only: not the hand or staff
    color = tuple(int(e.get('fill')[i:i+2], 16) for i in (1, 3, 5))
    left = 160 + (sx - FACE_CENTER[0]) * FACE_SCALE
    top = 162 + (sy - FACE_CENTER[1]) * FACE_SCALE
    for y in range(top, top + FACE_SCALE):
        for x in range(left, left + FACE_SCALE):
            if math.dist((x + .5, y + .5), (160, 160)) <= MEDALLION - .5 and arc_cover.getpixel((x, y)) < 128:
                small.putpixel((x, y), color)


def vector_paths(image, include):
    rows = {}
    for y in range(SIZE):
        x = 0
        while x < SIZE:
            if not include(x, y):
                x += 1
                continue
            color = image.getpixel((x, y))
            end = x + 1
            while end < SIZE and include(end, y) and image.getpixel((end, y)) == color:
                end += 1
            rows.setdefault(color, []).append(f'M{x} {y}h{end-x}v1h-{end-x}z')
            x = end
    return '\n'.join(f'    <path fill="#{r:02x}{g:02x}{b:02x}" d="{"".join(runs)}"/>' for (r, g, b), runs in sorted(rows.items()))


frame = re.search(r'<g id="arcane-frame">[\s\S]*?</g>', (root/'assets/arcane-frame.svg').read_text()).group(0)
svg = '\n'.join([
    '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="640" viewBox="0 0 320 320" role="img" aria-labelledby="title desc" shape-rendering="crispEdges">',
    '  <title id="title">Pixel replay sigil with Frieren</title>',
    '  <desc id="desc">A golden replay arc of mana circles a medallion of the pixel face of Frieren inside a pale magic circle with runes and sparks. Painted, reduced to a 320 by 320 grid and quantized like the ability icons, inside the shared gold-and-ruby frame.</desc>',
    '  <g id="arcane-restart-artwork">', vector_paths(small, lambda x, y: not frame_pixel(x, y)), '  </g>',
    '  ' + frame, '</svg>', '',
])
(root/'assets/arcane-restart-pixel.svg').write_text(svg)
print(f'Wrote assets/arcane-restart-pixel.svg: {len(svg.encode()):,} bytes')
