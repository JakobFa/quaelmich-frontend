"""Baut src/assets/symbole.woff2: die kleinen Zeichen der App (Haken, Pfeile, KI ...) aus Kreisen und Balken.

Ohne eigene Schrift nimmt jedes Gerät andere Zeichen. Aufruf: pip install fonttools brotli && python tools/symbole.py
"""

from math import cos, hypot, radians, sin
from pathlib import Path

from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen

WIDTH, CX, CY = 780, 390, 350


def bar(x1, y1, x2, y2, w=120):
    n = hypot(x2 - x1, y2 - y1)
    dx, dy = -(y2 - y1) / n * w / 2, (x2 - x1) / n * w / 2
    return [(x1 + dx, y1 + dy), (x2 + dx, y2 + dy), (x2 - dx, y2 - dy), (x1 - dx, y1 - dy)]


def arc(cx, cy, r, start, end, steps=40):
    angles = [radians(start + (end - start) * i / steps) for i in range(steps + 1)]
    return [(cx + r * cos(a), cy + r * sin(a)) for a in angles]


def turn(shapes, degrees):
    a = radians(degrees)
    return [
        [(CX + (x - CX) * cos(a) - (y - CY) * sin(a), CY + (x - CX) * sin(a) + (y - CY) * cos(a)) for x, y in s]
        for s in shapes
    ]


def mirror(shapes):
    return [[(2 * CX - x, y) for x, y in s] for s in shapes]


def small_arrow(y, right=True):
    shapes = [bar(80, y, 480, y, 80), [(450, y + 150), (450, y - 150), (710, y)]]
    return shapes if right else mirror(shapes)


arrow = [bar(70, CY, 450, CY, 110), [(420, 610), (420, 90), (720, CY)]]
triangle = [[(170, 640), (170, 60), (650, CY)]]
small_triangle = [[(230, 560), (230, 140), (580, CY)]]
plus = [bar(90, CY, 690, CY), bar(CX, 50, CX, 650)]
circle_arrow = [
    arc(CX, CY, 300, 60, -210) + arc(CX, CY, 185, -210, 60),
    [(400, 750), (400, 390), (640, 590)],
]

GLYPHS = {
    '‹': mirror(triangle),
    '›': triangle,
    '←': turn(arrow, 180),
    '↑': turn(arrow, 90),
    '→': arrow,
    '↓': turn(arrow, -90),
    '↺': mirror(circle_arrow),
    '↻': circle_arrow,
    '⇄': small_arrow(520) + small_arrow(180, right=False),
    '■': [[(110, 70), (110, 630), (670, 630), (670, 70)]],
    '▲': turn(triangle, 90),
    '▸': small_triangle,
    '▼': turn(triangle, -90),
    '▾': turn(small_triangle, -90),
    # Stift: Balken mit Spitze
    '✎': [bar(250, 210, 640, 600, 190), [(155, 250), (290, 115), (80, 40)]],
    '✓': [bar(100, 350, 320, 130), bar(277, 130, 660, 600), arc(310, 130, 55, 0, 360)],
    '✗': [bar(130, 90, 650, 610), bar(130, 610, 650, 90)],
    # KI: zwei versetzte Halbkreise wie auf dem Tagesplakat
    '✦': [arc(CX, 440, 250, 90, 270), arc(CX, 260, 250, -90, 90)],
    '＋': plus,
}


def clockwise(shape):
    area = sum(x1 * y2 - x2 * y1 for (x1, y1), (x2, y2) in zip(shape, shape[1:] + shape[:1]))
    return shape if area < 0 else shape[::-1]


def draw(shapes):
    pen = TTGlyphPen(None)
    for shape in shapes:
        points = [(round(x), round(y)) for x, y in clockwise(shape)]
        pen.moveTo(points[0])
        for point in points[1:]:
            pen.lineTo(point)
        pen.closePath()
    return pen.glyph()


names = {char: f'uni{ord(char):04X}' for char in GLYPHS}
glyphs = {'.notdef': draw([]), **{names[char]: draw(shapes) for char, shapes in GLYPHS.items()}}
builder = FontBuilder(1000, isTTF=True)
builder.setupGlyphOrder(list(glyphs))
builder.setupCharacterMap({ord(char): name for char, name in names.items()})
builder.setupGlyf(glyphs)
builder.setupHorizontalMetrics({name: (WIDTH, getattr(glyph, 'xMin', 0)) for name, glyph in glyphs.items()})
builder.setupHorizontalHeader(ascent=800, descent=-200)
builder.setupNameTable({'familyName': 'Quaelmich Symbole', 'styleName': 'Regular'})
builder.setupOS2(sTypoAscender=800, sTypoDescender=-200, usWinAscent=800, usWinDescent=200)
builder.setupPost()
builder.font.flavor = 'woff2'
target = Path(__file__).parent.parent / 'src/assets/symbole.woff2'
builder.save(target)
print(target, target.stat().st_size, 'Bytes')
print('unicode-range:', ', '.join(f'U+{ord(char):X}' for char in GLYPHS))
