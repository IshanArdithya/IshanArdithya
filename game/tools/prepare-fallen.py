"""Compose the fallen (lying-down) poses from the supplied uniform pixel sprites.
Usage: python3 game/tools/prepare-fallen.py
Reads assets/frieren-original.svg and assets/aura-original.svg. Writes fallen-source.mjs,
assets/frieren-fallen.svg and assets/aura-fallen.svg.

Every body pixel is an original cell moved by an exact quarter turn and an integer offset,
so the palette, outline weight and pixel size stay identical to the standing sprites.
No rotation other than 90 degrees, no smoothing, no resampling.

- Frieren falls backwards (counter-clockwise): head toward the left edge, boots toward Aura.
  Her long twin tail is mirrored so it spills onto the grass instead of through the ground,
  and her staff head rests on a drawn shaft (staff palette, 1-pixel outline) beneath her hand.
- Aura falls backwards (clockwise): head toward the right edge. Her empty glove is folded
  onto her chest; the Scales of Obedience lie beside her head, tipped toward Frieren's side.
  Three scales frames (level, tilting, tipped) let the scene settle them in one-pixel steps.
"""
import json
import re
from collections import defaultdict
from pathlib import Path
from xml.etree import ElementTree as ET

root = Path(__file__).resolve().parents[1]


def load(name):
    svg = ET.fromstring((root/'assets'/name).read_bytes())
    if svg.get('viewBox') != '0 0 128 96':
        raise ValueError(f'Expected a 128 × 96 sprite: {name}')
    cells = {}
    for e in svg.iter():
        tag = e.tag.removeprefix('{http://www.w3.org/2000/svg}')
        if tag in ('svg', 'g'):
            if e.get('transform'):
                raise ValueError('Transformed pixels are unsupported')
            continue
        if tag != 'rect' or e.get('width') != '1' or e.get('height') != '1':
            raise ValueError('Only uniform 1 × 1 pixel rectangles are supported')
        color = e.get('fill', '')
        if not re.fullmatch(r'#[0-9a-fA-F]{6}', color):
            raise ValueError('Invalid color')
        cells[int(e.get('x')), int(e.get('y'))] = color.lower()
    return cells


def inside(x, y, polygon):
    x, y = x+.5, y+.5
    hit = False
    for (ax, ay), (bx, by) in zip(polygon, polygon[1:]+polygon[:1]):
        if (ay > y) != (by > y) and x < (bx-ax)*(y-ay)/(by-ay)+ax:
            hit = not hit
    return hit


def moved(cells, fn):
    return {fn(x, y): color for (x, y), color in cells.items()}


def bounds(cells):
    xs, ys = [x for x, _ in cells], [y for _, y in cells]
    return min(xs), max(xs), min(ys), max(ys)


def paths(cells):
    """Same-color runs as compact paths: rows or columns, whichever is shorter.
    A quarter turn makes the original long rows vertical, so columns usually win."""
    def runs(vertical):
        out = defaultdict(list)
        lines = defaultdict(list)
        for (x, y) in cells:
            lines[x if vertical else y].append(y if vertical else x)
        for line in sorted(lines):
            values = sorted(lines[line])
            i = 0
            while i < len(values):
                start = values[i]
                key = (line, start) if vertical else (start, line)
                color = cells[key]
                while i+1 < len(values) and values[i+1] == values[i]+1 and cells[(line, values[i+1]) if vertical else (values[i+1], line)] == color:
                    i += 1
                n = values[i]-start+1
                out[color].append(f'M{key[0]} {key[1]}v{n}h1v-{n}z' if vertical else f'M{key[0]} {key[1]}h{n}v1h-{n}z')
                i += 1
        return ''.join(f'<path fill="{c}" d="{"".join(r)}"/>' for c, r in out.items())
    return min(runs(False), runs(True), key=len)


