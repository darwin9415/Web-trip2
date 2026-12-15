#!/usr/bin/env python3
"""Pasang theme-fix.css ke semua file .html di folder ini (atau folder yang diberikan).
Pakai:  python3 apply.py            -> folder saat ini
        python3 apply.py ../Web-trip2
"""
import sys, pathlib

folder = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else ".")
tag = '<link rel="stylesheet" href="theme-fix.css">'
done = 0
for f in sorted(folder.glob("*.html")):
    s = f.read_text(encoding="utf-8")
    if "theme-fix.css" in s:
        print("lewati (sudah ada):", f.name); continue
    if "</head>" not in s:
        print("lewati (tanpa </head>):", f.name); continue
    f.write_text(s.replace("</head>", "  " + tag + "\n</head>", 1), encoding="utf-8")
    print("dipasang:", f.name); done += 1
print(f"Selesai. {done} file diubah. Pastikan theme-fix.css ada di folder yang sama dengan index.html.")
