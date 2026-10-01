#!/usr/bin/env bash
set -euo pipefail

android_project_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
if [[ ! -x "$android_project_root/android/gradlew" ]]; then
  printf 'Generate native files first: npx expo prebuild --platform android --no-install\n' >&2
  exit 1
fi
cd "$android_project_root/android"
# arm64 covers current physical Android phones and Apple Silicon emulator images.
# Pass another -PreactNativeArchitectures value explicitly to override this default.
exec "$android_project_root/scripts/android-env.sh" ./gradlew \
  :app:assembleDebug --no-daemon --console=plain --max-workers=2 \
  -PreactNativeArchitectures=arm64-v8a "$@"
