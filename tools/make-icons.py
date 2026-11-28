#!/usr/bin/env python3
"""Builds every Melune icon from the official emblem (branding/melune-emblem-source.png).

The emblem is never redrawn. Its soft luminance is used as the alpha of a flat ivory fill, so edges
stay anti-aliased and the background becomes true #000000 (the source background is #010001-ish noise).
Only crop, uniform scale and padding are applied: aspect ratio is always the source's.
Run: python3 tools/make-icons.py   (needs Pillow + numpy)"""
import os, sys, numpy as np
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'branding', 'melune-emblem-source.png')
IVORY = (229, 220, 212)          # sampled from the source emblem
THRESH = 60                      # pixel is "emblem" above this luminance (used only to find the bounding box)

src = Image.open(SRC).convert('RGB')
lum = np.array(src.convert('L')).astype(float)
ys, xs = np.where(lum > THRESH)
x0, y0, x1, y1 = xs.min(), ys.min(), xs.max() + 1, ys.max() + 1
PAD = 6
x0, y0, x1, y1 = x0 - PAD, y0 - PAD, x1 + PAD, y1 + PAD
crop = lum[y0:y1, x0:x1]
# rescale luminance so black=0 and the ivory fill=255; anti-aliasing is preserved
lo, hi = 3.0, float(np.percentile(lum[lum > 150], 50))
alpha = np.clip((crop - lo) / (hi - lo), 0, 1)
alpha_img = Image.fromarray((alpha * 255).astype(np.uint8), 'L')
EW, EH = alpha_img.size           # emblem box incl. padding
# distance of the farthest emblem pixel from the box centre (px, source scale), for safe-zone fitting
yy, xx = np.where(alpha > .08)
FAR = float(np.hypot(xx - EW / 2, yy - EH / 2).max())

def emblem(height_px):
    """Emblem alpha scaled uniformly so its box is height_px tall."""
    s = height_px / EH
    return alpha_img.resize((max(1, round(EW * s)), max(1, round(EH * s))), Image.LANCZOS)

