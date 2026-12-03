#!/usr/bin/env python3
"""Find the dark-red chart title bars on each rendered page (150 dpi) and propose crop boxes. Writes tools/charts_auto.json."""
import sys, json, glob, os
import numpy as np, pdfplumber
from PIL import Image
IMG, SRC = sys.argv[1], sys.argv[2]
FILES = {"ch": "Charts_version42 1027.pdf", "sa": "Turn Sequences_1_v27 1027.pdf", "sb": "Turn Sequences_2_v27 1027.pdf"}
out = []
for key, pdfname in FILES.items():
    pdf = pdfplumber.open(os.path.join(SRC, pdfname))
    for f in sorted(glob.glob(os.path.join(IMG, key + "-*.png"))):
        pn = int(f.rsplit("-", 1)[1].split(".")[0])
        if key == "ch" and pn in (1, 2, 20): continue
        a = np.asarray(Image.open(f).convert("RGB")).astype(int)
        H, W, _ = a.shape
        red = (a[:, :, 0] > 100) & (a[:, :, 0] < 175) & (a[:, :, 1] < 60) & (a[:, :, 2] < 70)
        rows = red.sum(1)
        bars, y = [], 0
        while y < H:
            if rows[y] > 150:
                y0 = y
                while y < H and rows[y] > 150: y += 1
                if y - y0 >= 12:
                    cols = np.where(red[y0:y].sum(0) > (y - y0) * .6)[0]
                    # split into separate runs (two bars side by side)
                    runs, s0 = [], cols[0]
                    for i in range(1, len(cols)):
                        if cols[i] - cols[i - 1] > 20: runs.append((s0, cols[i - 1])); s0 = cols[i]
                    runs.append((s0, cols[-1]))
                    for x0, x1 in runs:
                        if x1 - x0 > 150: bars.append([int(x0), int(y0), int(x1), int(y)])
            y += 1
        nonwhite = (a.min(2) < 200)
        page = pdf.pages[pn - 1]; sc = 72 / 150
        for b in bars:
            x0, y0, x1, y1 = b
            below = [c for c in bars if c[1] > y1 and min(c[2], x1) - max(c[0], x0) > (x1 - x0) * .3]
            if below: bot = min(c[1] for c in below) - 6
            else:
                ys = np.where(nonwhite[y1:H - 40, x0:x1 + 1].sum(1) > 2)[0]
                bot = y1 + (int(ys[-1]) + 8 if len(ys) else 200)
                # footer: page number / copyright line at the very bottom
                bot = min(bot, H - 30)
            t = page.crop((x0 * sc, y0 * sc, x1 * sc, y1 * sc)).extract_text() or ""
            out.append({"f": key, "p": pn, "b": [max(0, x0 - 4), max(0, y0 - 4), min(W, x1 + 4), bot], "t": " ".join(t.split())})
json.dump(out, open(sys.argv[3], "w"), indent=0, ensure_ascii=False)
for o in out: print(o["f"], o["p"], o["b"], o["t"])
