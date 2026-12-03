# Air & Armor Rules Assistant

Unofficial table-side helper for Compass Games' Air & Armor series: **V Corps** and **Würzburg** (Living Rules 15 Nov 2026).
Turn / Activation Cycle / operation-cycle tracker from the shared Sequences Cards, fire combat calculator, chart snips from the shared Charts & Tables Booklet,
searchable rules for both games with page scans, and Ask. Works offline once installed.

Site files live at the repo root (GitHub Pages: main, /). Rebuild: `tools/build_rules.py SRC data/rules.js`, `tools/build_images.py SRC`, then `tools/assemble.py` (concatenates tools/src/p*.js into app.js and regenerates sw.js).
