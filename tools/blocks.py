"""Bake street surfaces and apartment fences from the local metre map (Shapely >=2.1)."""
from pathlib import Path
import json
import math
import shapely as geo
from shapely.geometry import LineString, Polygon, Point

public = Path(__file__).resolve().parents[1] / "public"


def load(name):
    source = (public / (name + ".js")).read_text()
    return json.loads(source.split("export default ")[1].rstrip(";\n"))


data = load("ankara")
infill = load("relief")["infill"]
lots = [Polygon(h[0]).buffer(0) for h in data["houses"]] + [Polygon(r) for r in infill]
buildings = geo.STRtree(lots)
roads, footways = [], []
for name, width, mode, line in data["roads"]:
    pavement = LineString(line).buffer(width / 2, quad_segs=4)
    (footways if mode == 2 else roads).append(pavement)

street = geo.union_all(roads).simplify(0.038)
paths = geo.union_all(footways)
ramps = [LineString(entry[5]) for entry in data["homes"] + data["shops"]]
keep_open = geo.union_all([street.buffer(1.7, quad_segs=2), paths.buffer(0.45),
                           geo.union_all(ramps).buffer(1.25, quad_segs=2)])
geo.prepare(keep_open)
geo.prepare(street)

# Join each neighbouring pair once. Prefer an end of the gap facing the street.
# A frontage fence must not cut through a third building or the access to a door.
fences = []
for i, lot in enumerate(lots):
    for j in sorted(buildings.query(lot, predicate="dwithin", distance=15)):
        if i >= j or lot.distance(lots[j]) < 0.38:
            continue
        other = lots[j]
        line = geo.shortest_line(lot, other)
        limit = min(15, line.length + 2.5)
        choices = [line]
        for one, two in [(lot, other), (other, lot)]:
            for pt in geo.get_coordinates(one)[:-1]:
                p = Point(pt)
                if two.distance(p) <= limit:
                    choices.append(geo.shortest_line(p, two))
        for edge in sorted(choices, key=lambda c: c.length + 0.3 * street.distance(c)):
            if keep_open.intersects(edge):
                continue
            if any(k != i and k != j for k in buildings.query(edge, predicate="intersects")):
                continue
            fences.append([*edge.coords[0], *edge.coords[1], int(j >= len(data["houses"]))])
            break

# Roundabouts are enclosed by several separate one-way ways. Detect circular
# holes in their union, without inventing a disc over a through street.
islands = []
for area in geo.get_parts(street):
    for loop in area.interiors:
        p = Polygon(loop)
        if 180 < p.area < 950 and 4 * math.pi * p.area / p.length ** 2 > 0.77 and not buildings.query(p).size:
            islands.append(p)
print("Islands", [(round(p.centroid.x), round(p.centroid.y)) for p in islands], flush=True)

# Union first, then subtract the asphalt, so side streets cut the pavement.
border = street.buffer(5.3, quad_segs=3).union(paths).union(geo.union_all(islands))
paving = border.difference(street).simplify(0.035)
vertices, faces, kerbs = {}, [], []


def vertex(pt):
    key = tuple(round(x * 100) for x in pt)
    return vertices.setdefault(key, len(vertices))


for part in geo.get_parts(paving):
    if part.area < 0.08:
        continue
    # Subdivide the boundaries to follow the DEM, also at the inner edge.
    shape = geo.segmentize(part, 6.4)
    for tri in geo.get_parts(geo.constrained_delaunay_triangles(shape)):
        a, b, c = [vertex(pt) for pt in list(tri.exterior.coords)[:3]]
        if len({a, b, c}) == 3:
            faces.extend([a, b, c])
    for ring in [shape.exterior, *shape.interiors]:
        points = list(ring.coords)
        for a, b in zip(points, points[1:]):
            if math.dist(a, b) > 0.035:
                kerbs.extend([vertex(a), vertex(b)])

# Use centimetre integer coordinates and shared vertices to limit download size.
def rounded(ring):
    return [[round(x, 2), round(y, 2)] for x, y in list(ring.coords)[:-1]]


result = dict(xy=list(vertices), faces=faces, kerbs=kerbs,
              fences=[[round(v, 2) for v in edge] for edge in fences],
              islands=[rounded(p.exterior) for p in islands])
(public / "blocks.js").write_text(
    "// Derived from ankara.js and relief.js, ODbL. See kaynaklar.html and tools/blocks.py.\n"
    "export default " + json.dumps(result, separators=(",", ":")) + "\n")
print(len(vertices), "points", len(faces) // 3, "triangles", len(fences), "fences")
