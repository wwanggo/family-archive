"""Generate a monochrome studio-style family silhouette placeholder.

Run from the repo root:  python3 tools/make_hero.py
Output: img/hero-portrait.jpg (1400x1750, 4:5)
Overwrite that file with a real family photo of the same ratio later.
"""
from PIL import Image, ImageDraw, ImageFilter


W, H = 1400, 1750


def lerp(a, b, t):
    return a + (b - a) * t


def gradient(size, top, bottom):
    w, h = size
    img = Image.new("RGB", (1, h))
    px = img.load()
    for y in range(h):
        t = y / (h - 1)
        px[0, y] = tuple(int(round(lerp(top[i], bottom[i], t))) for i in range(3))
    return img.resize((w, h), Image.BICUBIC)


def quad(p0, p1, p2, steps=24):
    out = []
    for i in range(steps + 1):
        t = i / steps
        x = (1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0]
        y = (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1]
        out.append((x, y))
    return out


def bust(draw, cx, base_y, head_r, half_shoulder, torso_h, tone):
    """A shoulder-and-head silhouette with sloping shoulders."""
    top = base_y - torso_h
    neck_y = top - head_r * 0.15
    neck_w = head_r * 1.12
    tip_y = top + torso_h * 0.06
    shoulder_y = top + torso_h * 0.30

    pts = [(cx - half_shoulder, base_y + 60), (cx - half_shoulder, shoulder_y)]
    pts += quad(
        (cx - half_shoulder, shoulder_y),
        (cx - half_shoulder * 0.66, tip_y - torso_h * 0.10),
        (cx - neck_w * 0.55, neck_y),
    )
    pts += quad(
        (cx + neck_w * 0.55, neck_y),
        (cx + half_shoulder * 0.66, tip_y - torso_h * 0.10),
        (cx + half_shoulder, shoulder_y),
    )
    pts += [(cx + half_shoulder, base_y + 60)]
    draw.polygon(pts, fill=tone)

    # neck
    draw.rounded_rectangle(
        [cx - neck_w / 2, neck_y - head_r * 0.25, cx + neck_w / 2, neck_y + head_r * 0.9],
        radius=neck_w * 0.45,
        fill=tone,
    )
    # head, very slightly oval
    hy = neck_y - head_r * 0.72
    draw.ellipse(
        [cx - head_r * 0.94, hy - head_r * 1.06, cx + head_r * 0.94, hy + head_r * 1.04],
        fill=tone,
    )


def main():
    bg = gradient((W, H), (191, 194, 194), (124, 128, 129))

    # soft key light from the upper left, like a studio softbox
    light = Image.new("L", (W, H), 0)
    ld = ImageDraw.Draw(light)
    for i in range(80, 0, -1):
        r = int(H * 1.0 * i / 80)
        val = int(56 * (1 - i / 80) ** 1.5)
        ld.ellipse(
            [W * 0.30 - r * 0.9, H * 0.26 - r, W * 0.30 + r * 0.9, H * 0.26 + r],
            fill=val,
        )
    light = light.filter(ImageFilter.GaussianBlur(110))
    bg = Image.composite(Image.new("RGB", (W, H), (225, 227, 226)), bg, light)

    base_y = int(H * 1.02)

    figures = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    fd = ImageDraw.Draw(figures)

    # right adult first, left adult, then the child in front
    bust(fd, W * 0.672, base_y, 122, 392, 1060, (37, 39, 44, 255))
    bust(fd, W * 0.330, base_y, 130, 408, 1110, (32, 34, 38, 255))
    bust(fd, W * 0.503, base_y + 10, 96, 286, 880, (27, 29, 33, 255))

    figures = figures.filter(ImageFilter.GaussianBlur(3.4))

    # rim light: pale copy shifted up-left, sitting behind the dark bodies
    rim = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    rim.paste(figures, (-7, -9), figures)
    rim = rim.filter(ImageFilter.GaussianBlur(14))
    canvas = bg.copy()
    canvas.paste(Image.new("RGB", (W, H), (207, 210, 209)), (0, 0), rim)
    canvas.paste(figures, (0, 0), figures)

    # soft contact shadow on the studio floor
    shadow = Image.new("L", (W, H), 0)
    sd = ImageDraw.Draw(shadow)
    sd.ellipse([W * 0.12, H * 0.94, W * 0.90, H * 1.06], fill=80)
    shadow = shadow.filter(ImageFilter.GaussianBlur(70))
    canvas = Image.composite(Image.new("RGB", (W, H), (78, 81, 82)), canvas, shadow)

    # film grain
    noise = Image.effect_noise((W, H), 13).convert("L")
    canvas = Image.blend(canvas, Image.merge("RGB", (noise, noise, noise)), 0.05)

    # vignette
    vig = Image.new("L", (W, H), 0)
    vd = ImageDraw.Draw(vig)
    vd.ellipse([-W * 0.30, -H * 0.24, W * 1.30, H * 1.28], fill=255)
    vig = vig.filter(ImageFilter.GaussianBlur(170))
    canvas = Image.composite(canvas, Image.new("RGB", (W, H), (106, 110, 111)), vig)

    canvas.convert("RGB").save("img/hero-portrait.jpg", quality=88, optimize=True, progressive=True)
    print("wrote img/hero-portrait.jpg", canvas.size)


if __name__ == "__main__":
    main()
