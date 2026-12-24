#!/usr/bin/env bash
# Builds the nine pages for evolveearth.com into deploy/ee-map/public
set -e
cd "$(dirname "$0")/../.."; P=deploy/ee-map/public; mkdir -p "$P/soul-map"
php soul-map/build.php https://evolveearth.com/ "$P"
cp soul-map/address.js soul-map/app.js soul-map/soul-map.css "$P/soul-map/"; cp -r soul-signature "$P/"