def without_specks(cells, smallest=12):
    """Drop tiny islands left behind where a part was cut away."""
    seen, keep = set(), {}
    for start in cells:
        if start in seen:
            continue
        group, todo = [], [start]
        seen.add(start)
        while todo:
            x, y = todo.pop()
            group.append((x, y))
            for n in ((x+1, y), (x-1, y), (x, y+1), (x, y-1)):
                if n in cells and n not in seen:
                    seen.add(n)
                    todo.append(n)
        if len(group) >= smallest:
            keep.update({p: cells[p] for p in group})
    return keep


def contact_shadow(cells, color='#101521', opacity=.42):
    """A one-to-two cell shadow hugging the body's lower edge, so it rests on the grass."""
    bottom = {}
    for x, y in cells:
        bottom[x] = max(bottom.get(x, y), y)
    shade = set()
    for x, y in bottom.items():
        shade.add((x, y+1))
        if bottom.get(x-1) is not None and bottom.get(x+1) is not None:
            shade.add((x, y+2))
    shade = {p for p in shade if p not in cells and 0 <= p[1] < 96}
    runs = []
    for y in sorted({y for _, y in shade}):
        xs = sorted(x for x, yy in shade if yy == y)
        i = 0
        while i < len(xs):
            start = xs[i]
            while i+1 < len(xs) and xs[i+1] == xs[i]+1:
                i += 1
            runs.append(f'M{start} {y}h{xs[i]-start+1}v1h-{xs[i]-start+1}z')
            i += 1
    return f'<path fill="{color}" fill-opacity="{opacity}" d="{"".join(runs)}"/>'


def standalone(title, layers):
    body = ''.join(layers)
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 96" shape-rendering="crispEdges"><title>{title}</title>{body}</svg>\n'


# ---------------------------------------------------------------- Frieren
f = load('frieren-original.svg')
for left in (59, 68):  # closed eyelids, matching the blink frame in frieren.mjs
    for x in range(left, left+4):
        for y in range(35, 40):
            f[x, y] = '#fce3ce'
        f[x, 37] = '#0e080e'
TAIL = [(15,20),(51,20),(51,29),(46,29),(46,34),(43,34),(40,38),(36,44),(34,50),(30,55),(29,66),(15,66)]
f_tail = {p: c for p, c in f.items() if inside(*p, TAIL) or (p[0] <= 41 and p[1] < 62)}
f_staff = {p: c for p, c in f.items() if p[0] >= 89 or (p[0] >= 86 and p[1] < 49)}
f_body = {p: c for p, c in f.items() if p not in f_tail and p not in f_staff}
# Standing legs splay into a V once turned; lay them side by side instead.
f_near_leg = {p: c for p, c in f_body.items() if p[1] >= 80 and p[0] < 64}
f_far_leg = {p: c for p, c in f_body.items() if p[1] >= 80 and p[0] >= 64}
f_body = {p: c for p, c in f_body.items() if p[1] < 80}

# Quarter turn counter-clockwise: (x, y) -> (y, 127 - x), then an integer offset.
F_DX, F_DY = -6, -1
ccw = lambda x, y: (y+F_DX, 127-x+F_DY)
fallen_body = moved(f_body, ccw)
near_leg = moved(f_near_leg, ccw)
far_leg = moved(f_far_leg, ccw)
_, _, fy0, fy1 = bounds(far_leg)
_, _, ny0, _ = bounds(near_leg)
far_leg = moved(far_leg, lambda x, y: (x+1, fy0+fy1-y-fy0+ny0-6))  # mirrored to run parallel, tucked behind
fallen_legs = {**far_leg, **near_leg}
root_y = 127-41+F_DY
fallen_tail = moved(moved(f_tail, ccw), lambda x, y: (x-3, 2*root_y-y))
x0, x1, y0, y1 = bounds({**fallen_body, **fallen_legs})
staff_head = moved(f_staff, lambda x, y: (x-89+x1+11, y+F_DY-4))
shaft_y = 47+F_DY-4
shaft = {}
head_left = bounds(staff_head)[0]
for x in range(x0+8, head_left+2):
    shaft[x, shaft_y-1] = '#0e080e'
    shaft[x, shaft_y] = '#f74546'
    shaft[x, shaft_y+1] = '#cd273a'
    shaft[x, shaft_y+2] = '#0e080e'
