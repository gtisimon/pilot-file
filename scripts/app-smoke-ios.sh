#!/usr/bin/env bash
# Builds for the iPhone simulator, opens the app, and fails if it crashes. Screenshots go to the folder given.
set -euo pipefail
OUT=$1; mkdir -p "$OUT"
xcodebuild build -project ios/App/App.xcodeproj -scheme App -configuration Debug -sdk iphonesimulator \
  -destination 'generic/platform=iOS Simulator' -derivedDataPath /tmp/sim -skipPackagePluginValidation -skipMacroValidation -quiet ARCHS="$(uname -m)" CODE_SIGNING_ALLOWED=NO
ID=$(xcrun simctl list devices available -j | python3 -c "
import json,sys
d=[x for r,v in json.load(sys.stdin)['devices'].items() if 'iOS' in r for x in v if x['name'].startswith('iPhone')]
print(d[-1]['udid'])")
xcrun simctl boot "$ID"
xcrun simctl bootstatus "$ID" -b >/dev/null
xcrun simctl install "$ID" /tmp/sim/Build/Products/Debug-iphonesimulator/App.app
xcrun simctl launch "$ID" za.co.pilotfile.app
sleep 20
xcrun simctl io "$ID" screenshot "$OUT/iphone-home.png"
xcrun simctl spawn "$ID" launchctl list | grep -q za.co.pilotfile.app || { echo "::error::The app closed by itself"; exit 1; }
# Left running, it slows down the rest of the build.
xcrun simctl shutdown "$ID"
