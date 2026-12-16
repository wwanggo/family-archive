"""Optimise the 20 family photos for the site.

- EXIF orientation applied (exif_transpose)
- long side capped at 1400px, JPEG quality 84, progressive
- albums written to img/albums/<album>/pNN.jpg
- hero portrait cropped 4:5 from IMG_8148 -> img/hero-portrait.jpg
"""
import json
import os
import sys

from PIL import Image, ImageOps

SRC = "../attachments/2026-12-16"

# album id -> ordered list of (source file prefix, caption)
ALBUMS = {
    "sea-horizon": [
        ("IMG_8763", "손을 놓지 않은 채로, 해가 지는 쪽"),
        ("IMG_8723", "절벽 끝에서 오래 서 있던 아이"),
        ("IMG_8757", "사진을 찍는 사람도 사진이 된다"),
        ("IMG_8148", "평상에 마주 앉아, 아무 말 없이"),
    ],
    "water-sun": [
        ("129094", "물 밖으로 나오기 싫은 얼굴"),
        ("128848", "흐린 날에도 물은 파랬다"),
        ("IMG_5617", "모래성은 다음 파도까지"),
    ],
    "blue-rooms": [
        ("IMG_8644", "고래상어가 지나갈 때까지"),
        ("IMG_8391", "천장까지 바다인 복도"),
        ("IMG_8128", "공원의 불빛 아래에서 읽는 책"),
        ("IMG_7756", "바다가 걸린 방, 소리만 남기고"),
    ],
    "table-bowls": [
        ("IMG_8815", "한 그릇 앞에서 말수가 줄어든다"),
        ("IMG_9124", "김이 오르는 동안이 제일 좋다"),
        ("IMG_9038", "초록을 한 번 더"),
        ("IMG_9121", "여행지에서 산 것들의 자리"),
    ],
    "street-gallery": [
        ("IMG_8918", "낮은 담장, 높은 하늘"),
        ("IMG_8914", "가게 앞에서 잠깐 멈춘 손"),
        ("IMG_8397", "붉은 협곡을 손잡고 건너는 법"),
        ("IMG_7545", "마음에 든 것을 찍어 두는 사람"),
        ("IMG_7837", "내리막에서만 보이는 표정"),
    ],
}

HERO_FROM = "IMG_8148"


def find(prefix):
    for name in os.listdir(SRC):
        if name.startswith(prefix + "-") or name.startswith(prefix + "."):
            return os.path.join(SRC, name)
    raise SystemExit("missing source for " + prefix)


def load(path, max_side=1400, quality=84):
    img = Image.open(path)
    img = ImageOps.exif_transpose(img)
    if img.mode not in ("RGB", "L"):
        img = img.convert("RGB")
    w, h = img.size
    scale = min(1.0, max_side / max(w, h))
    if scale < 1.0:
        img = img.resize((round(w * scale), round(h * scale)), Image.LANCZOS)
    return img


def save(img, path, quality=84):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    img.save(path, "JPEG", quality=quality, optimize=True, progressive=True)


def main():
    manifest = {}
    for album, items in ALBUMS.items():
        manifest[album] = []
        for i, (prefix, cap) in enumerate(items, start=1):
            img = load(find(prefix))
            out = "img/albums/%s/p%02d.jpg" % (album, i)
            save(img, out)
            manifest[album].append({"file": out, "w": img.size[0], "h": img.size[1], "cap": cap})
            print(album, out, img.size)

    # hero: 4:5 crop of the beach platform frame, focus on the two figures
    src = load(find(HERO_FROM), max_side=2400)
    w, h = src.size
    target_ratio = 4 / 5
    if w / h > target_ratio:
        new_w = int(h * target_ratio)
        left = int((w - new_w) * 0.5)
        src = src.crop((left, 0, left + new_w, h))
    else:
        new_h = int(w / target_ratio)
        top = int((h - new_h) * 0.34)
        src = src.crop((0, top, w, top + new_h))
    src = src.resize((1120, 1400), Image.LANCZOS)
    save(src, "img/hero-portrait.jpg", quality=86)
    print("hero", src.size)

    json.dump(manifest, open("tools/photo-manifest.json", "w"), ensure_ascii=False, indent=2)


if __name__ == "__main__":
    main()