for y in range(shaft_y-1, shaft_y+3):
    shaft[x0+7, y] = '#0e080e'
for x, top, bottom in ((x0+8, '#f4d564', '#bb8329'), (x0+9, '#f9ba38', '#bb8329')):
    shaft[x, shaft_y], shaft[x, shaft_y+1] = top, bottom
fallen_staff = {**shaft, **staff_head}
FRIEREN = {'shadow': contact_shadow({**fallen_legs, **fallen_body, **fallen_tail}), 'tail': paths(fallen_tail), 'staff': paths(fallen_staff), 'body': paths({**fallen_legs, **fallen_body})}

# ---------------------------------------------------------------- Aura
a = load('aura-original.svg')
for x, y in [(60,35),(61,35),(60,36),(61,36),(65,34),(66,34),(67,34),(65,35),(66,35),(67,35)]:
    a[x, y] = '#fdf1da'  # eyelids, matching the blink overlay in aura.mjs
for x, y in [(60,35),(61,35),(65,34),(66,34),(67,34)]:
    a[x, y] = '#302039'
SCALES = lambda x, y: x <= 51 and 41 <= y <= 59
ARM = [(36,33),(52,40),(56,41),(56,48),(51,49),(43,47),(36,47)]
a_scales = {p: c for p, c in a.items() if SCALES(*p) and (p[1] >= 47 or (38 <= p[0] <= 43 and p[1] >= 45))}
a_arm = {p: c for p, c in a.items() if not SCALES(*p) and inside(*p, ARM) and p[1] <= 47}
a_body = {p: c for p, c in a.items() if not SCALES(*p) and p not in a_arm}
# Her right cape flare, sword hand and sword would hang under her once she is turned and prop her
# off the ground, so they are cut away; the cut gets her own one-cell outline.
CUT = lambda x, y: (x >= 74 and y >= 59) or (x >= 76 and y >= 53)
OUTLINE = '#07020e'
kept = {p: c for p, c in a_body.items() if not CUT(*p)}
for (x, y) in list(kept):
    for n in ((x+1, y), (x, y+1), (x+1, y+1)):
        if n in a_body and CUT(*n) and n not in kept and kept[x, y] != OUTLINE:
            kept[n] = OUTLINE
a_body = kept

