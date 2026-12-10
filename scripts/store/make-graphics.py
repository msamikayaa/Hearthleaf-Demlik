"""Builds Play Store graphics from emulator screenshots.

Usage: python3 scripts/store/make-graphics.py <screens_dir>
Writes docs/store/graphics/feature-graphic.png (1024x500) and
phone-<n>-<lang>.png (1080x1920) with captions in EN and TR.
"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'docs/store/graphics'
BG = (246, 239, 228)
INK = (43, 33, 27)
TEA = (181, 101, 43)
BOLD = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
REG = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'

SHOTS = [
    ('05-brew-home', 'Put the phone down. Let the tea brew.', 'Telefonu bırak. Çay demlensin.'),
    ('23-village-built', 'Grow a cosy village, one cup at a time.', 'Köyünü bardak bardak büyüt.'),
    ('28-story-page', 'Every finished brew opens a story page.', 'Her dem bir hikâye sayfası açar.'),
    ('34-journal-calendar', 'See where your quiet time went.', 'Sakin zamanın nereye gitti, gör.'),
    ('35-journal-badges', 'Collect blends and badges.', 'Harman ve rozet topla.'),
]


def font(path, size):
    return ImageFont.truetype(path, size)


def wrap(draw, text, f, width):
    words, lines, cur = text.split(), [], ''
    for w in words:
        test = f'{cur} {w}'.strip()
        if draw.textlength(test, font=f) <= width:
            cur = test
        else:
            lines.append(cur)
            cur = w
    lines.append(cur)
    return lines


def phone(shot: Path, caption: str, out: Path):
    W, H = 1080, 1920
    img = Image.new('RGB', (W, H), BG)
    d = ImageDraw.Draw(img)
    f = font(BOLD, 64)
    y = 90
    for line in wrap(d, caption, f, W - 160):
        d.text((W / 2, y), line, font=f, fill=INK, anchor='ma')
        y += 80
    s = Image.open(shot).convert('RGB')
    scale = (H - y - 120) / s.height
    s = s.resize((int(s.width * scale), int(s.height * scale)))
    x = (W - s.width) // 2
    top = y + 60
    frame = Image.new('RGB', (s.width + 24, s.height + 24), INK)
    img.paste(frame, (x - 12, top - 12))
    img.paste(s, (x, top))
    img.save(out)


def feature(out: Path):
    W, H = 1024, 500
    img = Image.new('RGB', (W, H), BG)
    d = ImageDraw.Draw(img)
    icon = Image.open(ROOT / 'assets/icon.png').convert('RGBA').resize((360, 360))
    img.paste(icon, (60, 70), icon)
    d.text((470, 150), 'Semaver', font=font(BOLD, 96), fill=INK)
    d.text((474, 270), 'Phone-free focus,', font=font(REG, 44), fill=TEA)
    d.text((474, 325), 'one cup at a time.', font=font(REG, 44), fill=TEA)
    img.save(out)


def main():
    screens = Path(sys.argv[1])
    OUT.mkdir(parents=True, exist_ok=True)
    feature(OUT / 'feature-graphic.png')
    for i, (name, en, tr) in enumerate(SHOTS, 1):
        p = screens / f'{name}.png'
        if not p.exists():
            print('missing', p)
            continue
        phone(p, en, OUT / f'phone-{i}-en.png')
        phone(p, tr, OUT / f'phone-{i}-tr.png')
    print('done')


if __name__ == '__main__':
    main()
