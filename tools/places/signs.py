"""Hand-painted style shop signs as textures. Run with ordinary Python: python signs.py <out folder> <Phudu.ttf> <text font.ttf>"""
import random
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

out, display, text = Path(sys.argv[1]), sys.argv[2], sys.argv[3]
out.mkdir(parents=True, exist_ok=True)

# name, size in pixels, ground, main colour, shadow colour, big words, small words
SIGNS = [
    ("ca-phe", (1536, 256), "#0f4b46", "#f6e7c6", "#d9472b", "CÀ PHÊ GÓC PHỐ", "đen đá  ·  sữa đá  ·  bạc xỉu"),
    ("nha-thuoc", (1280, 256), "#f4f1e6", "#1d7a4c", "#bfe0c4", "NHÀ THUỐC", "mở cửa 7 giờ đến 22 giờ"),
    ("tiem-may", (1024, 256), "#c8543a", "#fbe9cf", "#7c2418", "TIỆM MAY", "áo dài, sửa đồ"),
    ("com-tam", (1024, 256), "#f0b429", "#8c1c13", "#fff3cf", "CƠM TẤM", "sườn, bì, chả"),
    ("sua-xe", (1024, 256), "#1f4e79", "#ffffff", "#e2572b", "SỬA XE", "thay nhớt, vá vỏ"),
    ("bun-bo", (1024, 256), "#8c1c13", "#ffd76a", "#4d0c07", "BÚN BÒ HUẾ", ""),
    ("hoa-tuoi", (1024, 256), "#e9d3dc", "#8a2453", "#ffffff", "HOA TƯƠI", ""),
    ("tap-hoa", (1024, 256), "#2f7f86", "#fff2d0", "#123f44", "TẠP HÓA", "nước ngọt, bánh kẹo"),
    ("toc-nam", (768, 256), "#22252b", "#f4e6c8", "#c23a2c", "HỚT TÓC", ""),
    ("photo", (1024, 256), "#f6f3ea", "#c23a2c", "#e8c9b8", "PHOTO COPY", "in màu, đóng sách"),
    ("menu", (512, 768), "#173b35", "#f3e6c6", "#d9472b", "", ""),
]

rng = random.Random(4)


def font(path, size, weight=None):
    f = ImageFont.truetype(path, size)
    if weight:
        f.set_variation_by_axes([weight])
    return f


for name, (w, h), ground, main, shade, big, small in SIGNS:
    im = Image.new("RGB", (w, h), ground)
    d = ImageDraw.Draw(im)
    if name == "menu":
        d.text((w / 2, 70), "THỨC UỐNG", font=font(display, 74, 800), fill=main, anchor="mm")
        rows = [("Cà phê đen", "20"), ("Cà phê sữa", "25"), ("Bạc xỉu", "28"), ("Trà đá", "5"), ("Trà tắc", "20"), ("Nước dừa", "30"), ("Đá chanh", "20"), ("Sữa chua", "25")]
        for i, (a, b) in enumerate(rows):
            y = 160 + i * 72
            d.text((44, y), a, font=font(text, 42), fill=main, anchor="lm")
            d.text((w - 44, y), b, font=font(text, 42), fill=main, anchor="rm")
    else:
        size = 190 if not small else 158
        f = font(display, size, 900)
        while d.textlength(big, font=f) > w * 0.9:
            size -= 6
            f = font(display, size, 900)
        y = h * (0.5 if not small else 0.41)
        for k in range(9, 0, -1):
            d.text((w / 2 + k, y + k), big, font=f, fill=shade, anchor="mm")
        d.text((w / 2, y), big, font=f, fill=main, anchor="mm")
        if small:
            d.text((w / 2, h * 0.84), small, font=font(text, 40), fill=main, anchor="mm")
    # paint that has seen some summers
    grain = Image.effect_noise((w // 4, h // 4), 60).resize((w, h), Image.BICUBIC).filter(ImageFilter.GaussianBlur(3)).convert("L")
    im = Image.composite(im, Image.blend(im, Image.new("RGB", (w, h), "#cfc3ab"), 0.3), grain.point(lambda v: 255 if v > 120 else 150 + v // 2))
    im.save(out / f"{name}.png")
