"""Generates original placeholder product art (stylised side-view shoes and bags) with Pillow.

Lets the demo store look complete without using anyone else's photos.
"""

import io
import random

from PIL import Image, ImageChops, ImageDraw, ImageFilter

SS = 2  # supersampling factor for anti-aliasing
BACKGROUNDS = ["#F4EFE8", "#EFE7DD", "#F2ECE4", "#EAE3D9", "#F6F1EA"]


def _hex(h: str) -> tuple[int, int, int]:
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))  # type: ignore[return-value]


def _shade(rgb, f: float):
    if f >= 0:
        return tuple(int(c + (255 - c) * f) for c in rgb)
    return tuple(int(c * (1 + f)) for c in rgb)


def _pts(points, s=SS, dx=0, dy=0):
    return [((x + dx) * s, (y + dy) * s) for x, y in points]


# ---------- shape drawers: canvas is 1000x1000, ground line at y=720, toe on the left ----------

def _sole(d, rgb, x0=165, x1=815, y=720, h=24):
    d.rounded_rectangle([x0 * SS, (y - h) * SS, x1 * SS, y * SS], radius=10 * SS, fill=_shade(rgb, -0.55))


def draw_loafer(d, rgb, rope=False):
    upper = [(175, 700), (168, 655), (215, 610), (330, 580), (470, 568), (560, 545), (640, 495),
             (770, 492), (808, 540), (812, 700)]
    d.polygon(_pts(upper), fill=rgb)
    d.ellipse(_pts([(600, 478), (785, 515)])[0] + _pts([(785, 515)])[0], fill=_shade(rgb, -0.45))
    d.line(_pts([(330, 590), (400, 640), (520, 640), (560, 560)]), fill=_shade(rgb, -0.25), width=6 * SS)
    if rope:
        d.rounded_rectangle([160 * SS, 690 * SS, 820 * SS, 728 * SS], radius=12 * SS, fill=(205, 180, 140))
        for x in range(170, 815, 18):
            d.line([(x * SS, 694 * SS), ((x + 10) * SS, 724 * SS)], fill=(170, 140, 100), width=3 * SS)
    else:
        _sole(d, rgb)


def draw_sneaker(d, rgb):
    upper = [(180, 690), (175, 640), (230, 590), (360, 560), (460, 520), (560, 450), (680, 430),
             (780, 445), (815, 520), (818, 690)]
    d.polygon(_pts(upper), fill=rgb)
    d.rounded_rectangle([165 * SS, 670 * SS, 830 * SS, 735 * SS], radius=26 * SS, fill=(246, 244, 240))
    d.line(_pts([(170, 700), (825, 700)]), fill=(215, 210, 200), width=4 * SS)
    for i in range(5):
        x = 440 + i * 38
        d.line(_pts([(x, 545 - i * 20), (x + 40, 575 - i * 20)]), fill=(250, 250, 250), width=7 * SS)
    d.arc(_pts([(330, 520), (760, 760)])[0] + _pts([(760, 760)])[0], 200, 300, fill=_shade(rgb, 0.45), width=12 * SS)


def draw_heel(d, rgb, wedge=False, sandal=False):
    vamp = [(150, 705), (230, 660), (360, 632), (470, 634), (560, 600), (650, 525), (720, 455),
            (775, 445), (785, 478), (762, 505), (700, 528), (610, 605), (525, 690), (485, 708), (150, 708)]
    sole_line = [(150, 712), (480, 712), (560, 650), (650, 560), (760, 505)]
    if wedge:
        d.polygon(_pts([(480, 712), (560, 650), (650, 560), (770, 505), (790, 720), (480, 722)]), fill=(196, 160, 112))
    else:
        d.polygon(_pts([(738, 500), (772, 500), (760, 722), (749, 722)]), fill=_shade(rgb, -0.5))
    d.line(_pts(sole_line), fill=_shade(rgb, -0.55), width=12 * SS)
    if sandal:
        for (a, b) in [((250, 700), (320, 610)), ((380, 705), (470, 600)), ((640, 560), (740, 440))]:
            d.line(_pts([a, b]), fill=rgb, width=26 * SS)
        d.line(_pts([(600, 600), (780, 470)]), fill=rgb, width=14 * SS)
    else:
        d.polygon(_pts(vamp), fill=rgb)
        d.line(_pts([(470, 634), (560, 600), (650, 525), (720, 455)]), fill=_shade(rgb, -0.35), width=8 * SS)


