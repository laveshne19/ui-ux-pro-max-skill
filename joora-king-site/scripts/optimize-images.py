#!/usr/bin/env python3
"""
Make web-ready images for the Joora King site.

Usage:
  python scripts/optimize-images.py PHOTO [PHOTO ...] [--out assets] [--widths 480,960,1600]

For every photo (jpg, png or webp) this writes AVIF and WebP copies at each
width that is not larger than the original, named  <name>-<width>.avif / .webp
(for example kids-960.avif). Transparency is kept. It prints a ready-made
<picture> snippet so you can paste it into index.html.

Requires: pip install Pillow  (Pillow 10 or newer, which includes AVIF support)
"""
import argparse, os, sys
from PIL import Image

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('files', nargs='+')
    ap.add_argument('--out', default='assets')
    ap.add_argument('--widths', default='480,960,1600')
    ap.add_argument('--avif-quality', type=int, default=52)
    ap.add_argument('--webp-quality', type=int, default=80)
    a = ap.parse_args()
    widths = sorted({int(w) for w in a.widths.split(',')})
    os.makedirs(a.out, exist_ok=True)
    for f in a.files:
        name = os.path.splitext(os.path.basename(f))[0]
        im = Image.open(f)
        im = im.convert('RGBA' if ('A' in im.getbands()) else 'RGB')
        W, H = im.size
        use = [w for w in widths if w < W] + [W if W <= widths[-1] else widths[-1]]
        use = sorted(set(use))
        for w in use:
            h = round(H * w / W)
            r = im if w == W else im.resize((w, h), Image.LANCZOS)
            r.save(os.path.join(a.out, f'{name}-{w}.avif'), quality=a.avif_quality, speed=4)
            r.save(os.path.join(a.out, f'{name}-{w}.webp'), quality=a.webp_quality, method=6)
        srcset = lambda ext: ', '.join(f'assets/{name}-{w}.{ext} {w}w' for w in use)
        print(f'\n<picture>\n  <source type="image/avif" srcset="{srcset("avif")}" sizes="100vw">\n'
              f'  <img src="assets/{name}-{use[-1]}.webp" srcset="{srcset("webp")}" sizes="100vw" width="{W}" height="{H}" alt="" loading="lazy" decoding="async">\n</picture>')

if __name__ == '__main__':
    sys.exit(main())
