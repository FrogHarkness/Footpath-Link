#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
OUT="build/Footpath Link.app"
S="build/staging"
mkdir -p "$S/Contents/MacOS"
python3 Tools/pack.py "$S/Contents"
xcrun swift Tools/Icon.swift
iconutil -c icns build/AppIcon.iconset -o "$S/Contents/Resources/AppIcon.icns"
for arch in arm64 x86_64; do
  xcrun swiftc -swift-version 5 -target "$arch-apple-macos13.0" -O Sources/*.swift -o "build/$arch"
done
lipo -create build/arm64 build/x86_64 -output "$S/Contents/MacOS/FootpathLink"
codesign --force --sign - --identifier io.github.frogharkness.FootpathLink "$S"
codesign --verify --strict "$S"
if [[ -d "$OUT" ]]; then mv "$OUT" "build/previous-$(date +%s).app"; fi
mv "$S" "$OUT"
ditto -c -k --norsrc --keepParent "$OUT" build/Footpath-Link-macOS-universal.zip
(cd build && shasum -a 256 Footpath-Link-macOS-universal.zip > SHA256SUMS)
echo "$OUT"
