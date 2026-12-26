#!/usr/bin/env bash
set -euo pipefail

cache=${EXPLAINER_CLIP_HOME:-$HOME/.cache/explainer-clip}
repo=https://github.com/anomalyco/bloodshot
pin=8613e1b2be8d854e224f47a7673864a2d613a6a6

for tool in git curl unzip bun ffmpeg ffprobe shasum; do
  command -v "$tool" >/dev/null || { echo "setup needs $tool on PATH" >&2; exit 1; }
done

bs=$cache/bloodshot
mkdir -p "$bs" "$cache/fonts" "$cache/dl"
[ -d "$bs/.git" ] || git -C "$bs" init -q
if [ "$(git -C "$bs" rev-parse -q --verify HEAD || true)" != "$pin" ]; then
  git -C "$bs" fetch -q --depth 1 "$repo" "$pin"
  git -C "$bs" checkout -q "$pin"
  rm -rf "$bs/pkg"
fi
"$bs/scripts/bloodshot" setup

font() {
  local family=$1 sum=$2 url=$3 zip="$cache/dl/${3##*/}"
  if ! echo "$sum  $zip" | shasum -a 256 -c - >/dev/null 2>&1; then
    curl -fsSL --proto '=https' -o "$zip" "$url"
    echo "$sum  $zip" | shasum -a 256 -c - >/dev/null || { echo "checksum mismatch: $zip" >&2; exit 1; }
  fi
  mkdir -p "$cache/fonts/$family"
  unzip -qo "$zip" -d "$cache/fonts/$family"
}

font space 53b415577d4139248555300710bea0d268c7a5be67b93de53b716a9736cabffd \
  https://github.com/floriankarsten/space-grotesk/releases/download/2.0.0/SpaceGrotesk-2.0.0.zip
font jb 6f6376c6ed2960ea8a963cd7387ec9d76e3f629125bc33d1fdcd7eb7012f7bbf \
  https://github.com/JetBrains/JetBrainsMono/releases/download/v2.304/JetBrainsMono-2.304.zip
font inter 9883fdd4a49d4fb66bd8177ba6625ef9a64aa45899767dde3d36aa425756b11e \
  https://github.com/rsms/inter/releases/download/v4.1/Inter-4.1.zip
font geist d1d0044f445342e257e83689207d38c0ebb027906b37f353d31ffb773af13232 \
  https://github.com/vercel/geist-font/releases/download/v1.10.0/geist-font-v1.10.0.zip

here=$(cd "$(dirname "$0")" && pwd)
mkdir -p "$cache/tts"
cp "$here/tts/package.json" "$here/tts/bun.lock" "$cache/tts/"
(cd "$cache/tts" && bun install --frozen-lockfile --silent)
EXPLAINER_CLIP_HOME=$cache bun "$here/narrate.ts" --batch '["Ready."]' --voice af_heart

echo "explainer-clip ready in $cache"
