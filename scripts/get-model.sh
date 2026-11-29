#!/usr/bin/env bash
# Downloads the Vosk small Hindi model (Apache 2.0, ~42 MB) and repacks it as the
# .tar.gz that vosk-browser loads. Run once: npm run model
set -euo pipefail
NAME=vosk-model-small-hi-0.22
OUT="$(cd "$(dirname "$0")/.." && pwd)/public/models"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
mkdir -p "$OUT"
if [ -f "$OUT/$NAME.tar.gz" ]; then echo "Model already at public/models/$NAME.tar.gz"; exit 0; fi
echo "Downloading $NAME…"
curl -fL --progress-bar "https://alphacephei.com/vosk/models/$NAME.zip" -o "$TMP/model.zip"
unzip -q "$TMP/model.zip" -d "$TMP"
tar -C "$TMP" -czf "$OUT/$NAME.tar.gz" "$NAME"
echo "Saved public/models/$NAME.tar.gz ($(du -h "$OUT/$NAME.tar.gz" | cut -f1))"
