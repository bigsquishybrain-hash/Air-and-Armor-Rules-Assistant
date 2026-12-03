#!/usr/bin/env python3
"""Extract Air & Armor rules text into data/rules.js.
usage: build_rules.py SRC_DIR OUT_JS
V Corps: AAVC_Part1/Part2 (2 columns). Wurzburg: the 11-15-26 Living Rules (1 column, letter; red text = material changes).
Headings: a line that starts with a bold "[n.n...]"; deeper cases carry their title up to the first full stop."""
import sys, re, json, os, glob, collections
import pdfplumber
SRC, OUT = sys.argv[1], sys.argv[2]
def F(pat): return glob.glob(os.path.join(SRC, pat))[0]
HEAD = re.compile(r"^\[(\d{1,2}(?:\.\d{1,2}){1,4})\]\s*(.*)$")
ERRH = {"SCENARIO ERRATA": "ERR-S", "CHARTS & TABLES ERRATA": "ERR-C", "MAP ERRATA": "ERR-M", "UNIT ERRATA": "ERR-U"}
def bold(ch): f = ch["fontname"]; return "Bold" in f or "Cambria" in f or "Days" in f
def red(ch): c = ch.get("non_stroking_color"); return isinstance(c, (tuple, list)) and len(c) == 3 and c[0] > .8 and c[1] < .2 and c[2] < .2
def clean(s): return s.replace("ﬁ", "fi").replace("ﬂ", "fl").replace("ﬀ", "ff").replace("ﬃ", "ffi").replace("ﬄ", "ffl").replace("­", "")
def fixsp(s):  # "fi rst", "eff ect" artefacts from split ligatures in the V Corps PDFs
    return re.sub(r"\b(fi|fl|ff|ffi|ffl) (?=[a-z])", r"\1", re.sub(r"(?<=[a-z])(ff|fi|fl) (?=[a-z])", r"\1", s))

LIG = set("ﬀﬁﬂﬃﬄ")
def lines_of(page, box, top, bot):
    ch = page.chars; bad = set()
    for i in range(1, len(ch)):
        if ch[i]["text"] == " " and ch[i-1]["text"] in LIG and ch[i]["x0"] < ch[i-1]["x1"] - .5: bad.add((round(ch[i]["x0"], 2), round(ch[i]["top"], 2)))
    c = page.crop(box)
    if bad: c = c.filter(lambda o: not (o.get("object_type") == "char" and o.get("text") == " " and (round(o["x0"], 2), round(o["top"], 2)) in bad))
    out = []
    for ln in c.extract_text_lines(return_chars=True, x_tolerance=1.5, y_tolerance=2.5):
        t = clean(ln["text"]).strip()
        if not t or ln["top"] < top or ln["top"] > bot: continue
        cs = [ch for ch in ln["chars"] if ch["text"].strip()]
        out.append({"t": t, "x": ln["x0"], "top": ln["top"], "bot": ln["bottom"], "b": bold(cs[0]) if cs else False,
                    "r": sum(1 for ch in cs if red(ch)) / max(1, len(cs)), "sz": cs[0]["size"] if cs else 10})
    return out

