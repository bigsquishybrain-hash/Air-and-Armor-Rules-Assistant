#!/usr/bin/env python3
"""Chart snips + page scans. usage: build_images.py SRC_DIR
Crop boxes in tools/charts.json are on 150-dpi renders (f = ch: Charts & Tables booklet, sa/sb: Sequences Cards 1/2).
Page scans: V Corps rule booklets 1-2, Wurzburg Living Rules (11-15-26), Charts & Tables booklet, Sequences Cards."""
import json, os, subprocess, sys, tempfile, glob
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); APP = os.path.join(HERE, ".."); SRC = sys.argv[1]
def F(p): return glob.glob(os.path.join(SRC, p))[0]
tmp = tempfile.mkdtemp()
PDF = {"ch": F("Charts_version42*.pdf"), "sa": F("Turn Sequences_1*.pdf"), "sb": F("Turn Sequences_2*.pdf")}
for k, f in ({} if os.environ.get("ONLY") else PDF).items(): subprocess.run(["pdftoppm", "-r", "150", "-png", f, os.path.join(tmp, k)], check=True)
def page(k, n):
    for f in os.listdir(tmp):
        if f.startswith(k + "-") and int(f.rsplit("-", 1)[1].split(".")[0]) == n: return os.path.join(tmp, f)
for d in ("charts", "pages", "data"): os.makedirs(os.path.join(APP, d), exist_ok=True)
out = []
for c in ([] if os.environ.get("ONLY") else json.load(open(os.path.join(HERE, "charts.json")))):
    im = Image.open(page(c["f"], c["p"])).convert("RGB").crop(tuple(c["b"]))
    im.save(os.path.join(APP, "charts", c["id"] + ".webp"), quality=82)
    out.append({"id": c["id"], "t": c["t"], "r": c["r"], "w": im.width, "h": im.height, "seq": c.get("seq", 0)})
if not os.environ.get("ONLY"): open(os.path.join(APP, "data", "charts.js"), "w").write("window.AA_CHARTS=" + json.dumps(out, separators=(",", ":")) + ";\n")
print(len(out), "charts")
BOOKS = [("vc1", F("AAVC_Part1*.pdf"), 120), ("vc2", F("AAVC_Part2*.pdf"), 120), ("wz", F("Air__Armor_Wurzburg_Living_Rules_11-15-26.pdf"), 120), ("vcpb", F("AAVC_Playbook*.pdf"), 120), ("wzpb", F("A-A W*rsburg_PlayBook*.pdf"), 120), ("ct", PDF["ch"], 130), ("seq", None, 130)]
ONLY = os.environ.get("ONLY", "").split(",") if os.environ.get("ONLY") else None
try: meta = json.loads(open(os.path.join(APP, "data", "books.js")).read().split("=", 1)[1].rstrip(";\n"))
except Exception: meta = {}
for key, f, dpi in BOOKS:
    if ONLY and key not in ONLY: continue
    d = tempfile.mkdtemp()
    srcs = [f] if f else [PDF["sa"], PDF["sb"]]
    files = []
    for j, s in enumerate(srcs):
        subprocess.run(["pdftoppm", "-r", str(dpi), "-png", s, os.path.join(d, "%s%d" % (key, j))], check=True)
        files += sorted(glob.glob(os.path.join(d, "%s%d-*.png" % (key, j))), key=lambda x: int(x.rsplit("-", 1)[1].split(".")[0]))
    W = 1100
    for i, g in enumerate(files, 1):
        im = Image.open(g).convert("RGB"); im = im.resize((W, round(im.height * W / im.width)), Image.LANCZOS)
        im.save(os.path.join(APP, "pages", "%s-%03d.webp" % (key, i)), quality=66); os.remove(g)
    meta[key] = {"n": len(files), "w": W, "h": im.height}
    print(key, len(files), im.size)
open(os.path.join(APP, "data", "books.js"), "w").write("window.AA_BOOKS=" + json.dumps(meta, separators=(",", ":")) + ";\n")
