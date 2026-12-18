#!/usr/bin/env bash
# Usage: bash scripts/perf-frames.sh <label>
# Android only (adb + Expo Go). Open the screen to measure on the phone first (a list with enough orders to scroll).
# Scrolls the list four times down and four times up, then prints the frame statistics.
ADB="${ADB:-${LOCALAPPDATA:-$HOME/Library}/Android/Sdk/platform-tools/adb}"
[ -x "$ADB" ] || [ -x "$ADB.exe" ] || { echo "adb not found at $ADB (set ADB=...)" >&2; exit 1; }
[ -x "$ADB.exe" ] && ADB="$ADB.exe"
PKG=host.exp.exponent
"$ADB" shell dumpsys gfxinfo "$PKG" reset >/dev/null
for _ in 1 2 3 4; do "$ADB" shell input swipe 540 1700 540 600 250; sleep 0.4; done
for _ in 1 2 3 4; do "$ADB" shell input swipe 540 600 540 1700 250; sleep 0.4; done
echo "== $1"
"$ADB" shell dumpsys gfxinfo "$PKG" | grep -E "Total frames rendered|Janky frames|50th percentile|90th percentile|95th percentile|99th percentile"
