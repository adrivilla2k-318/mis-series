#!/usr/bin/env bash
# Genera dist/ para GitHub Pages: la app SIN data/snapshot.json (arranca vacía y pide el Excel).
set -euo pipefail
cd "$(dirname "$0")/.."
rm -rf dist && mkdir -p dist/src/core dist/icons
cp index.html manifest.webmanifest sw.js dist/
mkdir -p dist/src/ui && cp src/core/*.js dist/src/core/ && cp src/ui/* dist/src/ui/
cp icons/*.png dist/icons/
touch dist/.nojekyll
if [ -e dist/data ]; then echo "ERROR: dist contiene datos" >&2; exit 1; fi
echo "dist/ listo (sin datos personales):"; find dist -type f | sort
