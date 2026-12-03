#!/usr/bin/env python3
"""Make the Shop Kart favicon set and the 1200x630 social share card. Needs Pillow."""
import json, os
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'src/images/brand'); os.makedirs(OUT, exist_ok=True)
INK, VOLT = (10, 13, 20), (198, 244, 50)
BOLT = [(17.5, 5.5), (8.5, 18), (14.5, 18), (13.5, 26.5), (23, 14), (17, 14), (17.5, 5.5)]   # same path as the logo, 32x32 grid

def tile(size, radius_frac=0.28):
    S = 4; n = size * S
    im = Image.new('RGBA', (n, n), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.rounded_rectangle([0, 0, n - 1, n - 1], radius=int(n * radius_frac), fill=VOLT + (255,))
    d.polygon([(x / 32 * n, y / 32 * n) for x, y in BOLT], fill=INK + (255,))
    return im.resize((size, size), Image.LANCZOS)

for size, name, r in ((32, 'favicon-32.png', .28), (180, 'apple-touch-icon.png', 0), (192, 'icon-192.png', 0), (512, 'icon-512.png', 0)):
    t = tile(size, r) if r else tile(size, 0.0)
    t.save(os.path.join(OUT, name))
tile(48).save(os.path.join(OUT, 'favicon.ico'), sizes=[(16, 16), (32, 32), (48, 48)])

# social card
cat = json.load(open(os.path.join(ROOT, 'src/data/catalog.json')))
byid = {p['id']: p for p in cat}
SC = os.environ.get('FONT_DIR', os.path.join(ROOT, 'tools'))
W, H = 1200, 630
bg = Image.new('RGB', (W, H), (244, 245, 247))
glow = Image.new('RGB', (W, H), (0, 0, 0)); gd = ImageDraw.Draw(glow); gd.ellipse([620, -140, 1420, 660], fill=(150, 190, 20)); glow = glow.filter(ImageFilter.GaussianBlur(110))
bg = ImageChops.add(bg, glow).convert('RGBA')
def place(pid, cx, cy, h, rot=0):
    p = byid[pid]; im = Image.open(os.path.join(ROOT, 'src/images/products', p['img'][0]['f'])).convert('RGBA')
    k = h / im.height; im = im.resize((int(im.width * k), h), Image.LANCZOS)
    if rot: im = im.rotate(rot, expand=True, resample=Image.BICUBIC)
    sh = Image.new('RGBA', bg.size, (0, 0, 0, 0)); a = im.split()[3].point(lambda v: int(v * .35))
    blk = Image.new('RGBA', im.size, (10, 13, 20, 255)); sh.paste(blk, (cx - im.width // 2 + 10, cy - im.height // 2 + 26), a); sh = sh.filter(ImageFilter.GaussianBlur(16))
    bg.alpha_composite(sh); bg.alpha_composite(im, (cx - im.width // 2, cy - im.height // 2))
place(446, 940, 290, 470); place(305, 1090, 420, 300, -8); place(482, 760, 470, 250, 6)
d = ImageDraw.Draw(bg)
f = lambda name, s: ImageFont.truetype(os.path.join(SC, name), s)
try:
    bold = f('bric.ttf', 112); body = f('inter.ttf', 30)
except Exception:
    bold = ImageFont.load_default(); body = bold
t = tile(84); bg.alpha_composite(t, (72, 90))
d.text((176, 96), 'shop', font=bold if False else f('bric.ttf', 64), fill=INK)
w = d.textlength('shop', font=f('bric.ttf', 64))
d.rounded_rectangle([176 + w + 4, 100, 176 + w + 4 + d.textlength('kart', font=f('bric.ttf', 64)) + 22, 176], radius=16, fill=VOLT)
d.text((176 + w + 15, 96), 'kart', font=f('bric.ttf', 64), fill=INK)
d.text((72, 250), 'Gadgets that', font=f('bric.ttf', 96), fill=INK)
d.text((72, 350), 'keep up.', font=f('bric.ttf', 96), fill=INK)
d.text((74, 490), 'Earbuds. Smartwatches. Headphones. Power.', font=body, fill=(79, 88, 104))
d.rounded_rectangle([72, 540, 372, 596], radius=28, fill=INK); d.text((222, 568), 'Cash on delivery available', font=f('inter.ttf', 22), fill=(255, 255, 255), anchor='mm')
bg.convert('RGB').save(os.path.join(OUT, 'og-image.jpg'), quality=86, optimize=True, progressive=True)
print('brand assets written')
