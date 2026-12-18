"""Bake the opening gate's screen-resolution texture pack (Pillow required)."""
import concurrent.futures
import hashlib
import io
import json
from pathlib import Path
from PIL import Image

app = Path(__file__).resolve().parent.parent
public = app / 'public'
city = app / 'src/components/city'
plans = json.loads((city / 'streetMaps.json').read_text())
manifest = city / 'startupPack.json'
directories = json.loads((city / 'directoryMarks.json').read_text())
paths = [plans['marks'], directories['url'], plans['metal'], '/walk/baked/lighting-24b10dc1f609.bin',
         '/walk/v4/rawashin.webp', '/walk/v3/finish/stone_wall_03-Diffuse.webp',
         '/walk/v3/finish/pavement_02-Diffuse.webp', plans['windows'],
         '/walk/v4/bougainvillea.webp', '/walk/v4/curtain.webp']
for name in ['stone_wall_03', 'wood_table_001', 'marble_01', 'plastered_wall_02', 'pavement_02']:
    for suffix in ['Diffuse', 'nor_gl', 'arm']:
        key = name + '-' + suffix
        url = plans['materials'].get(key, '/walk/v3/finish/' + key + '.webp')
        if url not in paths:
            paths.append(url)

# Rawashin tiles occupy fewer pixels at the starting camera than their
# original size. Keep the exact logos, HDR, relief and near pavement.
# All originals continue to be delivered before close inspection.
levels = {
    # Preserve the full near pavement and all storefront lettering. The
    # room atlas is only visible far down the opening street and refines
    # to its original resolution as soon as the entrance is presented.
    plans['windows']: (1024, 88),
    plans['materials']['pavement_02-nor_gl']: (768, 91),

    '/walk/v4/rawashin.webp': (768, 85),
    '/walk/v4/bougainvillea.webp': (876, 87),
    '/walk/v4/curtain.webp': (887, 84),
    '/walk/v3/finish/stone_wall_03-Diffuse.webp': (768, 87),
    '/walk/v3/finish/wood_table_001-Diffuse.webp': (512, 86),
    '/walk/v3/finish/marble_01-Diffuse.webp': (512, 85),
    '/walk/v3/finish/plastered_wall_02-Diffuse.webp': (512, 87),
    plans['materials']['stone_wall_03-nor_gl']: (512, 90),
    plans['materials']['wood_table_001-arm']: (384, 90),
    plans['materials']['wood_table_001-nor_gl']: (512, 90),
    '/walk/v3/finish/plastered_wall_02-nor_gl.webp': (384, 90),
}


def encode(url):
    source = public / url.lstrip('/')
    data = source.read_bytes()
    preview = url in levels
    if preview:
        size, quality = levels[url]
        with Image.open(source) as im:
            w, h = im.size
            scale = size / max(w, h)
            im = im.resize((round(w * scale), round(h * scale)), Image.Resampling.LANCZOS)
            output = io.BytesIO()
            im.save(output, format='WEBP', quality=quality, method=6, alpha_quality=100, exact=True)
            data = output.getvalue()
    mime = 'image/webp' if url.endswith('.webp') else 'application/octet-stream'
    return [url, len(data), mime, preview], data


with concurrent.futures.ThreadPoolExecutor(max_workers=4) as executor:
    records = list(executor.map(encode, paths))
body = b''.join(data for _, data in records)
url = '/walk/baked/startup-' + hashlib.sha256(body).hexdigest()[:16] + '.bin'
(public / url.lstrip('/')).write_bytes(body)
manifest.write_text(json.dumps({'url': url, 'entries': [entry for entry, _ in records]}, indent=2) + '\n')
print(url, len(body))
