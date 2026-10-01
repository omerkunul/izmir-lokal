#!/usr/bin/env bash
set -euo pipefail

# Run one command with the project-local Android toolchain; no shell profile changes.
android_project_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
android_tools_root="$android_project_root/.local/android-tools"
android_java_root="$android_tools_root/jdk/Contents/Home"
android_sdk_root="$android_tools_root/sdk"

if [[ ! -x "$android_java_root/bin/java" ]]; then
  printf 'Local JDK missing. Run scripts/android-setup.sh first.\n' >&2
  exit 1
fi
if [[ $# -eq 0 ]]; then
  printf 'Usage: scripts/android-env.sh COMMAND [ARGUMENTS...]\n' >&2
  exit 2
fi

mkdir -p "$android_tools_root/gradle" "$android_tools_root/user"
exec env \
  JAVA_HOME="$android_java_root" \
  ANDROID_HOME="$android_sdk_root" \
  ANDROID_SDK_ROOT="$android_sdk_root" \
  ANDROID_USER_HOME="$android_tools_root/user" \
  ANDROID_AVD_HOME="$android_tools_root/avd" \
  GRADLE_USER_HOME="$android_tools_root/gradle" \
  PATH="$android_java_root/bin:$android_sdk_root/platform-tools:$android_sdk_root/emulator:$android_sdk_root/cmdline-tools/latest/bin:$PATH" \
  "$@"
