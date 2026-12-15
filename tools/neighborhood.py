"""Build street-level detail for the existing Ankara map. Requires Shapely 2.x."""

import json
import math
import re
import sys
import xml.etree.ElementTree as ET
from collections import Counter, defaultdict
from pathlib import Path

from shapely import LineString, Point, Polygon, STRtree, unary_union
from shapely.geometry.polygon import orient

folder = Path(__file__).resolve().parents[1] / "public"
data = json.loads(Path(sys.argv[2]).read_text().split("export default ")[1])
zone = unary_union([Polygon(r) for r in data["boundary"]]).buffer(120)
district = unary_union([Polygon(r) for r in data["boundary"]])


def proj(lon, lat):
    return tuple(
        round((float(v) - origin) * scale, 2)
        for v, origin, scale in zip((lon, lat), data["origin"], data["metersPerDegree"])
    )


def tags(e):
    return {t.get("k"): t.get("v") for t in e.findall("tag")}


def norm(s):
    return re.sub(
        "[^a-z0-9]", "", s.lower().translate(str.maketrans("çğöşüı", "cgosui"))
    )


root = ET.parse(sys.argv[1]).getroot()
nodes = {n.get("id"): proj(n.get("lon"), n.get("lat")) for n in root.findall("node")}
pois = [
    (nodes[n.get("id")], tags(n))
    for n in root.findall("node")
    if n.find("tag") is not None and zone.contains(Point(nodes[n.get("id")]))
]
houses = [Polygon(r) for r, *_ in data["houses"]]
tree = STRtree(houses)
byshape = {frozenset(p.exterior.coords): i for i, p in enumerate(houses)}
houses_osm = {}
for way in root.findall("way"):
    t = tags(way)
    if "building" in t:
        i = byshape.get(frozenset(nodes[n.get("ref")] for n in way.findall("nd")))
        if i is not None:
            houses_osm[i] = t
assert len(houses_osm) == len(houses), len(houses_osm)
roads = data["roads"]
lanes = [LineString(r[3]) for r in roads]
streetTree = STRtree(lanes)


def nearest_road(pt):
    _, r = min(
        (l.distance(pt), i)
        for i, l in enumerate(lanes)
        if roads[i][2] != 2 and roads[i][1] >= 4
    )
    line = lanes[r]
    t = line.project(pt)
    pos = line.interpolate(t)
    a, b = [line.interpolate(max(0, min(line.length, t + k))) for k in (-2, 2)]
    return r, pos, math.atan2(b.y - a.y, b.x - a.x)


details = {
    k: [] for k in ("stops", "signals", "crossings", "numbers", "fronts", "entries")
}
for xy, t in pois:
    h = t.get("highway")
    if h not in ("bus_stop", "traffic_signals", "crossing"):
        continue
    r, pos, theta = nearest_road(Point(xy))
    w = roads[r][1]
    if h == "bus_stop":
        if pos.distance(Point(xy)) < w / 2 and pos.distance(Point(xy)) > 0.01:
            f = (w / 2 + 1) / pos.distance(Point(xy))
            xy = [
                round(pos.x + (xy[0] - pos.x) * f, 2),
                round(pos.y + (xy[1] - pos.y) * f, 2),
            ]
        theta += (
            math.pi
            if (xy[1] - pos.y) * math.cos(theta) > (xy[0] - pos.x) * math.sin(theta)
            else 0
        )
        details["stops"].append(
            [
                *xy,
                round(theta, 4),
                t.get("name", ""),
                t.get("ref", ""),
                int(t.get("shelter") == "yes"),
            ]
        )
    else:
        if pos.distance(Point(xy)) > 1.4:
            continue
        if (
            h == "crossing"
            and t.get("crossing") != "unmarked"
            and t.get("crossing:markings") != "no"
        ):
            details["crossings"].append([*xy, round(theta, 4), w])
        if h == "traffic_signals" or t.get("crossing") == "traffic_signals":
            details["signals"].append(
                [*xy, round(theta, 4), w, t.get("traffic_signals:direction", "")]
            )

# Municipal geometry takes priority. Only keep OSM-only structures that
# don't overlap the municipal layer or block a mapped road.
sources = Path(sys.argv[3])


