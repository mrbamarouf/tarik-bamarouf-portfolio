"""Bake the opening gate's screen-resolution texture pack (Pillow required)."""
import concurrent.futures
import hashlib
import io
import gzip
import json
from pathlib import Path
from PIL import Image

app = Path(__file__).resolve().parent.parent
public = app / 'public'
city = app / 'src/components/city'
plans = json.loads((city / 'streetMaps.json').read_text())
manifest = city / 'startupPack.json'
# UI mask stays independent from the physical signs.
# Relief delta lanes reset at every sign. Split only at complete bay boundaries.
near = {'opal-stones', 'couture-experience', 'lily-home-spa', 'noor-bamarouf', 'pikmon-store'}
relief = gzip.decompress((public / plans['metal'][1:]).read_bytes())
assert near <= plans['bays'].keys()
def part(slugs):
    data = bytearray()
    for s in slugs:
        bay = plans['bays'][s]
        start = bay['offset']
        data.extend(relief[start:start + 20 * bay['count']])
    data = gzip.compress(bytes(data), compresslevel=9, mtime=0)
    path = '/walk/baked/contours-' + hashlib.sha256(data).hexdigest()[:16] + '.bin'
    (public / path[1:]).write_bytes(data)
    return dict(url=path, slugs=slugs)
def atlas(slugs, source):
    # Copy the unmodified texels and surrounding bleed. Keep mip-grid alignment.
    W, H = source.size
    rects, rows = {}, []
    x = y = width = bottom = 0
    for slug in slugs:
        u, v, w, h = plans['bays'][slug]['rect']
        l, t = round(u*W), round((1-v-h)*H)
        r, b = l+round(w*W), t+round(h*H)
        a, c = max(0,l//8*8-8), max(0,t//8*8-8)
        tile = source.crop((a, c, min(W,(r+15)//8*8), min(H,(b+15)//8*8)))
        if x and x+tile.width > 1024:
            x, y = 0, bottom
        rows.append((tile, (x,y)))
        rects[slug] = (x+l-a,y+t-c,r-l,b-t)
        x += tile.width
        width = max(width,x)
        bottom = max(bottom,y+tile.height)
    sheet = Image.new('RGBA',(width,bottom))
    for tile, point in rows:
        sheet.paste(tile,point)
    out = io.BytesIO()
    sheet.save(out,format='WEBP',lossless=True,method=6,exact=True)
    assert Image.open(io.BytesIO(out.getvalue())).convert('RGBA').tobytes()==sheet.tobytes()
    path = save('lettering',out.getvalue(),'.webp')
    return dict(marks=path,rects={k:[x/width,1-(y+h)/bottom,w/width,h/bottom]
                                 for k,(x,y,w,h) in rects.items()})

def save(name, data, extension='.bin'):
    url='/walk/baked/'+name+'-'+hashlib.sha256(data).hexdigest()[:16]+extension
    (public/url[1:]).write_bytes(data)
    return url

sea = {'circle-section','sip','tarta-de-amor'}
east = {'jorof','pakman','norx-paints','giraffe-travel-tourism',
        'sultan-maarouf-law-office','osama-bin-mahfouz-law-firm'}
towers = set(plans['bays']) - near - sea - east
regions=[]
with Image.open(public/plans['marks'][1:]) as source:
    for group in [near, sea, towers, east]:
        slugs=[s for s in plans['bays'] if s in group]
        regions.append({**part(slugs),**atlas(slugs,source)})
assert sum(len(r['slugs']) for r in regions)==len(plans['bays'])
paths = [regions[0]['url'], '/walk/baked/lighting-24b10dc1f609.bin', regions[0]['marks'],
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
def package(name, items):
    body = b''.join(data for _, data in items)
    url = save(name,body)
    print(url,len(body))
    return dict(url=url,entries=[entry for entry,_ in items])

# Split the initial atlas spatially without changing the resolution, sampler,
# mip-grid or UVs. Refinement upgrades to the original full street sheet.
# Keep neighbour texels on both sides of every exposed edge.
def sparse(image, rects, pad):
    w,h=image.size
    target=Image.new(image.mode,image.size)
    for u,v,du,dv in rects:
        l,t=round(u*w),round((1-v-dv)*h)
        box=(max(0,l-pad),max(0,t-pad),min(w,l+round(du*w)+pad),min(h,t+round(dv*h)+pad))
        target.paste(image.crop(box),box)
    return target

# The aperture of each kiosk and its reflected gate use the original
# unpremultiplied coverage. WebGL can upload this plane directly as R8.
directory=json.loads((city/'directoryMarks.json').read_text())
coverage={}
alternates={}
with Image.open(public/directory['url'][1:]) as sheet:
    alpha=sheet.getchannel('A')
    front=near | sea | {'ex-events-exhibitions'}
    for name,keys in [('market',front),('skyline',directory['marks'].keys()-front)]:
        plane=sparse(alpha,[directory['marks'][slug]['rect'] for slug in keys],4)
        out=io.BytesIO()
        Image.merge('RGBA',[plane]*4).save(out,format='WEBP',lossless=True,method=6,exact=True)
        for band in ('R','A'):
            assert Image.open(io.BytesIO(out.getvalue())).getchannel(band).tobytes()==plane.tobytes()
        coverage[name]=save('inlay-'+name,out.getvalue(),'.webp')
        # Independent lossless decoder and endpoint for corrupt or stalled WebP.
        out=io.BytesIO()
        Image.merge('LA',(plane,plane)).save(out,format='PNG',optimize=True)
        alternates[coverage[name]]=save('mask-'+name,out.getvalue(),'.png')
groups={'ground':[], 'masonry':[], 'garden':[]}
for entry,data in records[3:]:
    url=entry[0]
    if url==plans['windows']:
        with Image.open(public/url[1:]) as im:
            size,quality=levels[url]
            scale=size/max(im.size)
            im=im.resize(tuple(round(s*scale) for s in im.size),Image.Resampling.LANCZOS)
            part=sparse(im,[plans['bays'][s][k] for s in near for k in ['room','day','night']],12)
            out=io.BytesIO()
            part.save(out,format='WEBP',quality=quality,method=6,exact=True)
            data=out.getvalue()
            entry[1]=len(data)
    name='ground' if 'pavement' in url else 'garden' if ('bougainvillea' in url or 'curtain' in url or 'rawashin' in url) else 'masonry'
    groups[name].append((entry,data))
core=package('startup',records[:3])
extra=[package('paving' if name=='ground' else name,items) for name,items in groups.items()]
manifest.write_text(json.dumps(core, indent=2)+'\n')
(city/'spatial.json').write_text(json.dumps(dict(regions=regions,packs=extra,coverage=coverage,alternates=alternates),indent=2)+'\n')
