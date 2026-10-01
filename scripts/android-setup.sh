#!/usr/bin/env bash
set -euo pipefail

android_project_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
android_tools_root="$android_project_root/.local/android-tools"
android_downloads="$android_tools_root/downloads"

if [[ "$(uname -s)" != Darwin || "$(uname -m)" != arm64 ]]; then
  printf 'This pinned local setup currently supports Apple Silicon macOS.\n' >&2
  exit 1
fi
mkdir -p "$android_downloads" "$android_tools_root/sdk/cmdline-tools"

android_fetch() {
  local url="$1" destination="$2" checksum="$3"
  if [[ ! -f "$destination" ]]; then
    curl --fail --location --retry 3 --connect-timeout 30 "$url" -o "$destination.part"
    mv "$destination.part" "$destination"
  fi
  printf '%s  %s\n' "$checksum" "$destination" | shasum -a 256 --check -
}

if [[ ! -x "$android_tools_root/jdk/Contents/Home/bin/java" ]]; then
  android_fetch \
    'https://github.com/adoptium/temurin17-binaries/releases/download/jdk-17.0.20.1%2B1/OpenJDK17U-jdk_aarch64_mac_hotspot_17.0.20.1_1.tar.gz' \
    "$android_downloads/temurin17.tar.gz" \
    '196d13ba5f10414bef7f6a05a9b3f00edacb18ebacef2b99485db9e2ee18f0e8'
  mkdir -p "$android_tools_root/jdk"
  tar -xzf "$android_downloads/temurin17.tar.gz" --strip-components=1 -C "$android_tools_root/jdk"
fi

if [[ ! -x "$android_tools_root/sdk/cmdline-tools/latest/bin/sdkmanager" ]]; then
  android_fetch \
    'https://dl.google.com/android/repository/commandlinetools-mac_arm64-15859902_latest.zip' \
    "$android_downloads/commandlinetools.zip" \
    '835b62a26162b229b441d1f6d4680383815a270809eb33522c0d480fa5002c4e'
  mkdir -p "$android_tools_root/commandline-extract"
  unzip -q -o "$android_downloads/commandlinetools.zip" -d "$android_tools_root/commandline-extract"
  mv "$android_tools_root/commandline-extract/cmdline-tools" "$android_tools_root/sdk/cmdline-tools/latest"
  rmdir "$android_tools_root/commandline-extract"
fi

"$android_project_root/scripts/android-env.sh" java -version
# Accept the standard SDK package licenses for these development tools only.
"$android_project_root/scripts/android-env.sh" sdkmanager \
  --sdk_root="$android_tools_root/sdk" \
  'platform-tools' 'platforms;android-36' 'build-tools;36.0.0' \
  'ndk;27.1.12297006' 'cmake;3.22.1' \
  'emulator' 'system-images;android-36;google_apis;arm64-v8a' < <(yes)

# Some sdkmanager builds unpack the NDK one level too deep (ndk/<version>/android-ndk-r27b).
android_ndk="$android_tools_root/sdk/ndk/27.1.12297006"
if [[ ! -f "$android_ndk/source.properties" && -d "$android_ndk/android-ndk-r27b" ]]; then
  (shopt -s dotglob; mv "$android_ndk/android-ndk-r27b"/* "$android_ndk/" && rmdir "$android_ndk/android-ndk-r27b")
fi

"$android_project_root/scripts/android-env.sh" sdkmanager \
  --sdk_root="$android_tools_root/sdk" --list_installed