SECS = []
def run(path, book, cols, top, bot, skip, stop_index=True, errata=False):
    pdf = pdfplumber.open(path); cur = None; seen = set()
    for pno, page in enumerate(pdf.pages, 1):
        if pno in skip: continue
        allL = []
        for box in cols(page): allL += [l for l in lines_of(page, box, top, page.height - bot)]
        allL = [l for l in allL if not re.search(r"\.{5,}\s*\d*$|\.{8,}", l["t"])]   # table of contents
        buf, red_n, tot, last = "", 0, 0, None
        def flush():
            nonlocal buf, red_n, tot
            if buf and cur is not None:
                p = buf.strip()
                cur["x"].append(p)
                if tot and red_n / tot > .6: cur.setdefault("chg", []).append(len(cur["x"]) - 1)
            buf, red_n, tot = "", 0, 0
        for l in allL:
            t = l["t"]
            if re.match(r"^(-?\d{1,3}-?|\(\d+\)|Copyright ©.*|Air & Armor: V Corps.*Compass Games, LLC|Air & Armor: V Corps|Booklet [12])$", t): continue
            m = HEAD.match(t)
            if m and l["b"] and m.group(1) not in seen and not t.endswith(".."):
                flush(); n = m.group(1); seen.add(n); rest = m.group(2).strip()
                if n.count(".") >= 2 or not re.match(r"^[A-Z0-9 &/,()’'\-\[\]:]+$", rest.split(".")[0] if rest else "X"):
                    mm = re.match(r"^(.{2,90}?[.:!?])(\s+(.*))?$", rest)
                    title, body = (mm.group(1).rstrip("."), mm.group(3) or "") if mm else (rest[:80], "")
                    if len(title) > 48 or not mm: title, body = " ".join(rest.split()[:7]) + "…", rest
                else:
                    title, body = rest, ""
                if n.endswith(".0"): n = n[:-2]
                if stop_index and n == "52": cur = None; last = None; continue
                cur = {"n": n, "t": title.strip(" .:").title() if title.isupper() else title.strip(" .:"), "b": book, "p": pno, "x": []}
                SECS.append(cur); buf = body; red_n = int(l["r"] * len(body)); tot = len(body); last = l; continue
            if errata and l["b"] and t.rstrip(" .") in ERRH:
                flush(); cur = {"n": ERRH[t.rstrip(" .")], "t": t.title(), "b": book, "p": pno, "x": []}; SECS.append(cur); last = l; continue
            if cur is None: continue
            brk = False
            if last is not None:
                gap = l["top"] - last["bot"]
                if gap > 4.5 or gap < -20: brk = True
                elif re.match(r"^(\d{1,2}\.|[a-z]\)|•|▶|Example|EXAMPLE|Design Note|Player Note|Play Note|Note:|Exception|Important)", t): brk = True
                elif l["b"] and re.match(r"^\[\d", t): brk = True
            if brk: flush()
            if buf.endswith("-") and not buf.endswith(" -") and t[:1].islower(): buf = buf[:-1] + t
            else: buf = (buf + " " + t).strip()
            red_n += l["r"] * len(t); tot += len(t); last = l
        flush()
    return pdf

def two(page):
    W, H = page.width, page.height
    return [(0, 0, W / 2, H), (W / 2, 0, W, H)]
def one(page): return [(0, 0, page.width, page.height)]
run(F("AAVC_Part1*.pdf"), "vc1", two, 44, 30, skip=(1,))
run(F("AAVC_Part2*.pdf"), "vc2", two, 44, 30, skip=(1,))
VC = SECS; SECS = []
run(F("Air__Armor_Wurzburg_Living_Rules_11-15-26.pdf"), "wz", one, 40, 40, skip=(), errata=True)
WZ = SECS
# Wurzburg numbered lists: pdfplumber gives "1." then the text on the same line; merge orphans "1." paragraphs
def tidy(L):
    for s in L:
        xs = []
        for p in s["x"]:
            if xs and re.match(r"^\d{1,2}\.$", xs[-1]): xs[-1] = xs[-1] + " " + p
            else: xs.append(p)
        s["x"] = xs
    return L
VC, WZ = tidy(VC), tidy(WZ)
for L in (VC, WZ):
    for s in L:
        if not s.get("chg"): s.pop("chg", None)
open(OUT, "w").write("window.AA_RULES=" + json.dumps({"VC": VC, "WZ": WZ}, ensure_ascii=False, separators=(",", ":")) + ";\n")
for k, L in (("VC", VC), ("WZ", WZ)):
    tops = [s["n"] for s in L if "." not in s["n"]]
    print(k, len(L), "sections", sum(len(" ".join(s["x"])) for s in L) // 1024, "KB; tops:", " ".join(tops))
