"""Build local elevation, extra perimeter and set dressing. GDAL, numpy and Shapely."""

import json
import math
import random
import subprocess
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

import numpy as np
from shapely import LineString, Point, Polygon, STRtree, box, unary_union
from shapely.affinity import rotate, translate
from shapely.geometry.polygon import orient

public = Path(__file__).resolve().parents[1] / "public"
d = json.loads((public / "ankara.js").read_text().split("export default ")[1])
# GLO-30 is a surface model. Suppress buildings with a roughly 50 m Gaussian kernel.
xyz = subprocess.check_output(
    [
        "gdal_translate",
        "-q",
        "-of",
        "XYZ",
        "-projwin",
        "32.81",
        "39.94",
        "32.85",
        "39.908",
        sys.argv[1],
        "/vsistdout/",
    ]
)
samples = np.fromstring(xyz.decode(), sep=" ").reshape(-1, 3)
xs = (samples[:, 0] - 32.82) * 85490
ys = (39.926 - samples[:, 1]) * 111034


def field(x, y):
    weight = np.exp(-((xs - x) ** 2 + (ys - y) ** 2) / (2 * 51**2))
    return round(float((weight * samples[:, 2]).sum() / weight.sum()) * 10)


grid = [[field(x, y) for x in range(-500, 2501, 40)] for y in range(-1300, 1801, 40)]
print("altitude range", np.min(grid) / 10, np.max(grid) / 10)
xml = ET.parse(sys.argv[2]).getroot()
points = {
    n.get("id"): (
        round((float(n.get("lon")) - 32.82) * 85490, 2),
        round((39.926 - float(n.get("lat"))) * 111034, 2),
    )
    for n in xml.findall("node")
}
roads = [LineString(line).buffer(w * 0.5 + 1.5) for name, w, mode, line in d["roads"]]
buildings = [Polygon(h[0]) for h in d["houses"]]
parks = [Polygon(p) for p, _ in d["parks"]]
district = unary_union([Polygon(p) for p in d["boundary"]])
edge = district.buffer(450)
interior = district.buffer(100)


def coords(p):
    return [[round(x, 2), round(y, 2)] for x, y in orient(p, 1).exterior.coords[:-1]]


covered = STRtree(buildings)
outer = []
wood = []
for w in xml.findall("way"):
    tags = {t.get("k"): t.get("v") for t in w.findall("tag")}
    pts = [points[a.get("ref")] for a in w.findall("nd")]
    if len(pts) < 4 or pts[0] != pts[-1]:
        continue
    p = Polygon(pts)
    if not p.is_valid:
        continue
    if (
        tags.get("landuse") in ("forest", "grass", "cemetery", "military")
        or tags.get("natural") in ("wood", "scrub")
        or tags.get("leisure") in ("park", "pitch", "playground", "garden")
    ):
        parks.append(p)
        if p.centroid.x > 960 and p.distance(Point(1450, 45)) < 560 and p.area > 300:
            wood.append(coords(p.simplify(2)))
    if (
        not tags.get("building")
        or p.area < 45
        or not edge.contains(p)
        or interior.intersects(p)
        or p.distance(Point(1470, 74)) < 270
    ):
        continue
    if len(covered.query(p.buffer(1), predicate="intersects")):
        continue
    outer.append(coords(p.simplify(1)))
rng = random.Random(106)
excluded = STRtree(
    [
        *buildings,
        *parks,
        *roads,
        Polygon(
            [
                (783, -795),
                (920, -336),
                (1080, 142),
                (1350, 562),
                (2000, 600),
                (2000, -795),
            ]
        ),
    ]
    + [LineString(p[5]).buffer(3) for p in d["homes"] + d["shops"]]
)
extra = []
for name, w, mode, line in d["roads"]:
    if mode == 2 or not name or w < 5 or w > 10:
        continue
    road = LineString(line)
    for t in range(14, int(road.length) - 10, 18):
        a = road.interpolate(t)
        b = road.interpolate(t + 1)
        angle = math.atan2(b.y - a.y, b.x - a.x)
        for k in [-1, 1]:
            bld = rotate(box(-7, -7, 7, 7), angle, use_radians=True)
            off = (w / 2 + 12) * k
            p = translate(bld, a.x - math.sin(angle) * off, a.y + math.cos(angle) * off)
            if (
                not interior.contains(p)
                or len(excluded.query(p.buffer(1.8), predicate="intersects"))
                or any(p.distance(q) < 3 for q in extra)
            ):
                continue
            if rng.random() < 0.64:
                extra.append(p)
print("infill and edge", len(extra), len(outer), len(wood))
# Distant tree groups only beyond the riding area. Leave the road, plaza and lookout open.
clearance = LineString([(1327, 486), (1540, 40)]).buffer(36)
buffer = STRtree(
    [
        *roads,
        interior.buffer(5),
        clearance,
        Point(1460, 100).buffer(129),
        *buildings,
        *[Polygon(p) for p in outer],
    ]
)
woods = unary_union([Polygon(p) for p in wood])
grove = []
for x in range(931, 1940, 13):
    for y in range(-575, 610, 13):
        pt = Point(x + rng.uniform(-4, 4), y + rng.uniform(-4, 4))
        if woods.contains(pt) and not len(
            buffer.query(pt.buffer(3), predicate="intersects")
        ):
            grove.append([round(pt.x, 1), round(pt.y, 1)])
# Add collidable trees inside the park strip on the playable side.
nearby = STRtree([*roads, *buildings, clearance, *extra])
park_trees = []
for x in range(950, 1570, 13):
    for y in range(-590, 602, 13):
        pt = Point(x + rng.uniform(-4, 4), y + rng.uniform(-4, 4))
        if (
            interior.contains(pt)
            and woods.contains(pt)
            and not len(nearby.query(pt.buffer(2), predicate="intersects"))
        ):
            park_trees.append([round(pt.x, 1), round(pt.y, 1)])
print("grove", len(grove), len(park_trees))
out = {
    "parkTrees": park_trees,
    "grove": grove,
    "grid": grid,
    "infill": [coords(p) for p in extra],
    "perimeter": outer,
    "wood": wood,
}
(public / "relief.js").write_text(
    "// Copernicus DEM GLO-30, OSM and synthetic infill. See kaynaklar.html\nexport default "
    + json.dumps(out, separators=(",", ":"))
    + "\n"
)
