"""Генерує OG-картинки burcob (1200x630): бірюзовий фон #1F6F6B, лого-кобчик, вордмарк малими.
Запуск: python3 tools/og/make_og.py  (потрібні Pillow і шрифт Manrope variable у системі або MANROPE_TTF)
"""
import os
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
TTF = os.environ.get("MANROPE_TTF", "/usr/share/fonts/truetype/sand-box/google/Manrope/Manrope-VariableFont_wght.ttf")
W, H = 1200, 630
TEAL = (0x1F, 0x6F, 0x6B)
TEAL_DEEP = (0x18, 0x5B, 0x58)
CREAM = (0xFB, 0xF5, 0xEC)
MINT = (0xCF, 0xEA, 0xE6)

TEXT = {
    "uk": "Сайти, автоматизація,\nадмін-панелі та інтеграції",
    "en": "Websites, automation,\nadmin panels and integrations",
}


def font(size, wght):
    f = ImageFont.truetype(TTF, size)
    try:
        f.set_variation_by_axes([wght])
    except Exception:
        pass
    return f


def make(lang, out):
    img = Image.new("RGB", (W, H), TEAL)
    # м'який вертикальний перехід у межах бірюзи (без світіння)
    grad = Image.linear_gradient("L").resize((W, H))
    img = Image.composite(Image.new("RGB", (W, H), TEAL_DEEP), img, grad.point(lambda v: int(v * 0.55)))
    d = ImageDraw.Draw(img)

    # плитка з лого
    S, X, Y = 340, 96, (H - 340) // 2
    logo = Image.open(os.path.join(ROOT, "assets/logo.webp")).convert("RGB").resize((S, S), Image.LANCZOS)
    mask = Image.new("L", (S * 4, S * 4), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, S * 4 - 1, S * 4 - 1), radius=76 * 4, fill=255)
    mask = mask.resize((S, S), Image.LANCZOS)
    sh = Image.new("L", (W, H), 0)
    ImageDraw.Draw(sh).rounded_rectangle((X, Y + 14, X + S, Y + S + 14), radius=76, fill=90)
    sh = sh.filter(ImageFilter.GaussianBlur(18))
    img = Image.composite(Image.new("RGB", (W, H), (0x0E, 0x3B, 0x39)), img, sh)
    img.paste(logo, (X, Y), mask)
    d = ImageDraw.Draw(img)

    tx = X + S + 76
    d.rounded_rectangle((tx, 150, tx + 72, 156), radius=3, fill=MINT)
    fw = font(124, 700)
    d.text((tx - 4, 170), "burcob", font=fw, fill=CREAM)
    ft = font(38, 500)
    d.multiline_text((tx, 330), TEXT[lang], font=ft, fill=MINT, spacing=12)
    fu = font(30, 600)
    d.text((tx, 460), "burcob.online", font=fu, fill=CREAM)
    img.save(out, "JPEG", quality=88, optimize=True, progressive=True)


if __name__ == "__main__":
    make("uk", os.path.join(ROOT, "assets/og-uk.jpg"))
    make("uk", os.path.join(ROOT, "assets/og.jpg"))
    make("en", os.path.join(ROOT, "assets/og-en.jpg"))
    print("ok")
