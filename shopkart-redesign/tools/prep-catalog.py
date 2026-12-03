#!/usr/bin/env python3
"""
Pull the live Shop Kart catalogue (WooCommerce Store API), clean it and make
web-ready product images.

    python3 tools/prep-catalog.py [--site https://shop-kart.com]

Writes src/data/catalog.json and src/images/products/*.webp.
Needs: pip install Pillow
"""
import argparse, html, io, json, os, re, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UA = {'User-Agent': 'Mozilla/5.0 (catalog-prep)'}

def get(url, binary=False):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=60) as r:
        data = r.read()
    return data if binary else json.loads(data)

TYPOS = [
    (r'\bPowebank\b', 'Powerbank'), (r'\bUniversl+y\b', 'Universally'), (r'\bUniversaly\b', 'Universally'),
    (r'\bspalsh\b', 'splash'), (r'\bTransparecy\b', 'Transparency'), (r'\bSatelite\b', 'Satellite'),
    (r'\bRubbersied\b', 'Rubberised'), (r'\bCalender\b', 'Calendar'), (r'\bEndearvour\b', 'Endeavour'),
    (r'\bUpto\b', 'Up to'), (r'\bupto\b', 'up to'), (r'\bMagsafe\b', 'MagSafe'), (r'InstachargeTM', 'Instacharge™'),
    (r'\bBoAt\b', 'boAt'), (r'\bBoat\b', 'boAt'), (r'\bBtv5\.3\b', 'BT v5.3'), (r'\bEnx\b', 'ENx'),
    (r'\bTru Sync\b', 'Tru Sync'),
]
def fix(s):
    for a, b in TYPOS: s = re.sub(a, b, s)
    return s

def text_lines(h):
    h = re.sub(r'</(li|p|div|h\d|ul|tr)>', '\n', h or '')
    h = re.sub(r'<br\s*/?>', '\n', h)
    h = re.sub(r'<[^>]+>', '', h)
    out = []
    for l in html.unescape(h).split('\n'):
        l = re.sub(r'\s+', ' ', l).strip()
        if l: out.append(fix(l))
    return out

# Descriptions that clearly belong to another product (business headset text on a speaker and on earbuds).
MISMATCHED = {61, 30}

def parse(p):
    lines = text_lines(p['description'] or p['short_description'])
    features, specs, about = [], [], []
    for l in lines:
        if re.match(r'^(product features|key features)\b[:\-\s]*$', l, re.I): continue
        m = re.match(r'^([A-Za-z][A-Za-z0-9 /&\-]{1,28}):\s*(.+)$', l)
        if m and len(m.group(2)) <= 70 and len(l) <= 100:
            specs.append([m.group(1).strip(), m.group(2).strip()])
        elif m and len(m.group(2)) > 70:
            features.append({'t': m.group(1).strip(), 'd': m.group(2).strip()})
        elif len(l) <= 90:
            features.append({'t': l.rstrip('.')})
        else:
            about.append(l)
    # key: value specs that are really marketing features (e.g. Key Features block) stay specs; drop noisy ones
    specs = [s for s in specs if s[0].lower() not in ('key features',)]
    if p['id'] in MISMATCHED: features, specs, about = [], [], []
    return features[:12], specs[:14], ' '.join(about)[:520]

def short_title(name, brand):
    n = html.unescape(name)
    n = fix(n)
    sub = ''
    m = re.split(r'\s+(?:W/|with|With)\s+', n, maxsplit=1)
    if len(n) > 46 and len(m) == 2:
        n, sub = m[0].strip(), m[1].strip()
    n = re.sub(r'\s*\([^)]*$', '', n).strip()   # drop an unclosed trailing bracket
    return n, sub

def matte_flat(im, max_spread=100):
    """Remove a flat studio backdrop (grey, soft vignette or pure black) by flood-filling from the border."""
    import numpy as np
    from scipy import ndimage as ndi
    a = np.asarray(im.convert('RGB')).astype(float)
    h, w, _ = a.shape
    border = np.concatenate([a[0], a[-1], a[:, 0], a[:, -1]])
    bg = np.median(border, axis=0)
    spread = np.abs(border - bg).max()
    lum = bg.mean()
    if lum > 232: return None                                   # white backdrops are blended with CSS instead
    if lum < 40 and spread > 40: return None                    # black only when nearly flat
    if spread > max_spread: return None                         # backdrop is not flat: leave the picture alone
    tol = 14 if spread <= 22 else (26 if spread <= 48 else 34)  # soft vignettes need a wider tolerance
    dist = np.abs(a - bg).max(axis=2)
    lab, n = ndi.label(dist <= tol)
    edge_labels = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    region = np.isin(lab, list(edge_labels))
    # enclosed gaps (inside a neckband loop, between plug pins) that match the backdrop almost exactly
    lab2, n2 = ndi.label(dist <= 5)
    if n2:
        sizes = ndi.sum(np.ones_like(dist), lab2, range(1, n2 + 1))
        for i, sz in enumerate(sizes, 1):
            if sz > 500 and i not in edge_labels: region |= (lab2 == i)
    band = ndi.binary_dilation(region, iterations=3)
    alpha = np.ones((h, w))
    ramp = np.clip((dist - 8) / (max(tol, 14) * 3 - 8), 0, 1)
    alpha[band] = ramp[band]
    alpha[region] = 0
    af = np.clip(alpha, 1e-3, 1)[..., None]
    c = np.where(alpha[..., None] < 1, (a - bg * (1 - af)) / af, a)
    c = np.clip(c, 0, 255)
    from PIL import Image as _I
    return _I.fromarray(np.dstack([c, alpha * 255]).astype('uint8'), 'RGBA')

