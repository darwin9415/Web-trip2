#!/usr/bin/env python3
"""Komodo Season Trip — image pipeline for the redesign.

1. Decode the three base64 hero images embedded in kapal.json into real files.
2. Re-encode every photo with stronger WebP compression (same pixel dimensions).
3. Build light gallery thumbnails in img/ for the homepage gallery strip.
4. Update kapal.json so `img` points to external files (removes ~570KB of base64
   from every homepage and package page).
"""
from __future__ import annotations

import base64
import io
import json
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]

# Photos used by the homepage gallery strip -> thumb name in img/
GALLERY = {
    "padar.jpg": "g-padar.webp",
    "pink.jpg": "g-pink.webp",
    "komodo.jpg": "g-komodo.webp",
    "kelor.jpg": "g-kelor.webp",
    "batu.jpg": "g-batu.webp",
    "sylvia.jpg": "g-sylvia.webp",
    "waerebo.jpg": "g-waerebo.webp",
    "halfday-user-aerial.jpg": "g-aerial.webp",
    "halfday-user-boat.jpg": "g-boat.webp",
    "halfday-user-sunset.jpg": "g-sunset.webp",
}

# Decoded kapal.json heroes -> filename referenced from kapal.json `img`.
HERO_FILES = {
    0: "oneday-hero.webp",
    2: "charter-hero.webp",
    3: "citytour-hero.webp",
}


def encode(im: Image.Image, quality: int, max_w: int | None = None) -> bytes:
    if max_w and im.width > max_w:
        h = round(im.height * max_w / im.width)
        im = im.resize((max_w, h), Image.LANCZOS)
    buf = io.BytesIO()
    im.save(buf, "WEBP", quality=quality, method=6)
    return buf.getvalue()


def optimize_file(path: Path, quality: int = 74, max_w: int | None = None) -> None:
    im = Image.open(path).convert("RGB")
    data = encode(im, quality, max_w)
    if len(data) < path.stat().st_size:
        path.write_bytes(data)
        print(f"  {path.name:34s} -> {len(data)//1024:4d}KB")
    else:
        print(f"  {path.name:34s} kept ({path.stat().st_size//1024}KB)")


def main() -> None:
    print("1) Decoding kapal.json base64 heroes to external files")
    kapal_path = ROOT / "kapal.json"
    data = json.loads(kapal_path.read_text(encoding="utf-8"))
    for i, boat in enumerate(data["boats"]):
        img = boat.get("img", "")
        if img.startswith("data:"):
            raw = base64.b64decode(img.split(",", 1)[1])
            im = Image.open(io.BytesIO(raw)).convert("RGB")
            out = ROOT / HERO_FILES[i]
            out.write_bytes(encode(im, 76))
            boat["img"] = HERO_FILES[i]
            print(f"  boat {i} -> {HERO_FILES[i]} ({im.size[0]}x{im.size[1]}, {out.stat().st_size//1024}KB)")
    kapal_path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    print("2) Re-encoding site photos with stronger WebP compression")
    for path in sorted(ROOT.glob("*.webp")):
        if path.name.startswith(("logo", "icon", "favicon", "apple", "g-")):
            continue
        max_w = 1600 if path.name in ("hero.webp", "halfday-user-cover-sunset.webp", "bg.webp") else None
        optimize_file(path, quality=72 if "hero" in path.name or path.name == "hero.webp" else 74, max_w=max_w)
    for path in sorted(ROOT.glob("*.jpg")):
        if path.name == "og-komodo.jpg":  # keep the original OG asset untouched
            continue
        optimize_file(path, quality=74, max_w=1600)

    print("3) Building gallery thumbnails in img/")
    imgdir = ROOT / "img"
    imgdir.mkdir(exist_ok=True)
    for src, out in GALLERY.items():
        im = Image.open(ROOT / src).convert("RGB")
        data = encode(im, 70, max_w=720)
        (imgdir / out).write_bytes(data)
        print(f"  {out:16s} <- {src:28s} {len(data)//1024:3d}KB")

    print("Done.")


if __name__ == "__main__":
    main()
