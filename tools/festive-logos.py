"""Cut the festive logos (tools/festive-logos/<name>.webp, the owner's pictures of 7 December 2026) out of their dark
green background, for the wordmark on their days of the year (src/stub.js, festOn).

    python tools/festive-logos.py [debug folder] [name ...]


Letters: big flat cream areas (core), grown through smooth shaded cream (the shadow of the hat on the E), plus their
anti-aliased edge against the green. They are recoloured: ink for the light theme, cream for the dark.
Decorations keep their colours. Solid ones (hat, holly, roses) get soft edges against the green; glows (fireworks,
the heart ribbon's light) are unmixed from the green (colour to alpha). Where a decoration meets a letter, the
letter's share of the pixel is swapped for ink in the light version, so no cream rim is left.
Writes src/logo/<name>-light.webp and <name>-dark.webp cropped to the art, and prints the sizes the styles beside
.wordmark in game/edictum.html need (css.w is --fest-w in em, out is --fest-r). With a debug folder it also writes
each version over the page's paper, small and full size. Its numbers (the zones, the fur's box) fit these pictures:
a new picture needs its own. Pure Python with Pillow, about half a minute a picture."""
import os, sys, json
from collections import deque
from PIL import Image, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'tools', 'festive-logos', '%s.webp')
OUT = os.path.join(ROOT, 'src', 'logo')
DBG = sys.argv[1] if len(sys.argv) > 1 else None
ONLY = sys.argv[2:] or None
B = (2, 34, 32)
L = (245, 241, 233)
INK = (0x12, 0x29, 0x2a)
LD = tuple(L[i] - B[i] for i in range(3)); LD2 = sum(v * v for v in LD)
LUMB = .3 * B[0] + .59 * B[1] + .11 * B[2]
TEXT_EM = 3.59
OUT_W = 640
# name: glow zones (x0,y0,x1,y1) where light is unmixed from the green; 'all' = everywhere
FESTS = [('christmas', []), ('newyear', 'all'), ('valentine', [(1100, 0, 1990, 340), (770, 170, 910, 300)]),
         ('independence', [(815, 160, 930, 275)]), ('mexico', [])]
# a picture whose green and cream differ from the first three's (B, L above). Independence Day's file also carries
# a blurred, half-made transparency, which is ignored: its colours alone are a clean picture on the green
COLOURS = {'independence': ((1, 33, 26), (250, 242, 226)), 'mexico': ((2, 34, 32), (251, 244, 232))}
# pictures on a clear ground of their own (Mexico's): laid on the green first, so the same cutting applies
ON_GREEN = {'mexico'}
# flat cream that is not a letter: the Santa hat's fur, the bunting's white stripes (a component inside a box is dropped)
NOT_LETTER = {'christmas': [(160, 70, 505, 195)], 'independence': [(840, 460, 1170, 610)]}
# zones where clear pixels shut inside a decoration are made solid (Independence Day's bunting: its navy band)
HOLES = {'independence': [(840, 470, 1170, 610)]}
# the faintest glow kept, as alpha (a pale ring round the gold dot reads as dirt on the light page)
GLOW_MIN = {'independence': 0.2}
# how warm a pixel must be to count as the letters' cream when spreading along hairlines (snow is a cooler white)
WARM = {'christmas': 7, 'mexico': 15}
# letters whose cream is warmer than a white beside it (Mexico's ribbons): a bright pixel must be this warm (red minus
# blue) to be letter at all, and hairlines are followed however thin and faint
WARM_CORE = {'mexico': 15}
WARM_EDGE = {'mexico': 12}   # the same for a bright pixel at a letter's edge (the ribbon's white is 5-11, letters 15-19)
MIN_COMP = {'mexico': 200}   # a letter's piece cut off by a ribbon (the E's arm) is small
HAIRLINE = {'mexico'}

def clamp(v, lo=0.0, hi=1.0):
    return lo if v < lo else hi if v > hi else v

def flat(img):
    return list(img.get_flattened_data()) if hasattr(img, 'get_flattened_data') else list(img.getdata())

def c2a(c):
    """colour to alpha against the green: the least opaque colour that, over the green, gives c"""
    a = 0.0
    for k in range(3):
        if c[k] > B[k]: a = max(a, (c[k] - B[k]) / (255 - B[k]))
    return a

