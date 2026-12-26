# -*- coding: utf-8 -*-
from PIL import Image, ImageDraw, ImageFont
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "icons"
OUT.mkdir(exist_ok=True)

def make(size, maskable=False):
    scale = 4
    S = size * scale
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    # background rounded square (or full square for maskable)
    if maskable:
        d.rectangle([0, 0, S, S], fill=(31, 77, 63, 255))
    else:
        r = int(S * 0.22)
        d.rounded_rectangle([0, 0, S - 1, S - 1], radius=r, fill=(31, 77, 63, 255))
    # subtle lighter circle
    pad = S * (0.16 if maskable else 0.10)
    d.ellipse([pad, pad, S - pad, S - pad], fill=(38, 92, 75, 255))
    # Chinese character
    font = ImageFont.truetype(r"C:/Windows/Fonts/msyhbd.ttc", int(S * (0.42 if maskable else 0.46)))
    text = "英"
    bbox = d.textbbox((0, 0), text, font=font)
    tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
    tx = (S - tw) / 2 - bbox[0]
    ty = (S - th) / 2 - bbox[1] - S * 0.03
    d.text((tx, ty), text, font=font, fill=(250, 247, 239, 255))
    # amber underline
    cw = S * 0.34
    y = ty + th + S * 0.07
    d.rounded_rectangle([(S - cw) / 2, y, (S + cw) / 2, y + S * 0.045],
                        radius=S * 0.022, fill=(214, 158, 74, 255))
    img = img.resize((size, size), Image.LANCZOS)
    return img

make(192).save(OUT / "icon-192.png")
make(512).save(OUT / "icon-512.png")
make(512, maskable=True).save(OUT / "icon-maskable-512.png")
print("icons written")
