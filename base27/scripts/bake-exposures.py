"""Compile approved exposure rows offline. Do not resample or colour-convert masters."""
import hashlib, json, io
from pathlib import Path
from PIL import Image
root=Path(__file__).resolve().parents[1]
city=root/'src/components/city'
public=root/'public'
(public/'walk/baked').mkdir(exist_ok=True,parents=True)
sources=json.loads((root/'scripts/storefront-sources.json').read_text())
inventory=json.loads((root/'PORTFOLIO_2027_INVENTORY.json').read_text())
brands={}
def bake(name,image,master=False):
    buf=io.BytesIO()
    if master:
        image.save(buf,format='WEBP',lossless=True,method=4,exact=True)
        assert Image.open(io.BytesIO(buf.getvalue())).convert('RGB').tobytes()==image.tobytes()
    else:
        image.thumbnail((352,256),Image.Resampling.LANCZOS)
        image.save(buf,format='WEBP',quality=90,method=5)
    data=buf.getvalue()
    url='/walk/baked/'+name+'-'+hashlib.sha256(data).hexdigest()[:16]+'.webp'
    (public/url[1:]).write_bytes(data)
    return url
for project in inventory['projects']:
    slug=project['slug']
    assert slug not in brands
    src=sources[slug]
    art=brands[slug]=dict(slug=slug,sign='/'+project['sign'],**project['walk'])
    for key in ('day','night'):
        art[key]=src[key]
        with Image.open(public/src[key][1:]) as view:
            art[key+'Mip']=bake(slug+'-'+key,view.convert('RGB')) if src['projection'] and slug!='ex-events-exhibitions' else art[key]
    if src['projection']:
        sheet,a,b,lens,depth=src['projection']
        with Image.open(public/('walk/v5/'+sheet+'.webp')) as img:
            assert 0<=a<b<=img.height
            frame=img.convert('RGB').crop((0,a,img.width,b))
        front=bake(slug+'-display',frame,True)
    else:
        assert slug=='kayan-tuwaiq'
        front='/kayan/hero.webp'
        frame=Image.open(public/front[1:])
        lens,depth=6,2.4
    art.update(width=frame.width,height=frame.height,front=front,lens=lens,depth=depth)
    art['frontMip']=bake(slug+'-window',frame) if slug not in ('kayan-tuwaiq','ex-events-exhibitions') else front
assert len(brands)==inventory['count']==len(sources)
(city/'brandAssets.json').write_text(json.dumps(brands,indent=2)+'\n')
