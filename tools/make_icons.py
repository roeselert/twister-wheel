#!/usr/bin/env python3
"""Erzeugt PWA-Icons (PNG) ohne externe Abhaengigkeiten.

Reiner stdlib-PNG-Encoder mit 3x-Supersampling fuer weiche Kanten.
Motiv: skandinavisch-helles, abgerundetes Quadrat mit weissem Kreis und
vier Twister-Farbpunkten (gruen, gelb, rot, blau) plus Zeiger.
"""
import zlib
import struct
import math
import os

# Skandinavische, helle Palette (muss zu styles.css passen)
CREAM   = (247, 245, 242)
WHITE   = (255, 255, 255)
INK     = (61, 64, 64)
GREEN   = (127, 176, 105)
YELLOW  = (233, 196, 106)
RED     = (224, 122, 95)
BLUE    = (109, 157, 197)

SS = 3  # Supersampling-Faktor


def lerp(a, b, t):
    return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))


def rounded_rect_alpha(x, y, w, h, r):
    """1.0 wenn (x,y) innerhalb des abgerundeten Rechtecks, sonst 0.0."""
    # Naehe zu den Ecken pruefen
    cx = min(max(x, r), w - r)
    cy = min(max(y, r), h - r)
    dx = x - cx
    dy = y - cy
    if dx == 0 and dy == 0:
        return 1.0
    return 1.0 if (dx * dx + dy * dy) <= r * r else 0.0


def render(size, maskable=False):
    """Rendert ein Icon der Kantenlaenge `size` (in Endpixeln)."""
    S = size * SS
    # Hintergrundpuffer (RGB)
    buf = [[CREAM[0], CREAM[1], CREAM[2]] for _ in range(S * S)]

    def put(px, py, color, a=1.0):
        if px < 0 or py < 0 or px >= S or py >= S:
            return
        i = (py * S + px)
        base = buf[i]
        buf[i] = [round(base[k] + (color[k] - base[k]) * a) for k in range(3)]

    # Geometrie
    cx = cy = S / 2.0
    if maskable:
        # gesamte Flaeche cremefarben (OS maskiert), Inhalt in Safe-Zone <= 80%
        circle_r = S * 0.34
        dot_off = S * 0.135
        dot_r = S * 0.085
    else:
        circle_r = S * 0.40
        dot_off = S * 0.16
        dot_r = S * 0.10

    corner = S * 0.22  # Eckenradius des Hintergrundquadrats

    # Hintergrund: abgerundetes Quadrat (nur fuer nicht-maskable sichtbar)
    if not maskable:
        for py in range(S):
            for px in range(S):
                if rounded_rect_alpha(px + 0.5, py + 0.5, S, S, corner) < 0.5:
                    # ausserhalb -> transparent simulieren als kein Inhalt;
                    # PNG hier ohne Alpha -> wir lassen es cremefarben? Nein:
                    # Wir wollen abgerundete Ecken -> nutze Alpha-Kanal.
                    pass

    # Wir bauen separat einen Alpha-Kanal fuer abgerundete Ecken.
    alpha = [255] * (S * S)
    if not maskable:
        for py in range(S):
            for px in range(S):
                inside = rounded_rect_alpha(px + 0.5, py + 0.5, S, S, corner)
                if inside < 0.5:
                    alpha[py * S + px] = 0

    # Weisser Kreis
    r2 = circle_r * circle_r
    for py in range(S):
        dy = py + 0.5 - cy
        for px in range(S):
            dx = px + 0.5 - cx
            d2 = dx * dx + dy * dy
            if d2 <= r2:
                # weiche Kante
                d = math.sqrt(d2)
                edge = circle_r - d
                a = max(0.0, min(1.0, edge / (SS)))
                put(px, py, WHITE, a)

    # Vier Farbpunkte (2x2): gruen oben-links, gelb oben-rechts,
    # rot unten-links, blau unten-rechts
    dots = [
        (-dot_off, -dot_off, GREEN),
        (dot_off, -dot_off, YELLOW),
        (-dot_off, dot_off, RED),
        (dot_off, dot_off, BLUE),
    ]
    dr2 = dot_r * dot_r
    for (ox, oy, col) in dots:
        dcx = cx + ox
        dcy = cy + oy
        for py in range(int(dcy - dot_r - 2), int(dcy + dot_r + 2)):
            for px in range(int(dcx - dot_r - 2), int(dcx + dot_r + 2)):
                dx = px + 0.5 - dcx
                dy = py + 0.5 - dcy
                d2 = dx * dx + dy * dy
                if d2 <= dr2:
                    d = math.sqrt(d2)
                    a = max(0.0, min(1.0, (dot_r - d) / SS))
                    put(px, py, col, a)

    # Mittelnabe + Zeiger (kleines Dreieck nach oben)
    hub_r = S * 0.045
    for py in range(int(cy - hub_r - 2), int(cy + hub_r + 2)):
        for px in range(int(cx - hub_r - 2), int(cx + hub_r + 2)):
            dx = px + 0.5 - cx
            dy = py + 0.5 - cy
            d2 = dx * dx + dy * dy
            if d2 <= hub_r * hub_r:
                a = max(0.0, min(1.0, (hub_r - math.sqrt(d2)) / SS))
                put(px, py, INK, a)

    # Downsample (Box-Filter) -> Endpixel mit Alpha
    out = bytearray()
    for y in range(size):
        out.append(0)  # Filter-Byte
        for x in range(size):
            r = g = b = a = 0
            for sy in range(SS):
                for sx in range(SS):
                    idx = (y * SS + sy) * S + (x * SS + sx)
                    px = buf[idx]
                    r += px[0]
                    g += px[1]
                    b += px[2]
                    a += alpha[idx]
            n = SS * SS
            out.append(r // n)
            out.append(g // n)
            out.append(b // n)
            out.append(a // n)
    return bytes(out)


def write_png(path, size, maskable=False):
    raw = render(size, maskable)

    def chunk(typ, data):
        c = struct.pack(">I", len(data)) + typ + data
        crc = zlib.crc32(typ + data) & 0xFFFFFFFF
        return c + struct.pack(">I", crc)

    sig = b"\x89PNG\r\n\x1a\n"
    ihdr = struct.pack(">IIBBBBB", size, size, 8, 6, 0, 0, 0)  # 8-bit RGBA
    idat = zlib.compress(raw, 9)
    png = sig + chunk(b"IHDR", ihdr) + chunk(b"IDAT", idat) + chunk(b"IEND", b"")
    with open(path, "wb") as f:
        f.write(png)
    print("geschrieben:", path, size, "maskable" if maskable else "")


here = os.path.dirname(os.path.abspath(__file__))
root = os.path.dirname(here)
icons = os.path.join(root, "icons")
os.makedirs(icons, exist_ok=True)

write_png(os.path.join(icons, "icon-192.png"), 192)
write_png(os.path.join(icons, "icon-512.png"), 512)
write_png(os.path.join(icons, "icon-maskable-512.png"), 512, maskable=True)
write_png(os.path.join(icons, "apple-touch-icon.png"), 180)
write_png(os.path.join(icons, "favicon-32.png"), 32)
print("fertig")
