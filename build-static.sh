#!/usr/bin/env sh
set -eu
python3 scripts/build_seo_pages.py
python3 scripts/validate_seo_output.py
rm -rf dist
mkdir -p dist
cp -- *.html *.js *.json *.jpg *.webp *.png *.txt sitemap.xml dist/
cp -R packages dist/packages
cp -R assets dist/assets
cp -R img dist/img