info = {}
B0, L0 = B, L
for name, glow in FESTS:
    B, L = COLOURS.get(name, (B0, L0))
    LD = tuple(L[i] - B[i] for i in range(3)); LD2 = sum(v * v for v in LD)
    LUMB = .3 * B[0] + .59 * B[1] + .11 * B[2]
    if ONLY and name not in ONLY: continue
    im = Image.open(SRC % name)
    if name in ON_GREEN:
        g = Image.new('RGBA', im.size, B + (255,)); g.alpha_composite(im.convert('RGBA')); im = g
    im = im.convert('RGB')
    W, H = im.size; N = W * H
    px = flat(im)
    lum = im.convert('L')
    rng5 = [a - b for a, b in zip(flat(lum.filter(ImageFilter.MaxFilter(5))), flat(lum.filter(ImageFilter.MinFilter(5))))]
    rng3 = [a - b for a, b in zip(flat(lum.filter(ImageFilter.MaxFilter(3))), flat(lum.filter(ImageFilter.MinFilter(3))))]
    A = [0.0] * N; RES = [0.0] * N; core = bytearray(N)
    for i, (r, g, b) in enumerate(px):
        v0, v1, v2 = r - B[0], g - B[1], b - B[2]
        a = (v0 * LD[0] + v1 * LD[1] + v2 * LD[2]) / LD2
        e0, e1, e2 = v0 - a * LD[0], v1 - a * LD[1], v2 - a * LD[2]
        A[i] = a; RES[i] = (e0 * e0 + e1 * e1 + e2 * e2) ** .5
        if ((r - L[0]) ** 2 + (g - L[1]) ** 2 + (b - L[2]) ** 2) < 169 and rng5[i] < 14 and r - b >= WARM_CORE.get(name, -999):
            core[i] = 1
    def nbrs(p):
        x = p % W
        if x: yield p - 1
        if x < W - 1: yield p + 1
        if p >= W: yield p - W
        if p < N - W: yield p + W
    # the big flat components are the letters
    seen = bytearray(N); letter = bytearray(N); sizes = []
    for s in range(N):
        if core[s] and not seen[s]:
            q = deque([s]); seen[s] = 1; comp = [s]
            while q:
                p = q.popleft()
                for n in nbrs(p):
                    if core[n] and not seen[n]:
                        seen[n] = 1; q.append(n); comp.append(n)
            sizes.append(len(comp))
            xs = [p % W for p in comp]; ys = [p // W for p in comp]
            inside = any(z[0] <= min(xs) and max(xs) <= z[2] and z[1] <= min(ys) and max(ys) <= z[3] for z in NOT_LETTER.get(name, []))
            if len(comp) >= MIN_COMP.get(name, 1000) and not inside:
                for p in comp: letter[p] = 1
    # grow them through smooth shaded cream (the hat's shadow on the E), up to 25 px
    q = deque((p, 0) for p in range(N) if letter[p])
    while q:
        p, dep = q.popleft()
        if dep >= 25: continue
        for n in nbrs(p):
            if not letter[n] and RES[n] < 22 and 0.3 < A[n] < 0.93 and rng3[n] < 16:
                letter[n] = 1; q.append((n, dep + 1))
    # and along warm cream, however thin (the hairlines): snow is a cool white, the fur stays out by its box
    boxes = NOT_LETTER.get(name, [])
    q = deque((p, 0) for p in range(N) if letter[p])
    while q:
        p, dep = q.popleft()
        if dep >= (200 if name in HAIRLINE else 40): continue
        for n in nbrs(p):
            if letter[n] or RES[n] >= 22 or A[n] <= (0.15 if name in HAIRLINE else 0.6): continue
            r, g, b = px[n]
            if (A[n] >= 0.85 or name not in HAIRLINE) and r - b < WARM.get(name, -999): continue
            x, y = n % W, n // W
            if any(z[0] <= x < z[2] and z[1] <= y < z[3] for z in boxes): continue
            letter[n] = 1; q.append((n, dep + 1))
    near5 = flat(Image.frombytes('L', (W, H), bytes(v * 255 for v in letter)).filter(ImageFilter.MaxFilter(11)))
    alpha = [0.0] * N; kind = bytearray(N); glowed = bytearray(N)   # kind 1 letter, 2 decoration
    col = [None] * N
    for i, c in enumerate(px):
        if letter[i]:
            alpha[i] = 1.0; kind[i] = 1; continue
        if near5[i] and RES[i] < 22 and A[i] > 0.03 and (A[i] < 0.85 or c[0] - c[2] >= WARM_EDGE.get(name, -999)):
            alpha[i] = clamp((A[i] - 0.03) / 0.92); kind[i] = 1; continue
        r, g, b = c
        v0, v1, v2 = r - B[0], g - B[1], b - B[2]
        d = (v0 * v0 + v1 * v1 + v2 * v2) ** .5
        x, y = i % W, i // W
        in_glow = glow == 'all' or any(z[0] <= x < z[2] and z[1] <= y < z[3] for z in glow)
        pigment = min(c[k] - B[k] for k in range(3)) < -10
        if in_glow and not pigment:
            glowed[i] = 1
            al = c2a(c) if d >= 26 else 0.0
            if al < GLOW_MIN.get(name, 0.06): al = 0.0
        else:
            lumc = .3 * r + .59 * g + .11 * b
            al = 0.0 if (lumc < LUMB + 3 and d < 45) else clamp((d - 26) / 44)
        if al <= 0: continue
        alpha[i] = al; kind[i] = 2
        col[i] = (clamp(B[0] + v0 / al, 0, 255), clamp(B[1] + v1 / al, 0, 255), clamp(B[2] + v2 / al, 0, 255))
    # whatever a solid decoration shuts in (the shadowed folds of the bunting's navy band) is part of it, however close
    # to the green it is
    for z in HOLES.get(name, []):
        zx0, zy0, zx1, zy1 = z; zw, zh = zx1 - zx0, zy1 - zy0
        clear = bytes(255 if alpha[(zy0 + k // zw) * W + zx0 + k % zw] < 0.999 and kind[(zy0 + k // zw) * W + zx0 + k % zw] != 1 else 0
                      for k in range(zw * zh))
        # the outside is flooded in past walls thickened by 2 px (so a pixel-wide gap in the rim does not let it in),
        # then given back the 2 px it could not reach
        wall = flat(Image.frombytes('L', (zw, zh), bytes(255 - v for v in clear)).filter(ImageFilter.MaxFilter(5)))
        out_ = bytearray(zw * zh)
        q = deque()
        for k in range(zw * zh):
            x, y = k % zw, k // zw
            if (x in (0, zw - 1) or y in (0, zh - 1)) and not wall[k]:
                out_[k] = 255; q.append(k)
        while q:
            k = q.popleft(); x, y = k % zw, k // zw
            for xx, yy in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
                if 0 <= xx < zw and 0 <= yy < zh:
                    n = yy * zw + xx
                    if not out_[n] and not wall[n]:
                        out_[n] = 255; q.append(n)
        out_ = flat(Image.frombytes('L', (zw, zh), bytes(out_)).filter(ImageFilter.MaxFilter(5)))
        for k in range(zw * zh):
            if clear[k] and not out_[k]:
                i = (zy0 + k // zw) * W + zx0 + k % zw
                alpha[i] = 1.0; kind[i] = 2; col[i] = px[i]; glowed[i] = 0
    # a solid decoration's edge against the green: its own colour, partly transparent, not a dark mix of the two
    bgm = bytes(255 if alpha[i] <= 0 else 0 for i in range(N))
    nearbg = flat(Image.frombytes('L', (W, H), bgm).filter(ImageFilter.MaxFilter(5)))
    edge = {}
    for i in range(N):
        if kind[i] != 2 or not nearbg[i] or glowed[i]: continue
        x, y = i % W, i // W; c = px[i]
        best = None
        for dy in range(-4, 5):
            yy = y + dy
            if not 0 <= yy < H: continue
            for dx in range(-4, 5):
                xx = x + dx
                if not 0 <= xx < W: continue
                j = yy * W + xx
                if kind[j] != 2 or nearbg[j] or glowed[j] or alpha[j] < 0.85: continue
                F = col[j]
                dv = (F[0] - B[0], F[1] - B[1], F[2] - B[2]); dd = dv[0] ** 2 + dv[1] ** 2 + dv[2] ** 2
                if dd < 900: continue
                t = clamp(((c[0] - B[0]) * dv[0] + (c[1] - B[1]) * dv[1] + (c[2] - B[2]) * dv[2]) / dd)
                e = sum((c[k] - B[k] - t * dv[k]) ** 2 for k in range(3))
                if best is None or e < best[0]: best = (e, t, F)
        if best and best[0] < 900:
            edge[i] = (best[1], best[2])
    for i, (t, F) in edge.items():
        if t <= 0.02: alpha[i] = 0.0; kind[i] = 0; continue
        alpha[i] = t; col[i] = F
    # where a solid decoration meets a letter: swap the letter's share for ink (light version)
    lm = bytearray(1 if kind[i] == 1 and alpha[i] > 0.2 else 0 for i in range(N))
    near3 = flat(Image.frombytes('L', (W, H), bytes(v * 255 for v in lm)).filter(ImageFilter.MaxFilter(7)))
    lightcol = {}
    for i in range(N):
        if kind[i] != 2 or not near3[i] or alpha[i] < 0.85: continue
        x, y = i % W, i // W; c = px[i]
        best = None
        for rad in (4, 7):
            for dy in range(-rad, rad + 1):
                yy = y + dy
                if not 0 <= yy < H: continue
                for dx in range(-rad, rad + 1):
                    xx = x + dx
                    if not 0 <= xx < W: continue
                    j = yy * W + xx
                    if kind[j] != 2 or near3[j] or alpha[j] < 0.85: continue
                    F = px[j]
                    dv = (L[0] - F[0], L[1] - F[1], L[2] - F[2]); dd = dv[0] ** 2 + dv[1] ** 2 + dv[2] ** 2
                    if dd < 3600: continue
                    t = clamp(((c[0] - F[0]) * dv[0] + (c[1] - F[1]) * dv[1] + (c[2] - F[2]) * dv[2]) / dd)
                    e = sum((c[k] - F[k] - t * dv[k]) ** 2 for k in range(3))
                    if best is None or e < best[0]: best = (e, t, F)
            if best: break
        if best and best[1] > 0.04:
            t, F = best[1], best[2]
            lightcol[i] = tuple(t * INK[k] + (1 - t) * F[k] for k in range(3))
    # a speck inside a letter (a pixel a shade cooler than the rest) is letter: one left behind shows on the light page
    if name in HAIRLINE:
        for _ in range(2):
            flip = []
            for i in range(N):
                if kind[i] != 2: continue
                x, y = i % W, i // W
                if not (0 < x < W - 1 and 0 < y < H - 1): continue
                n8 = sum(kind[j] == 1 and alpha[j] > 0.5 for j in (i - W - 1, i - W, i - W + 1, i - 1, i + 1, i + W - 1, i + W, i + W + 1))
                if n8 >= 5 and max(col[i]) - min(col[i]) < 40: flip.append(i)
            for i in flip:
                kind[i] = 1; alpha[i] = max(alpha[i], A[i]) if A[i] < 1 else 1.0
    # tiny white or grey specks (Christmas's stars) read as dirt on a light page: left out of the light version
    specks = set(); seen = bytearray(N)
    for s0 in range(N):
        if kind[s0] != 2 or seen[s0] or alpha[s0] <= 0: continue
        q = deque([s0]); seen[s0] = 1; comp = [s0]
        while q and len(comp) <= 400:
            p = q.popleft()
            for n in nbrs(p):
                if kind[n] == 2 and alpha[n] > 0 and not seen[n]:
                    seen[n] = 1; q.append(n); comp.append(n)
        if len(comp) < 400:
            ch = sum(max(col[p]) - min(col[p]) for p in comp) / len(comp)
            if ch < 40: specks.update(comp)
    lx0, lx1, ly0, ly1 = W, 0, H, 0
    out = {}
    for ver in ('light', 'dark'):
        data = []
        for i in range(N):
            al = alpha[i]
            if al <= 0 or (ver == 'light' and i in specks): data.append((0, 0, 0, 0)); continue
            if kind[i] == 1:
                c = INK if ver == 'light' else L
                if ver == 'light' and al > 0.5:
                    x, y = i % W, i // W
                    lx0 = min(lx0, x); lx1 = max(lx1, x); ly0 = min(ly0, y); ly1 = max(ly1, y)
            else:
                c = lightcol.get(i) if ver == 'light' else None
                c = c or col[i]
            data.append((round(c[0]), round(c[1]), round(c[2]), round(al * 255)))
        img = Image.new('RGBA', (W, H)); img.putdata(data); out[ver] = img
    box = out['light'].getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox()
    bx = (max(0, box[0] - 6), max(0, box[1] - 6), min(W, box[2] + 6), min(H, box[3] + 6))
    for ver, img in out.items():
        crop = img.crop(bx)
        oh = round(crop.size[1] * OUT_W / crop.size[0])
        small = crop.convert('RGBa').resize((OUT_W, oh), Image.LANCZOS).convert('RGBA')
        small.save('%s/%s-%s.webp' % (OUT, name, ver), 'WEBP', quality=88, alpha_quality=90, method=6)
        if DBG:
            bg = (232, 238, 235) if ver == 'light' else (12, 22, 21)
            sheet = Image.new('RGBA', small.size, bg + (255,)); sheet.alpha_composite(small)
            sheet.convert('RGB').save('%s/%s-on-%s.png' % (DBG, name, ver))
            big = Image.new('RGBA', crop.size, bg + (255,)); big.alpha_composite(crop)
            big.convert('RGB').save('%s/%s-full-%s.png' % (DBG, name, ver))
    em = TEXT_EM / (lx1 - lx0 + 1)
    info[name] = dict(crop=bx, letters=(lx0, ly0, lx1, ly1), out=(OUT_W, round((bx[3] - bx[1]) * OUT_W / (bx[2] - bx[0]))),
                      css=dict(w=round((bx[2] - bx[0]) * em, 3), h=round((bx[3] - bx[1]) * em, 3),
                               left=round((lx0 - bx[0]) * em, 3), right=round((bx[2] - 1 - lx1) * em, 3),
                               top=round((ly0 - bx[1]) * em, 3), bottom=round((bx[3] - 1 - ly1) * em, 3)))
    print(name, json.dumps(info[name]), flush=True)
