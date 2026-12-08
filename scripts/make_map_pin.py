"""
Genera i marker della mappa dal marchio FAI (assets/images/fai-website-favicon.png).

Un'immagine già composta per ogni stato del luogo: sagoma bianca leggermente
allargata (bordo e "Y" interna bianchi), marchio nel colore dello stato e, per
i preferiti, una stella. Essendo un'unica immagine per marker, due luoghi
vicini si sovrappongono in modo pulito.

Uscita in assets/images/map/pin-<stato>.png a 1x, 2x e 3x; i colori sono
quelli di constants/theme.ts (statusColors).

    python3 scripts/make_map_pin.py
"""

import math
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "assets/images/fai-website-favicon.png"
OUT = ROOT / "assets/images/map"

HEIGHT_DP = 22  # altezza del marchio sulla mappa
BUFFER_DP = 6  # margine della tela: bordo bianco e stella dei preferiti
OUTLINE_DP = 1.5  # spessore del bordo bianco

ORANGE = (231, 79, 48)
GREEN = (5, 66, 56)
GREY = (128, 128, 128)
STATES = {
    "none": ORANGE,
    "visited": GREEN,
    "favorite": ORANGE,
    "notInterested": GREY,
}


def mark_mask() -> np.ndarray:
    """Copertura (0..1) del marchio arancio, ritagliata."""
    rgb = np.asarray(Image.open(SOURCE).convert("RGB")).astype(float)
    # Il marchio è arancio su bianco: il canale blu lo separa bene (33 dentro, 255 fuori)
    coverage = np.clip((255 - rgb[:, :, 2]) / (255 - 33), 0, 1)
    ys, xs = np.nonzero(coverage > 0.5)
    return coverage[ys.min() : ys.max() + 1, xs.min() : xs.max() + 1]


def filled(mask: np.ndarray) -> np.ndarray:
    """La sagoma senza buchi: tutto ciò che non si raggiunge da fuori."""
    h, w = mask.shape
    outside = np.zeros((h + 2, w + 2), bool)
    padded = np.pad(mask, 1)
    stack = [(0, 0)]
    while stack:
        y, x = stack.pop()
        if y < 0 or x < 0 or y >= h + 2 or x >= w + 2 or outside[y, x] or padded[y, x]:
            continue
        outside[y, x] = True
        stack.extend(((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)))
    return ~outside[1:-1, 1:-1]


def distance_outside(mask: np.ndarray) -> np.ndarray:
    """Distanza in pixel dalla sagoma (0 dentro)."""
    ys, xs = np.nonzero(mask)
    yy, xx = np.mgrid[0 : mask.shape[0], 0 : mask.shape[1]]
    d = np.full(mask.shape, np.inf)
    for chunk in range(0, len(ys), 512):
        dy = yy[..., None] - ys[chunk : chunk + 512]
        dx = xx[..., None] - xs[chunk : chunk + 512]
        d = np.minimum(d, np.sqrt(dy * dy + dx * dx).min(axis=2))
    return d


def star(draw: ImageDraw.ImageDraw, cx: float, cy: float, r: float, fill) -> None:
    points = []
    for i in range(10):
        radius = r if i % 2 == 0 else r * 0.45
        angle = -math.pi / 2 + i * math.pi / 5
        points.append((cx + radius * math.cos(angle), cy + radius * math.sin(angle)))
    draw.polygon(points, fill=fill)


def render(scale: int) -> None:
    source = mark_mask()
    height = HEIGHT_DP * scale
    width = round(source.shape[1] * height / source.shape[0])
    buffer = BUFFER_DP * scale

    def canvas(values: np.ndarray) -> np.ndarray:
        img = Image.fromarray((values * 255).astype(np.uint8)).resize((width, height), Image.LANCZOS)
        return np.pad(np.asarray(img).astype(float) / 255, buffer)

    mark = canvas(source)
    silhouette = canvas(filled(source > 0.5).astype(float))
    halo = np.clip(OUTLINE_DP * scale + 1 - distance_outside(silhouette > 0.5), 0, 1)

    for state, color in STATES.items():
        out = np.zeros((*mark.shape, 4), float)
        out[..., :3] = 255
        out[..., 3] = halo
        out[..., :3] = out[..., :3] * (1 - mark[..., None]) + np.array(color) * mark[..., None]
        img = Image.fromarray(np.dstack([out[..., :3], out[..., 3:] * 255]).astype(np.uint8))

        if state == "favorite":
            # Stella arancio con bordo bianco nell'angolo in alto a destra
            draw = ImageDraw.Draw(img)
            cx, cy, r = img.width - buffer - 0.5 * scale, buffer + 1.5 * scale, 6 * scale
            star(draw, cx, cy, r + 1.6 * scale, (255, 255, 255, 255))
            star(draw, cx, cy, r, (*ORANGE, 255))

        suffix = "" if scale == 1 else f"@{scale}x"
        OUT.mkdir(parents=True, exist_ok=True)
        img.save(OUT / f"pin-{state}{suffix}.png", optimize=True)
    print(f"{scale}x: {mark.shape[1]}x{mark.shape[0]}")


if __name__ == "__main__":
    for s in (1, 2, 3):
        render(s)