def features(layer):
    return json.loads((sources / ("teo_maks_" + layer + ".json")).read_text())[
        "features"
    ]


def xy(p):
    return [round(p.x, 2), round(p.y, 2)]


buildings, footprints = [], []

for f in features("yapi"):
    if not f["geometry"]:
        continue
    t = f["properties"]
    for part in f["geometry"]["coordinates"]:
        p = Polygon([proj(*a[:2]) for a in part[0]])
        if not p.is_valid or not zone.intersects(p) or p.area < 4:
            continue
        p = orient(p.simplify(0.08), 1)
        area, i = max(
            [(p.intersection(houses[j]).area, int(j)) for j in tree.query(p)]
            + [(0, -1)]
        )
        match = data["houses"][i] if area > p.area * 0.35 else None
        kind = match[2] if match else "yes"
        name = (t["ad"] or "").strip() or (match[3] if match else "")
        buildings.append(
            [list(p.exterior.coords)[:-1], int(t["zeminustuk"] or 0), kind, name]
        )
        footprints.append(p)
official = len(buildings)
newTree = STRtree(footprints)
for i, p in enumerate(houses):
    if any(footprints[j].distance(p) < 0.6 for j in newTree.query(p.buffer(0.6))):
        continue
    if any(
        roads[j][2] != 2 and lanes[j].distance(p) < 1
        for j in streetTree.query(p.buffer(1))
    ):
        continue
    buildings.append(data["houses"][i])
    footprints.append(p)
print("municipal", official, "total", len(buildings))
newTree = STRtree(footprints)
walls = [
    [LineString([a, b]) for a, b in zip(p.exterior.coords, list(p.exterior.coords)[1:])]
    for p in footprints
]
byHouse = defaultdict(list)
for f in features("numarataj"):
    if not f["geometry"]:
        continue
    t = f["properties"]
    no = (t["kapino"] or "").strip()
    pt = Point(proj(*f["geometry"]["coordinates"][:2]))
    if not no or not zone.contains(pt):
        continue
    # Associate with the actual facade, leaving unmatched points on the atlas only.
    options = [
        (footprints[i].exterior.distance(pt), int(i))
        for i in newTree.query(pt.buffer(3.5))
        if i < official
    ]
    d, i = min(options or [(100, -1)])
    if d > 3.5 or (d > 1.6 and not footprints[i].contains(pt)):
        i = -1
    j = -1
    if i >= 0:
        opts = [(w.distance(pt), j) for j, w in enumerate(walls[i]) if w.length >= 0.75]
        if opts:
            _, j = min(opts)
            byHouse[i].append((pt, no, t["tip"], j))
        else:
            i = -1
    details["numbers"].append([*xy(pt), no, i, j, t["tip"]])
print("door pins", len(details["numbers"]), "on walls", sum(map(len, byHouse.values())))


def frontage(i, pt, edge=None, street="", door=False):
    # Project onto an exterior segment that can be reached from a named road.
    options = []
    for j, w in enumerate(walls[i]):
        if edge is not None and edge != j or w.length < (1.55 if door else 2.7):
            continue
        margin = min(w.length * 0.5, 0.85 if door else 1.65)
        a = w.interpolate(max(margin, min(w.length - margin, w.project(pt))))
        if a.distance(pt) > 14:
            continue
        (x, y), (u, v) = w.coords
        for r in streetTree.query(a.buffer(29)):
            name, width, mode, _ = roads[r]
            if mode == 2 or not name:
                continue
            if street and street != name:
                continue
            l = lanes[r]
            b = l.interpolate(l.project(a))
            d = b.distance(a)
            if d < width / 2 + 0.75 or d > 29:
                continue
            facing = ((b.x - a.x) * (v - y) - (b.y - a.y) * (u - x)) / w.length / d
            if facing < 0.74:
                continue
            ray = LineString([a, b])
            if len(
                newTree.query(
                    LineString([ray.interpolate(0.12), b]), predicate="intersects"
                )
            ):
                continue
            score = a.distance(pt) * 1.9 + d * 0.32 + (1 - facing) * 12
            options.append((score, [i, j, int(r), [xy(a), xy(b)]]))
    return min(options) if options else None


