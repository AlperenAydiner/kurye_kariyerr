"""Angular ridgelines around Bahçelievler, taken from GLO-30 N39 E032."""

import json
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np

with tempfile.TemporaryDirectory() as tmp:
    dem = Path(tmp) / "ankara.bin"
    subprocess.run(
        [
            "gdal_translate",
            "-q",
            "-of",
            "ENVI",
            "-ot",
            "Float32",
            sys.argv[1],
            str(dem),
        ],
        check=True,
    )
    heights = np.fromfile(dem, dtype="<f4").reshape(3600, 3600)

angle = np.arange(512)[:, None] * np.pi / 256
layers = []
for near, far in [(6500, 14400), (2600, 6500), (1200, 2600)]:
    r = np.arange(near, far, 40)
    col = np.rint((0.827 + np.sin(angle) * r / 85490) * 3600).astype(int)
    row = np.rint((0.078 + np.cos(angle) * r / 111034) * 3600).astype(int)
    # Cut rays at the edge of the source tile.
    view = (heights[np.maximum(row, 0), col] - 885) / r
    ridge = np.where(row >= 0, view, -1).max(axis=1)
    for _ in range(3):
        ridge = (np.roll(ridge, 1) + 2 * ridge + np.roll(ridge, -1)) * 0.25
    layers.append(np.rint(ridge * 10000).astype(int).tolist())
out = Path(__file__).resolve().parents[1] / "public" / "ridges.js"
out.write_text(
    "// Copernicus DEM, see kaynaklar.html\nexport default "
    + json.dumps(layers, separators=(",", ":"))
    + "\n"
)