def draw_boot(d, rgb):
    shape = [(170, 700), (180, 640), (260, 602), (400, 578), (530, 545), (548, 215), (770, 205),
             (790, 560), (800, 700)]
    d.polygon(_pts(shape), fill=rgb)
    d.rounded_rectangle([548 * SS, 205 * SS, 770 * SS, 245 * SS], radius=8 * SS, fill=_shade(rgb, -0.3))
    d.line(_pts([(560, 260), (565, 540)]), fill=_shade(rgb, -0.3), width=5 * SS)
    _sole(d, rgb, y=722)
    d.rectangle([700 * SS, 720 * SS, 800 * SS, 760 * SS], fill=_shade(rgb, -0.6))


def draw_mule(d, rgb):
    d.line(_pts([(150, 712), (480, 712), (620, 650), (780, 640)]), fill=_shade(rgb, -0.55), width=14 * SS)
    d.polygon(_pts([(700, 650), (780, 645), (775, 735), (715, 735)]), fill=_shade(rgb, -0.5))
    vamp = [(150, 705), (220, 640), (330, 600), (450, 590), (520, 610), (540, 700)]
    d.polygon(_pts(vamp), fill=rgb)


def draw_bag(d, rgb):
    d.arc(_pts([(370, 230), (630, 520)])[0] + _pts([(630, 520)])[0], 180, 360, fill=_shade(rgb, -0.3), width=26 * SS)
    body = [(270, 430), (730, 430), (770, 730), (230, 730)]
    d.polygon(_pts(body), fill=rgb)
    d.polygon(_pts([(270, 430), (730, 430), (700, 560), (300, 560)]), fill=_shade(rgb, -0.18))
    d.rounded_rectangle([470 * SS, 540 * SS, 530 * SS, 585 * SS], radius=8 * SS, fill=(201, 161, 91))


def draw_clutch(d, rgb):
    d.rounded_rectangle([200 * SS, 470 * SS, 800 * SS, 700 * SS], radius=36 * SS, fill=rgb)
    d.polygon(_pts([(205, 480), (795, 480), (500, 620)]), fill=_shade(rgb, -0.2))
    d.ellipse([480 * SS, 595 * SS, 520 * SS, 635 * SS], fill=(201, 161, 91))


DRAWERS = {
    "loafer": draw_loafer,
    "espadrille": lambda d, c: draw_loafer(d, c, rope=True),
    "sneaker": draw_sneaker,
    "heel": draw_heel,
    "wedge": lambda d, c: draw_heel(d, c, wedge=True),
    "sandal": lambda d, c: draw_heel(d, c, sandal=True),
    "boot": draw_boot,
    "mule": draw_mule,
    "bag": draw_bag,
    "clutch": draw_clutch,
}


def _render_object(kind: str, color_hex: str) -> Image.Image:
    size = 1000 * SS
    layer = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    DRAWERS[kind](ImageDraw.Draw(layer), _hex(color_hex))
    # soft top-light: brighten the top of the object
    alpha = layer.getchannel("A")
    grad = Image.linear_gradient("L").resize((size, size)).point(lambda v: int((255 - v) * 0.22))
    light = Image.new("RGBA", (size, size), (255, 255, 255, 0))
    light.putalpha(ImageChops.multiply(grad, alpha))
    return Image.alpha_composite(layer, light)