def best_front(pt, street="", limit=9):
    options = []
    for i in newTree.query(pt.buffer(limit)):
        i = int(i)
        dist = footprints[i].distance(pt)
        if dist > limit:
            continue
        f = frontage(i, pt, street=street)
        if f:
            options.append((f[0] + dist * 2, f[1]))
    return min(options)[1] if options else None


def number(i, j, wall):
    opts = [(pt.distance(Point(wall)), no) for pt, no, tip, k in byHouse[i] if k == j]
    return min(opts)[1] if opts and min(opts)[0] < 4 else ""


shops = []
for name, food, _, _, r, (a, b) in data["shops"]:
    pos = min(
        (pos for pos, t in pois if t.get("name") == name),
        key=lambda pos: math.dist(pos, a),
        default=a,
    )
    f = (
        best_front(Point(pos), roads[r][0])
        or best_front(Point(a), roads[r][0], 15)
        or best_front(Point(pos), limit=16)
    )
    assert f, name
    print(name, roads[f[2]][0], pos, f)
    shops.append([name, food, *f, number(f[0], f[1], f[3][0])])

homes = []
for i, entries in byHouse.items():
    ring, n, kind, title = buildings[i]
    if (
        n < 2
        or kind not in ("yes", "residential", "apartments")
        or (title and "apt" not in norm(title) and "apartman" not in norm(title))
    ):
        continue
    if any(s[2] == i for s in shops):
        continue
    for pt, no, tip, j in entries:
        if tip != 1 or not district.contains(pt):
            continue
        found = frontage(i, pt, edge=j, door=True)
        if not found:
            continue
        score, f = found
        label = title if title else "No. " + no
        homes.append([label, "", *f, no])
        break
homes.sort(key=lambda h: (not bool(buildings[h[2]][3]), h[2]))
# Keep the first job close to the starting point.
k = min(range(len(homes)), key=lambda j: math.dist(homes[j][5][0], (542, 438)))
homes[9], homes[k] = homes[k], homes[9]
print("homes", len(homes), homes[9])


# Match public storefronts to nearby walls, prioritising OSM and requiring a
# consistent road or a point inside the building for supplemental POIs.
def category(tag):
    if tag in {"pharmacy", "personal_care_and_beauty_store", "chemist", "cosmetics"}:
        return 7
    if tag in {"electronics_store", "mobile_phone", "electronics", "computer"}:
        return 5
    if tag in {"appliance", "houseware", "hardware_home_and_garden_store"}:
        return 4
    if tag in {
        "bank",
        "bank_or_credit_union",
        "office",
        "hairdresser",
        "beauty",
        "optician",
        "personal_or_beauty_service",
    }:
        return 6
    if tag in {
        "cafe",
        "bakery",
        "coffee_shop",
        "dessert_shop",
        "ice_cream",
        "tea_house",
        "bar",
        "pub",
        "bar_or_pub",
    }:
        return 0
    if tag in {
        "restaurant",
        "fast_food",
        "casual_eatery",
        "fast_food_restaurant",
        "food_court",
    }:
        return 1
    if tag in {
        "supermarket",
        "convenience",
        "food_and_beverage_store",
        "grocery_store",
        "greengrocer",
        "marketplace",
    }:
        return 3
    return 2


def short_name(name):
    return re.split(r"bahceli|ankara|subesi|7cadde", norm(name))[0]


def matchstreet(street, name):
    key = norm(name.split()[0])
    street = norm(street)
    if key == "askabat":
        return "askabat" in street or "7cad" in street or "askaabat" in street
    if key.isdigit():
        return bool(re.search(r"(?<!\d)" + key + "(?:sok|sk)", street))
    return len(key) > 3 and key in street


records = []
for pos, t in pois:
    tag = t.get("amenity", t.get("shop", t.get("craft", "")))
    name = t.get("name")
    if (
        not name
        or not tag
        or tag
        in (
            "atm",
            "school",
            "hospital",
            "taxi",
            "place_of_worship",
            "university",
            "parking",
            "kindergarten",
            "clinic",
            "post_box",
        )
    ):
        continue
    records.append((2, name, pos, tag, t.get("addr:street", "")))
