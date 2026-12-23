#!/usr/bin/env bash
# Installs the release build on an emulator, opens it, and fails if it crashes.
# Usage: app-smoke-android.sh <apk> <folder for screenshots>
set -xeuo pipefail
APK=$1 OUT=$2
mkdir -p "$OUT"
export PATH="$ANDROID_HOME/cmdline-tools/latest/bin:$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$PATH"
# The tools otherwise disagree about where the virtual phone is stored on GitHub's machines.
export ANDROID_AVD_HOME="$HOME/.android/avd"; mkdir -p "$ANDROID_AVD_HOME"
IMAGE='system-images;android-36;google_apis;x86_64'
(yes || true) | sdkmanager --install emulator "$IMAGE" >/dev/null
echo no | avdmanager create avd -n phone -k "$IMAGE" -d pixel_7 --force
emulator -avd phone -no-window -no-audio -no-boot-anim -no-snapshot -gpu swiftshader_indirect -memory 3072 >"$OUT/emulator.txt" 2>&1 &
EMULATOR=$!
trap 'adb emu kill || true' EXIT
sleep 15; kill -0 $EMULATOR || { cat "$OUT/emulator.txt"; exit 1; }
timeout 420 adb wait-for-device shell 'while [ "$(getprop sys.boot_completed)" != 1 ]; do sleep 2; done'
adb install "$APK"
adb logcat -c
adb shell am start -W -n za.co.pilotfile.app/.MainActivity
sleep 25
adb exec-out screencap -p > "$OUT/android-1-home.png"
# What is on the screen, with positions: fails when the home page has not been drawn.
# A web view only describes its page once something has asked for it, so the first look or two come back empty.
for _ in 1 2 3 4 5 6; do
  adb shell uiautomator dump /sdcard/ui.xml >/dev/null || true
  adb shell cat /sdcard/ui.xml > "$OUT/screen.xml" || true
  if grep -q 'text="Courses"\|content-desc="Courses"' "$OUT/screen.xml"; then break; fi
  sleep 5
done
python3 - "$OUT/screen.xml" <<'PY'
import re, sys
seen = [(m[0] or m[1], m[2]) for m in re.findall(r'<node[^>]*? text="([^"]*)"[^>]*? content-desc="([^"]*)"[^>]*? bounds="([^"]*)"', open(sys.argv[1]).read())]
seen = [s for s in seen if s[0]]
print(*seen[:40], sep='\n')
if not any('Courses' in t for t, _ in seen): sys.exit('::error::The home page did not appear')
PY
adb shell dumpsys window | grep -m3 -iE 'statusBars.*frame' || true
adb shell am start -W -a android.intent.action.VIEW -d https://pilotfile.co.za/logbook za.co.pilotfile.app
sleep 8
adb exec-out screencap -p > "$OUT/android-2-link-to-logbook.png"
adb logcat -d > "$OUT/logcat.txt"
adb shell pidof za.co.pilotfile.app || { echo "::error::The app closed by itself"; grep -A30 'FATAL EXCEPTION' "$OUT/logcat.txt" || true; exit 1; }
