"""Build a progressive, content-addressed arrival pack from our WebGL textures.

Run on the Mac after changing a material. The original files stay available for
close-up mip levels and independent fallback if the stream is interrupted.
"""
import hashlib
import json
import subprocess
import tempfile
from io import BytesIO
from pathlib import Path

from PIL import Image

base = Path(__file__).resolve().parents[1]
# Each entry uses the same coordinate system at every level of detail.
levels = [
    ("joinery", 384, 87), ("pavement_02-Diffuse",512,87),
    ("stone_wall_03-Diffuse",320,82), ("rawshan-garden",800,87),
    ("rawashin",440,83), ("exhibition",512,86),
    ("bougainvillea",480,80), ("stained-glass",512,86),
]
entries = []
data = bytearray()
with tempfile.TemporaryDirectory() as work:
    for name, size, quality in levels:
        source = f"/walk/house/{name}.webp"
        mip = Path(work) / (name + ".png")
        subprocess.run(["sips", "-Z", str(size), "-s", "format", "png",
                        str(base / "public" / source[1:]), "--out", str(mip)],
                       check=True, stdout=subprocess.DEVNULL)
        encoded = BytesIO()
        with Image.open(mip) as image:
            image.save(encoded, "WEBP", quality=quality, method=6)
        payload = encoded.getvalue()
        entries.append([source, len(payload), "image/webp", True])
        data.extend(payload)
# The stained glass belongs to the hall, not the initial exterior.
boundary = len(data) - entries[-1][1]
# Original always-visible exterior maps. Stream them in the same response
# as the arrival mip levels without transforming or recompressing them.
for name in ['wood_table_001-Diffuse', 'marble_01-Diffuse', 'plastered_wall_02-Diffuse', 'stone_wall_03-nor_gl', 'plastered_wall_02-nor_gl', 'lattice', 'grass', 'pavement_02-nor_gl']:
    source = f"/walk/house/{name}.webp"
    payload = (base / "public" / source[1:]).read_bytes()
    entries.insert(-1, [source, len(payload), "image/webp", False])
    data[boundary:boundary] = payload
    boundary += len(payload)
for name, images, body in [('house', entries[:-1], data[:boundary]),
                           ('hall', entries[-1:], data[boundary:])]:
    digest = hashlib.sha256(body).hexdigest()[:16]
    url = f"/walk/baked/{name}-{digest}.bin"
    (base / "public" / url[1:]).write_bytes(body)
    (base / f"src/components/city/{name}Pack.json").write_text(
        json.dumps(dict(url=url, entries=images), indent=2) + "\n")
    print(url, len(body))