allowed = {
    "bank_or_credit_union",
    "personal_or_beauty_service",
    "fashion_and_apparel_store",
    "electronics_store",
    "flowers_and_gifts_store",
    "personal_care_and_beauty_store",
    "pharmacy",
    "hardware_home_and_garden_store",
    "book_store",
    "sporting_goods_store",
    "pet_store",
    "shoe_store",
    "optician",
    "jewelry_store",
}
for uid, x, y, name, confidence, tag, status, addr, src in json.loads(
    (sources / "ovplaces.json").read_text()
):
    if (
        (confidence or 0) < 0.76
        or status == "closed"
        or not name
        or not addr
        or "Foursquare" in src
    ):
        continue
    if category(tag) == 2 and tag not in allowed:
        continue
    pos = proj(x, y)
    if not zone.contains(Point(pos)):
        continue
    records.append((confidence, name, pos, tag, addr))

used = defaultdict(list)
labels = list(data["labels"])
accepted = []
for name, food, i, j, r, (wall, street), num in shops + homes:
    used[i, j].append((Point(wall), name, food, True))
    if food:
        accepted.append((name, wall))
for conf, name, pos, tag, addr in sorted(records, reverse=True):
    if any(
        math.dist(pos, p) < 55
        and (
            norm(name) == norm(n)
            or (
                len(short_name(n)) > 2
                and (
                    short_name(n) in norm(name)
                    or short_name(name)
                    and short_name(name) in norm(n)
                )
            )
        )
        for n, p in accepted
    ):
        continue
    pt = Point(pos)
    f = best_front(pt, limit=6 if conf == 2 else 3.5)
    if not f:
        continue
    i, j, r, (a, b) = f
    wall = Point(a)
    if pt.distance(wall) > (14 if conf == 2 else 9):
        continue
    if conf < 2:
        if not matchstreet(addr, roads[r][0]) and not (
            footprints[i].contains(pt) and conf > 0.9
        ):
            continue
        nums = re.findall(r"(?:no\.?\s*:?\s*|\s)(\d+)[a-z]?$", addr.lower().strip())
        if (
            nums
            and byHouse[i]
            and not any(re.match(nums[0] + r"(?!\d)", v[1]) for v in byHouse[i])
        ):
            continue
    if any(wall.distance(q) < 3.45 for q, _, _, _ in used[i, j]):
        continue
    used[i, j].append((wall, name, tag, False))
    accepted.append((name, pos))
    if not any(n == name and math.dist(pos, p) < 15 for p, n in labels):
        labels.append([pos, name])
    kind = category(tag)
    if re.search("beko|arcelik|vestel|siemens|bosch", norm(name)):
        kind = 4
    if re.search("turktelekom|turkcell|vodafone", norm(name)):
        kind = 5
    if re.search("eczane|watsons|gratis|flormar", norm(name)):
        kind = 7
    if re.search("doner|kebap|burger|pizza|aspava", norm(name)):
        kind = 1
    if re.search("bufe|market", norm(name)):
        kind = 3
    details["fronts"].append([name, kind, i, j, a, int(conf == 2)])
print("supplemental stores", Counter(f[-1] for f in details["fronts"]))
for i, entries in byHouse.items():
    for pt, no, tip, j in entries:
        if tip != 1:
            continue
        w = walls[i][j]
        if w.length < 2:
            continue
        a = w.interpolate(max(1, min(w.length - 1, w.project(pt))))
        if any(a.distance(f[0]) < 2.9 for f in used[i, j]):
            continue
        used[i, j].append((a, "", "", False))
        details["entries"].append([i, j, xy(a)])
        break

data.update(details)
data.update(
    shops=shops,
    homes=homes,
    houses=buildings,
    labels=labels,
    municipal=official,
    source="Ankara Büyükşehir Belediyesi • Şeffaf Ankara CC BY 4.0 | © OpenStreetMap contributors • ODbL 1.0 | Overture Maps Places • see kaynaklar.html",
)
print({k: len(v) for k, v in data.items() if isinstance(v, list)})
(folder / "ankara.js").write_text(
    "// Local metres, east / south. Derived map data: ODbL 1.0. See kaynaklar.html.\nexport default "
    + json.dumps(data, ensure_ascii=False, separators=(",", ":"))
    + "\n"
)