def render(kind: str, color_hex: str, *, variant: int = 0, size=(900, 900), seed: int = 0) -> bytes:
    """variant 0 = main view, 1 = mirrored on another tone, 2 = close-up detail."""
    rnd = random.Random(seed + variant)
    bg = _hex(BACKGROUNDS[(seed + variant) % len(BACKGROUNDS)])
    obj = _render_object(kind, color_hex)
    if variant == 1:
        obj = obj.transpose(Image.Transpose.FLIP_LEFT_RIGHT)

    canvas = Image.new("RGBA", obj.size, bg + (255,))
    # floor shadow
    shadow = Image.new("L", obj.size, 0)
    ImageDraw.Draw(shadow).ellipse([200 * SS, 705 * SS, 820 * SS, 765 * SS], fill=70)
    shadow = shadow.filter(ImageFilter.GaussianBlur(18 * SS))
    canvas.paste((0, 0, 0, 255), mask=shadow)
    canvas = Image.alpha_composite(canvas, obj)

    if variant == 2:
        cx, cy = rnd.choice([(380, 560), (620, 560), (500, 520)])
        half = 300
        canvas = canvas.crop(((cx - half) * SS, (cy - half) * SS, (cx + half) * SS, (cy + half) * SS))
    else:
        # centre the object (plus its shadow) in a square frame with breathing room
        x0, y0, x1, y1 = obj.getbbox() or (0, 0, *obj.size)
        y1 = max(y1, 765 * SS)
        side = int(max(x1 - x0, y1 - y0) * 1.38)
        framed = Image.new("RGBA", (side, side), bg + (255,))
        framed.paste(canvas, (side // 2 - (x0 + x1) // 2, side // 2 - (y0 + y1) // 2))
        canvas = framed

    out = canvas.convert("RGB").resize(_fit(canvas.size, size), Image.Resampling.LANCZOS)
    if out.size != size:  # letterbox/centre-crop to requested aspect
        out = _cover(out, size)
    buf = io.BytesIO()
    out.save(buf, "WEBP", quality=86)
    return buf.getvalue()


def _fit(src, dst):
    scale = max(dst[0] / src[0], dst[1] / src[1])
    return int(src[0] * scale), int(src[1] * scale)


def _cover(img: Image.Image, size) -> Image.Image:
    w, h = img.size
    left, top = (w - size[0]) // 2, (h - size[1]) // 2
    return img.crop((left, top, left + size[0], top + size[1]))


def render_banner(kinds_colors: list[tuple[str, str]], bg_from: str, bg_to: str, size=(1600, 760)) -> bytes:
    """Wide hero image: a gradient with 2-3 products arranged on the right."""
    w, h = size
    base = Image.new("RGB", size, _hex(bg_from))
    grad = Image.linear_gradient("L").rotate(90).resize(size)
    base = Image.composite(Image.new("RGB", size, _hex(bg_to)), base, grad).convert("RGBA")
    slots = [(0.50, 0.12, 0.62), (0.70, 0.30, 0.55), (0.30, 0.38, 0.45)]
    for (kind, color), (fx, fy, fs) in zip(kinds_colors, slots):
        obj = _render_object(kind, color)
        side = int(h * fs * 1.6)
        obj = obj.resize((side, side), Image.Resampling.LANCZOS)
        shadow = Image.new("L", obj.size, 0)
        ImageDraw.Draw(shadow).ellipse(
            [int(side * 0.2), int(side * 0.705), int(side * 0.82), int(side * 0.765)], fill=60
        )
        shadow = shadow.filter(ImageFilter.GaussianBlur(side // 60))
        x, y = int(w * fx), int(h * fy)
        base.paste((0, 0, 0, 255), (x, y), mask=shadow)
        base.alpha_composite(obj, (x, y))
    buf = io.BytesIO()
    base.convert("RGB").save(buf, "WEBP", quality=85)
    return buf.getvalue()