def place(canvas_px, emblem_h, bg=(0, 0, 0, 255), fill=IVORY):
    im = Image.new('RGBA', (canvas_px, canvas_px), bg)
    a = emblem(emblem_h)
    layer = Image.new('RGBA', a.size, fill + (0,)); layer.putalpha(a)
    im.alpha_composite(layer, ((canvas_px - a.width) // 2, (canvas_px - a.height) // 2))
    return im

def fit_circle(canvas_px, radius_frac):
    """Emblem box height such that the farthest emblem pixel sits on a circle of radius_frac*canvas."""
    return canvas_px * radius_frac * EH / FAR

def save(im, rel, mode='RGBA'):
    p = os.path.join(ROOT, rel); os.makedirs(os.path.dirname(p), exist_ok=True)
    (im if mode == 'RGBA' else im.convert(mode)).save(p, optimize=True); return rel

out = []
# ---- Web / PWA ----
out.append(save(place(512, fit_circle(512, .39)).convert('RGB'), 'pwa/icon-512.png', 'RGB'))      # purpose "any"
out.append(save(place(192, fit_circle(192, .39)).convert('RGB'), 'pwa/icon-192.png', 'RGB'))
out.append(save(place(512, fit_circle(512, .36)).convert('RGB'), 'pwa/icon-maskable-512.png', 'RGB'))  # inside the 80% safe circle
out.append(save(place(192, fit_circle(192, .36)).convert('RGB'), 'pwa/icon-maskable-192.png', 'RGB'))
out.append(save(place(180, fit_circle(180, .40)).convert('RGB'), 'pwa/apple-touch-icon.png', 'RGB'))
out.append(save(place(1024, fit_circle(1024, .39)).convert('RGB'), 'branding/melune-icon-1024.png', 'RGB'))
fav = {}
for n in (16, 32, 48):                                 # favicons fill more of the canvas so the emblem survives
    fav[n] = place(n * 4, round(n * 4 * .90)).resize((n, n), Image.LANCZOS).convert('RGB')
    out.append(save(fav[n], f'pwa/favicon-{n}.png', 'RGB'))
fav[48].save(os.path.join(ROOT, 'pwa/favicon.ico'), sizes=[(16, 16), (32, 32), (48, 48)]); out.append('pwa/favicon.ico')
# favicon.svg wraps the real emblem raster so no vector redraw exists anywhere
import base64, io
buf = io.BytesIO(); place(256, round(256 * .86)).convert('RGB').save(buf, 'PNG', optimize=True)
svg = ('<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 256 256" width="256" height="256">'
       '<title>Melune</title><image width="256" height="256" href="data:image/png;base64,%s"/></svg>\n') % base64.b64encode(buf.getvalue()).decode()
open(os.path.join(ROOT, 'pwa/icon.svg'), 'w').write(svg); out.append('pwa/icon.svg')
# splash emblem (transparent, ivory) for the web loading screen and About
sp = Image.new('RGBA', emblem(240).size, IVORY + (0,)); sp.putalpha(emblem(240)); out.append(save(sp, 'pwa/emblem.png'))
_es=Image.open(os.path.join(ROOT,'pwa/emblem.png')); out.append(save(_es.resize((round(_es.width*160/_es.height),160),Image.LANCZOS),'pwa/emblem-small.png'))

# ---- Android ----
# adaptive icon: 108dp canvas; the launcher mask may hide everything outside a 72dp circle; 66dp is the guaranteed-safe circle.
DENS = {'mdpi': 1, 'hdpi': 1.5, 'xhdpi': 2, 'xxhdpi': 3, 'xxxhdpi': 4}
for d, k in DENS.items():
    fg = round(108 * k)
    a = emblem(fit_circle(fg, 33 / 108 * .96))
    layer = Image.new('RGBA', (fg, fg), (0, 0, 0, 0)); fl = Image.new('RGBA', a.size, IVORY + (0,)); fl.putalpha(a)
    layer.alpha_composite(fl, ((fg - a.width) // 2, (fg - a.height) // 2))
    out.append(save(layer, f'android/res/drawable-{d}/ic_launcher_foreground.png'))
    mono = Image.new('RGBA', (fg, fg), (0, 0, 0, 0)); ml = Image.new('RGBA', a.size, (255, 255, 255, 0)); ml.putalpha(a)
    mono.alpha_composite(ml, ((fg - a.width) // 2, (fg - a.height) // 2))
    out.append(save(mono, f'android/res/drawable-{d}/ic_launcher_monochrome.png'))
    L = round(48 * k)   # legacy launcher icons (pre-API 26): full square / circle
    sq = place(L * 4, fit_circle(L * 4, .40)).resize((L, L), Image.LANCZOS)
    out.append(save(sq.convert('RGB'), f'android/res/mipmap-{d}/ic_launcher.png', 'RGB'))
    m = Image.new('L', (L * 4, L * 4), 0)
    from PIL import ImageDraw; ImageDraw.Draw(m).ellipse((0, 0, L * 4 - 1, L * 4 - 1), fill=255)
    rd = place(L * 4, fit_circle(L * 4, .40)); rd.putalpha(m)
    out.append(save(rd.resize((L, L), Image.LANCZOS), f'android/res/mipmap-{d}/ic_launcher_round.png'))
out.append(save(place(512, fit_circle(512, .39)).convert('RGB'), 'android/play-store-icon-512.png', 'RGB'))
spl = emblem(fit_circle(768, (192 / 288 / 2) * .96))   # Android 12 splash: icon sits in the central 2/3 circle
sl = Image.new('RGBA', (768, 768), (0, 0, 0, 0)); fl = Image.new('RGBA', spl.size, IVORY + (0,)); fl.putalpha(spl)
sl.alpha_composite(fl, ((768 - spl.width) // 2, (768 - spl.height) // 2)); out.append(save(sl, 'android/res/drawable-nodpi/splash_icon.png'))

def w(rel, txt):
    p = os.path.join(ROOT, rel); os.makedirs(os.path.dirname(p), exist_ok=True); open(p, 'w').write(txt); out.append(rel)
w('android/res/values/ic_launcher_background.xml', '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#000000</color>\n</resources>\n')
ad = ('<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n'
      '    <background android:drawable="@color/ic_launcher_background"/>\n    <foreground android:drawable="@drawable/ic_launcher_foreground"/>\n'
      '    <monochrome android:drawable="@drawable/ic_launcher_monochrome"/>\n</adaptive-icon>\n')
w('android/res/mipmap-anydpi-v26/ic_launcher.xml', ad); w('android/res/mipmap-anydpi-v26/ic_launcher_round.xml', ad)
print('\n'.join(out)); print('emblem box', EW, EH, 'far', round(FAR, 1))
