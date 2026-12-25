"""Adds drawings made for the edicts to the game (docs/edict-pictures.md).
   python tools/edict-pics/add-art.py <folder>
The folder holds edict-<key>-dark.png and edict-<key>-light.png, as drawn: 1536 x 512, the subject on the right, the left
empty. The keys are those of tools/edict-pics/drawings.txt. Each drawing loses its paper (the light one's cream becomes
white, the dark one's navy black, so only its lines show once it is blended into the page), is brought to the others'
strength, cut to its right side and written to src/edart as a 832 x 410 WebP (about 32 KB). Then the table the page reads
is made again (tools/edict-pics.mjs): an edict that waited for a drawing has it from then on, once both of its files are
in. Never commits. Needs Pillow."""
import os, re, subprocess, sys
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'src', 'edart')


def paperless(im, th):
    """The paper is the middle colour of the empty left sixth; the drawing keeps its own tones."""
    out = []
    for band in im.split():
        h, n, paper = band.crop((0, 0, im.width // 6, im.height)).histogram(), 0, 0
        while n * 2 < sum(h):
            n += h[paper]
            paper += 1
        paper -= 1
        f = (lambda v: v * 255 / max(paper - 3, 1)) if th == 'light' else (lambda v: (v - paper - 3) * 255 / (252 - paper))
        out.append(band.point([max(0, min(255, round(f(v)))) for v in range(256)]))
    return Image.merge('RGB', out)


def level(im, th):
    """Drawings come brighter or fainter than each other: a dark one goes most of the way to a mean of 24, a heavy light one
    most of the way back to 42, measured over the drawn part."""
    h = im.convert('L').crop((im.width // 3, 0, im.width, im.height)).histogram()
    if th == 'dark':
        k = max(.6, min(1.7, (24 / max(1, sum(v * n for v, n in enumerate(h)) / sum(h))) ** .7))
        return im.point([min(255, round(v * k)) for v in range(256)] * 3)
    k = min(1, (42 / max(1, sum((255 - v) * n for v, n in enumerate(h)) / sum(h))) ** .8)
    return im.point([255 - round((255 - v) * k) for v in range(256)] * 3)


def one(src, key, th):
    im = Image.open(src)
    im.load()
    if im.mode in ('RGBA', 'LA', 'P'):  # a see-through picture lies on the theme's paper
        im = im.convert('RGBA')
        im = Image.alpha_composite(Image.new('RGBA', im.size, (0, 0, 0, 255) if th == 'dark' else (255, 255, 255, 255)), im)
    im = level(paperless(im.convert('RGB'), th), th)
    w = min(im.width, round(im.height * 832 / 410))
    im = im.crop((im.width - w, 0, im.width, im.height)).resize((832, 410), Image.LANCZOS)
    f = os.path.join(OUT, f'{key}-{th}.webp')
    im.save(f, 'WEBP', quality=48, method=6)
    return f'{key}-{th}: {os.path.getsize(f) // 1024} KB'


def main():
    if len(sys.argv) != 2 or not os.path.isdir(sys.argv[1]):
        sys.exit(__doc__)
    with open(os.path.join(ROOT, 'tools', 'edict-pics', 'drawings.txt'), encoding='utf-8') as f:
        keys = {l.split('|')[0] for l in f if l.strip() and l[0] != '#'}
    os.makedirs(OUT, exist_ok=True)
    done, odd = 0, []
    for name in sorted(os.listdir(sys.argv[1])):
        m = re.fullmatch(r'(?:edict-)?([a-z0-9-]+)-(dark|light)\.(?:png|webp|jpe?g)', name, re.I)
        if not m or m.group(1).lower() not in keys:
            odd.append(name)
            continue
        print(one(os.path.join(sys.argv[1], name), m.group(1).lower(), m.group(2).lower()))
        done += 1
    if odd:
        print('left out, no drawing of the list has this name:', ', '.join(odd))
    half = [k for k in keys if os.path.exists(os.path.join(OUT, k + '-dark.webp')) != os.path.exists(os.path.join(OUT, k + '-light.webp'))]
    if half:
        print('waiting for their other half (dark or light):', ', '.join(sorted(half)))
    subprocess.run(['node', os.path.join('tools', 'edict-pics.mjs')], cwd=ROOT, check=True)
    print(done, 'added')


if __name__ == '__main__':
    main()
