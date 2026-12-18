"""Build a progressive, content-addressed arrival pack from our WebGL textures.

Run on the Mac after changing a plate. The original files stay available for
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
    ("court", 1400, 88), ("canopy", 1260, 82), ("joinery", 420, 81),
    ("lanes", 648, 84), ("rawshan-garden", 490, 81),
    ("diwan", 1260, 86), ("suites", 1096, 85),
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
digest = hashlib.sha256(data).hexdigest()[:16]
url = f"/walk/baked/house-{digest}.bin"
(base / "public" / url[1:]).write_bytes(data)
(base / "src/components/city/housePack.json").write_text(
    json.dumps(dict(url=url, entries=entries), indent=2) + "\n")
print(url, len(data))
