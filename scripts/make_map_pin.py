"""
Genera le immagini del marker della mappa dal marchio FAI
(assets/images/fai-website-favicon.png).

- fai-pin.png: il marchio come SDF (signed distance field), così MapLibre lo
  colora per stato con `icon-color`.
- fai-pin-bg.png: la sagoma piena bianca, leggermente allargata, che sta sotto
  il marchio: riempie la "Y" interna e fa da bordo sulla mappa.

Le due immagini hanno la stessa tela, così, ancorate al centro, combaciano.
Uscita in assets/images/map/ a 1x, 2x e 3x.

    python3 scripts/make_map_pin.py
"""

from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "assets/images/fai-website-favicon.png"
OUT = ROOT / "assets/images/map"

HEIGHT_DP = 22  # altezza del marchio sulla mappa
BUFFER_DP = 4  # margine della tela, serve allo SDF e al bordo bianco
OUTLINE_DP = 1.5  # spessore del bordo bianco
SDF_RADIUS_DP = 4  # distanza codificata dallo SDF, come TinySDF
SDF_CUTOFF = 0.25  # bordo a 0.75 (191/255), quello che MapLibre si aspetta


def mark_mask() -> np.ndarray:
    """Maschera booleana del marchio arancio, ritagliata."""
    rgb = np.asarray(Image.open(SOURCE).convert("RGB")).astype(float)
    # Il marchio è arancio su bianco: il canale blu lo separa bene
    mask = rgb[:, :, 2] < 144
    ys, xs = np.nonzero(mask)
    return mask[ys.min() : ys.max() + 1, xs.min() : xs.max() + 1]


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


def signed_distance(mask: np.ndarray) -> np.ndarray:
    """Distanza in pixel dal bordo: positiva fuori, negativa dentro."""
    edge = mask & ~(
        np.pad(mask, 1)[:-2, 1:-1] & np.pad(mask, 1)[2:, 1:-1] & np.pad(mask, 1)[1:-1, :-2] & np.pad(mask, 1)[1:-1, 2:]
    )
    ey, ex = np.nonzero(edge)
    yy, xx = np.mgrid[0 : mask.shape[0], 0 : mask.shape[1]]
    d = np.full(mask.shape, np.inf)
    for chunk in range(0, len(ey), 256):
        dy = yy[..., None] - ey[chunk : chunk + 256]
        dx = xx[..., None] - ex[chunk : chunk + 256]
        d = np.minimum(d, np.sqrt(dy * dy + dx * dx).min(axis=2))
    return np.where(mask, -d, d)


def render(scale: int) -> None:
    mask = mark_mask()
    height = HEIGHT_DP * scale
    width = round(mask.shape[1] * height / mask.shape[0])
    buffer = BUFFER_DP * scale

    def canvas(m: np.ndarray) -> np.ndarray:
        img = Image.fromarray(m.astype(np.uint8) * 255).resize((width, height), Image.LANCZOS)
        return np.pad(np.asarray(img) > 127, buffer)

    mark = canvas(mask)
    silhouette = canvas(filled(mask))

    # SDF del marchio: alpha = 255 - 255 * (d / r + cutoff)
    d = signed_distance(mark)
    alpha = np.clip(255 - 255 * (d / (SDF_RADIUS_DP * scale) + SDF_CUTOFF), 0, 255).astype(np.uint8)
    sdf = np.zeros((*mark.shape, 4), np.uint8)
    sdf[..., :3] = 255
    sdf[..., 3] = alpha

    # Sagoma bianca allargata, bordo sfumato di un pixel
    ds = signed_distance(silhouette)
    bg_alpha = np.clip((OUTLINE_DP * scale - ds) * 255, 0, 255).astype(np.uint8)
    bg = np.zeros((*mark.shape, 4), np.uint8)
    bg[..., :3] = 255
    bg[..., 3] = bg_alpha

    suffix = "" if scale == 1 else f"@{scale}x"
    OUT.mkdir(parents=True, exist_ok=True)
    Image.fromarray(sdf).save(OUT / f"fai-pin{suffix}.png", optimize=True)
    Image.fromarray(bg).save(OUT / f"fai-pin-bg{suffix}.png", optimize=True)
    print(f"{scale}x: {mark.shape[1]}x{mark.shape[0]}")


if __name__ == "__main__":
    for s in (1, 2, 3):
        render(s)
