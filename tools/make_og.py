"""Share card (1200x630) in the same grey / charcoal / iris language.

Run from the repo root: python3 tools/make_og.py
Output: img/og-image.jpg
"""
from PIL import Image, ImageDraw, ImageFilter, ImageFont

W, H = 1200, 630
BG = (153, 157, 158)
INK = (28, 29, 32)
LIGHT = (208, 211, 211)
IRIS = (69, 92, 233)

BOLD = "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf"
MONO = "/usr/share/fonts/truetype/liberation/LiberationMono-Regular.ttf"


def draw_tracked(draw, xy, text, font, fill, tracking):
    """Draw text with extra letter spacing (negative tightens)."""
    x, y = xy
    for ch in text:
        draw.text((x, y), ch, font=font, fill=fill)
        x += draw.textlength(ch, font=font) + tracking
    return x


def main():
    img = Image.new("RGB", (W, H), BG)

    # soft studio light from the upper left
    glow = Image.new("L", (W, H), 0)
    gd = ImageDraw.Draw(glow)
    for i in range(60, 0, -1):
        t = i / 60
        gd.ellipse(
            [W * 0.26 - 620 * t, H * 0.10 - 520 * t, W * 0.26 + 620 * t, H * 0.10 + 520 * t],
            fill=int(120 * (1 - t) ** 1.2),
        )
    glow = glow.filter(ImageFilter.GaussianBlur(80))
    img = Image.composite(Image.new("RGB", (W, H), LIGHT), img, glow)

    d = ImageDraw.Draw(img)
    tiny = ImageFont.truetype(MONO, 18)
    big = ImageFont.truetype(BOLD, 152)

    draw_tracked(d, (64, 54), "OUR FAMILY ARCHIVE", tiny, (60, 62, 65), 4.4)
    d.ellipse([W - 86, 56, W - 62, 80], fill=IRIS)

    draw_tracked(d, (58, 246), "OUR FAMILY", big, INK, -6)
    draw_tracked(d, (58, 392), "ARCHIVE", big, INK, -6)

    draw_tracked(d, (64, H - 50), "LIFE  ·  TRAVEL  ·  DAYS", tiny, (72, 74, 77), 4.4)

    img.save("img/og-image.jpg", quality=90, optimize=True, progressive=True)
    print("wrote img/og-image.jpg", img.size)


if __name__ == "__main__":
    main()