def process_image(raw, out_path, primary=False, max_side=560):
    from PIL import ImageChops
    im = Image.open(io.BytesIO(raw))
    has_alpha = im.mode in ('RGBA', 'LA') or (im.mode == 'P' and 'transparency' in im.info)
    if has_alpha:
        im = im.convert('RGBA')
        if im.split()[3].getextrema()[0] >= 250: has_alpha = False
    if not has_alpha:
        im = im.convert('RGB')
        if primary:
            m = matte_flat(im)
            if m is not None:
                # some photos have a frame: after the first pass a flat panel can remain, so try once more, strictly
                bb = m.split()[3].point(lambda v: 255 if v > 12 else 0).getbbox()
                if bb:
                    ins = max(3, int(min(bb[2]-bb[0], bb[3]-bb[1]) * 0.02))
                    cr = m.crop((bb[0]+ins, bb[1]+ins, bb[2]-ins, bb[3]-ins)); flat = Image.new('RGB', cr.size, (168, 168, 168)); flat.paste(cr.convert('RGB'), mask=cr.split()[3])
                    m2 = matte_flat(flat, max_spread=22)
                    if m2 is not None: cr.putalpha(ImageChops.multiply(cr.split()[3], m2.split()[3]))
                    m = cr
                im, has_alpha = m, True
    if has_alpha:
        bbox = im.split()[3].point(lambda v: 255 if v > 12 else 0).getbbox()
    else:
        r, g, b = [c.point(lambda v: 255 if v < 244 else 0) for c in im.convert('RGB').split()]
        bbox = ImageChops.lighter(ImageChops.lighter(r, g), b).getbbox()
    if bbox:
        w, h = im.size; pad = int(max(bbox[2]-bbox[0], bbox[3]-bbox[1]) * 0.03)
        im = im.crop((max(0, bbox[0]-pad), max(0, bbox[1]-pad), min(w, bbox[2]+pad), min(h, bbox[3]+pad)))
    s = max(im.size)
    if s > max_side:
        k = max_side / s; im = im.resize((round(im.width*k), round(im.height*k)), Image.LANCZOS)
    im.save(out_path, 'WEBP', quality=86, method=6)
    return im.size, not has_alpha

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--site', default='https://shop-kart.com'); a = ap.parse_args()
    site = a.site.rstrip('/')
    products = []
    for page in (1, 2, 3, 4):
        try:
            d = get(f'{site}/wp-json/wc/store/v1/products?per_page=100&page={page}')
        except Exception: break
        if not d: break
        products += d
    print('products fetched:', len(products))
    out_img = os.path.join(ROOT, 'src/images/products'); os.makedirs(out_img, exist_ok=True)
    jobs = []
    for p in products:
        for i, im in enumerate(p['images'][:2]):
            jobs.append((p['id'], i, im['src']))
    def dl(j):
        pid, i, url = j
        try: return j, get(url, binary=True)
        except Exception as e: return j, None
    imgs = {}
    with ThreadPoolExecutor(8) as ex:
        for (pid, i, url), raw in ex.map(dl, jobs):
            if raw is None: print('image failed', pid, i); continue
            path = os.path.join(out_img, f'p{pid}-{i}.webp')
            size, opaque = process_image(raw, path, primary=(i == 0))
            dark = False
            if opaque:
                px = Image.open(path).convert('RGB').getpixel((3, 3)); dark = sum(px) / 3 < 40
            imgs[(pid, i)] = {'f': f'p{pid}-{i}.webp', 'w': size[0], 'h': size[1], 'opaque': opaque, 'dark': dark}
    cat_names = {'Fitness Tracker': 'Smartwatches'}
    catalog = []
    for p in products:
        brand = (p['brands'][0]['name'] if p['brands'] else 'Shop Kart')
        brand = {'Boat': 'boAt'}.get(brand, brand)
        cat = html.unescape(p['categories'][0]['name']) if p['categories'] else 'Other'
        tag = 'Fitness tracker' if cat == 'Fitness Tracker' else ''
        cat = cat_names.get(cat, cat)
        title, sub = short_title(p['name'], brand)
        features, specs, about = parse(p)
        pics = [imgs[(p['id'], i)] for i in range(2) if (p['id'], i) in imgs]
        if not pics: continue
        catalog.append({
            'id': p['id'], 'slug': p['slug'], 'name': title, 'sub': sub, 'brand': brand,
            'cat': cat, 'tag': tag, 'price': int(p['prices']['price']) // 100,
            'inStock': bool(p['is_in_stock']), 'features': features, 'specs': specs, 'about': about, 'img': pics,
            'orig': p['permalink'],
        })
    json.dump(catalog, open(os.path.join(ROOT, 'src/data/catalog.json'), 'w'), ensure_ascii=False, indent=1)
    print('catalog written:', len(catalog))

if __name__ == '__main__':
    sys.exit(main())