# Quarter turn clockwise: (x, y) -> (95 - y, x), then an integer offset.
A_DX, A_DY = 17, 5
cw = lambda x, y: (95-y+A_DX, x+A_DY)
WAIST = 58  # columns left of her waist (her hips and legs) slope down to rest on the grass
bend = lambda x, y: (x, y + max(0, (WAIST - x) // 5))
aura_body = without_specks(moved(moved(a_body, cw), bend))
shoulder = (95-45+A_DX, 55+A_DY)
arm = moved(a_arm, lambda x, y: (y, 127-x))  # the arm folds the other way, across her chest
ax0, _, ay0, _ = bounds(arm)
aura_arm = moved(arm, lambda x, y: (x+shoulder[0]-ax0-4, y+shoulder[1]-ay0-2))

# Her sword, dropped flat on the grass in front of her: blade, guard and grip in its own colors.
SWORD_Y, SWORD_X = 86, 12
sword = {}
for i in range(22):  # blade, tapering to a point on the left
    x = SWORD_X + i
    sword[x, SWORD_Y-1] = OUTLINE
    sword[x, SWORD_Y] = '#fbf9f4' if i else OUTLINE
    sword[x, SWORD_Y+1] = ('#b9aecb' if i % 7 else '#e0d7de') if i else OUTLINE
    sword[x, SWORD_Y+2] = OUTLINE
sword[SWORD_X-1, SWORD_Y] = sword[SWORD_X-1, SWORD_Y+1] = OUTLINE
for y in range(SWORD_Y-2, SWORD_Y+4):  # cross-guard
    sword[SWORD_X+22, y] = OUTLINE
    sword[SWORD_X+23, y] = '#f3ca68' if y < SWORD_Y+1 else '#d4974a'
    sword[SWORD_X+24, y] = OUTLINE
for y in (SWORD_Y-3, SWORD_Y+4):
    sword[SWORD_X+23, y] = OUTLINE
for i in range(25, 29):  # grip and pommel
    sword[SWORD_X+i, SWORD_Y-1] = OUTLINE
    sword[SWORD_X+i, SWORD_Y] = '#4f456a'
    sword[SWORD_X+i, SWORD_Y+1] = '#302948'
    sword[SWORD_X+i, SWORD_Y+2] = OUTLINE
for y in range(SWORD_Y-1, SWORD_Y+3):
    sword[SWORD_X+29, y] = '#f3ca68' if y < SWORD_Y+1 else '#d4974a'
    sword[SWORD_X+30, y] = OUTLINE

def scales(tilt):
    """Beam sheared in whole pixels; each pan hangs level from its end of the beam."""
    out = {}
    for (x, y), color in a_scales.items():
        if y <= 50 and not 38 <= x <= 43:
            dy = round((41-x)/10*tilt)
        elif 51 <= y and x <= 38:
            dy = tilt
        elif 51 <= y and x >= 43:
            dy = -tilt
        else:
            dy = 0
        out[x+70, y+dy+30] = color
    return out


AURA = {'shadow': contact_shadow({**aura_body, **aura_arm}), 'body': paths({**aura_body, **aura_arm}), 'sword': paths(sword), 'scalesLevel': paths(scales(0)),
        'scalesTilting': paths(scales(1)), 'scalesTipped': paths(scales(2))}

# Pivot for the scene's fall animation: the fixed point of each quarter-turn placement.
layout = {
    'frieren': {'pivot': [(F_DX+127+F_DY)/2, (127+F_DY-F_DX)/2], 'turn': -90},
    'aura': {'pivot': [(95+A_DX-A_DY)/2, (95+A_DX+A_DY)/2], 'turn': 90},
}
for name, data in (('frieren', FRIEREN), ('aura', AURA)):
    for key, markup in data.items():
        for x, y in re.findall(r'M(-?\d+) (-?\d+)', markup):
            if not (0 <= int(x) < 128 and 0 <= int(y) < 96):
                raise ValueError(f'{name}.{key} leaves the drawing area')

(root/'assets/frieren-fallen.svg').write_text(standalone('Frieren: fallen pose composed from the supplied pixel sprite',
    [FRIEREN['shadow'], FRIEREN['tail'], FRIEREN['staff'], FRIEREN['body']]))
(root/'assets/aura-fallen.svg').write_text(standalone('Aura: fallen pose composed from the supplied pixel sprite',
    [AURA['shadow'], AURA['scalesTipped'], AURA['sword'], AURA['body']]))
(root/'fallen-source.mjs').write_text(
    '// Generated from the original sprites by tools/prepare-fallen.py. Quarter turns and integer offsets only.\n'
    'export const FRIEREN_FALLEN = ' + json.dumps(FRIEREN) + ';\n'
    'export const AURA_FALLEN = ' + json.dumps(AURA) + ';\n'
    'export const FALLEN_LAYOUT = ' + json.dumps(layout) + ';\n')
print(f'Frieren fallen: {len(fallen_body)+len(fallen_tail)+len(fallen_staff)} cells; '
      f'Aura fallen: {len(aura_body)+len(aura_arm)} cells + {len(a_scales)} scales cells.')
