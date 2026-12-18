"""Bake transparent architectural lettering from the approved project marks."""
import hashlib
import json
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw

app = Path(__file__).resolve().parent.parent
city = app / 'src/components/city'
public = app / 'public'
plans = json.loads((city / 'streetMaps.json').read_text())
paths = {slug: public / bay['face'].lstrip('/') for slug, bay in plans['bays'].items()}
paths['kayan-tuwaiq'] = public / 'district/marks/kayan-tuwaiq.webp'

# A few original lockups have their own printed substrates. Isolate the ink
# from those precise regions, leaving the letter geometry and counters intact.
# The source marks remain untouched for every storefront and case study.
def mask(slug, source):
    image = Image.open(source).convert('RGBA')
    alpha = image.getchannel('A')
    if slug == 'mohammed-bawazir-trading':
        image = image.crop((54, 54, 520, 168))
        alpha = Image.new('L', image.size)
        for y in range(image.height):
            for x in range(image.width):
                r, g, b, a = image.getpixel((x, y))
                if x + 54 < 282:
                    coverage = (255 - min(r, g, b)) / 230
                else:
                    # Green substrate with black outlines and white relief.
                    coverage = max((148 - g) / 120, (r - 12) / 225, (b - 70) / 170)
                alpha.putpixel((x, y), round(255 * min(1, max(0, coverage)) * a / 255))
    elif slug == 'sultan-maarouf-law-office':
        # The dark scales/calligraphic mark is printed on a light plaque.
        # Retain the actual emblem as independent cut metal, plus its text.
        w, h = image.size
        right = round(w * .54)
        crop = image.crop((right, 0, w, h))
        plaque = Image.new('L', crop.size)
        x0, y0, x1, y1 = crop.getchannel('A').getbbox()
        ImageDraw.Draw(plaque).rounded_rectangle((x0,y0,x1-1,y1-1),radius=round((y1-y0)*.08),fill=255)
        ink = ImageChops.subtract(plaque, crop.getchannel('A'))
        alpha.paste(ink, (right, 0))
    elif slug == 'pikmon-store':
        # Retail tagline remains the approved lettering, free of the red strip.
        w, h = image.size
        cut = int(h * .69)
        tagline = image.crop((0, cut, w, h))
        r, g, b, a = tagline.split()
        white = ImageChops.darker(g, b).point(lambda v: max(0, min(255, (v-44)*2)))
        alpha.paste(ImageChops.multiply(white, a), (0, cut))
    box = alpha.point(lambda v: 255 if v > 16 else 0).getbbox()
    if not box:
        raise ValueError(slug)
    return alpha.crop(box)

cell = 320
columns = 6
width = 2048
height = 1280
sheet = Image.new('RGBA', (width, height), (255,255,255,0))
rects = {}
for index, (slug, path) in enumerate(paths.items()):
    a = mask(slug, path)
    ratio = a.width / a.height
    a.thumbnail((cell-20,cell-20), Image.Resampling.LANCZOS)
    # Transparent gutter is sampled in the shader for contact shadows/bevels.
    x = index % columns * cell + (cell-a.width)//2
    y = index // columns * cell + (cell-a.height)//2
    gutter = 5
    rgba = Image.new('RGBA', a.size, (255,255,255,0))
    rgba.putalpha(a)
    sheet.paste(rgba, (x,y))
    rects[slug] = {'ratio': ratio, 'rect': [(x-gutter)/width, (height-y-a.height-gutter)/height, (a.width+2*gutter)/width, (a.height+2*gutter)/height], 'uScale': (a.width+2*gutter)/a.width, 'vScale': (a.height+2*gutter)/a.height}
import io
buffer = io.BytesIO()
sheet.save(buffer, format='WEBP', lossless=True, method=6, exact=True)
data = buffer.getvalue()
name = 'directory-marks-' + hashlib.sha256(data).hexdigest()[:12] + '.webp'
url = '/walk/baked/' + name
(public / url.lstrip('/')).write_bytes(data)
(city / 'directoryMarks.json').write_text(json.dumps({'url':url,'marks':rects},indent=2)+'\n')
print(url, len(data), len(rects))
