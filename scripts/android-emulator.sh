#!/usr/bin/env bash
set -euo pipefail

# Create (once) and boot the project-local emulator, then forward Metro and the local API ports.
android_project_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
avd_root="$android_project_root/.local/android-tools/avd"
avd_name="lokal_api36"
mkdir -p "$avd_root/$avd_name.avd"
if [[ ! -f "$avd_root/$avd_name.ini" ]]; then
  printf 'avd.ini.encoding=UTF-8\npath=%s\ntarget=android-36\n' "$avd_root/$avd_name.avd" > "$avd_root/$avd_name.ini"
  cat > "$avd_root/$avd_name.avd/config.ini" <<'CONFIG'
AvdId=lokal_api36
avd.ini.displayname=Lokal API 36
abi.type=arm64-v8a
hw.cpu.arch=arm64
image.sysdir.1=system-images/android-36/google_apis/arm64-v8a/
tag.id=google_apis
target=android-36
hw.lcd.width=1080
hw.lcd.height=2400
hw.lcd.density=420
hw.ramSize=2048
disk.dataPartition.size=6G
hw.keyboard=yes
hw.gpu.enabled=yes
hw.gpu.mode=auto
hw.gps=yes
CONFIG
fi

env_run() { "$android_project_root/scripts/android-env.sh" "$@"; }
if ! env_run adb devices | grep -q '^emulator-'; then
  nohup "$android_project_root/scripts/android-env.sh" emulator -avd "$avd_name" -no-snapshot-save -no-boot-anim -no-audio \
    > "$android_project_root/.local/emulator.log" 2>&1 &
  env_run adb wait-for-device
  until [[ "$(env_run adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" == 1 ]]; do sleep 2; done
fi
env_run adb reverse tcp:8081 tcp:8081
env_run adb reverse tcp:8787 tcp:8787
printf 'Emulator %s ready; ports 8081 (Metro) and 8787 (local API) forwarded.\n' "$avd_name"
