#!/usr/bin/env bash
# Installs the APK on a running emulator, walks the first screens and saves
# screenshots + logcat to $OUT. Fails if the app crashes.
set -uo pipefail
APK="$1"; OUT="${2:-emulator-out}"; PKG="${PKG:-app.hearthleaf.demlik}"
mkdir -p "$OUT"
shot() { sleep "${2:-3}"; adb exec-out screencap -p > "$OUT/$1.png"; echo "shot $1"; }
tap_text() {
  adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1
  adb shell cat /sdcard/ui.xml > "$OUT/ui-last.xml"
  local b
  b=$(python3 - "$1" "$OUT/ui-last.xml" <<'PY'
import re,sys
want=sys.argv[1]; xml=open(sys.argv[2],encoding='utf-8',errors='ignore').read()
for m in re.finditer(r'<node [^>]*>', xml):
    n=m.group(0)
    t=re.search(r'text="([^"]*)"',n); d=re.search(r'content-desc="([^"]*)"',n)
    if (t and t.group(1)==want) or (d and d.group(1)==want):
        x1,y1,x2,y2=map(int,re.search(r'bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"',n).groups())
        print((x1+x2)//2,(y1+y2)//2); break
PY
)
  if [ -n "$b" ]; then adb shell input tap $b; echo "tap '$1' at $b"; else echo "NOT FOUND: '$1'"; fi
}

adb logcat -c
adb install -r "$APK" || exit 1
adb shell settings put system screen_off_timeout 600000
adb shell monkey -p "$PKG" -c android.intent.category.LAUNCHER 1 >/dev/null
shot 01-launch 25
tap_text "Save my choice"
shot 02-home 5
tap_text "Town stress test"
shot 03-town-stress 15
adb shell input swipe 500 600 200 900 800
adb shell input swipe 200 900 700 500 800
shot 04-town-stress-after-pan 6
adb shell input keyevent KEYCODE_BACK
tap_text "Lock detection probe"
shot 05-focus-probe 4
adb shell input keyevent KEYCODE_HOME
sleep 3
adb shell monkey -p "$PKG" -c android.intent.category.LAUNCHER 1 >/dev/null
shot 06-focus-probe-after-home 5
adb shell input keyevent KEYCODE_SLEEP
sleep 5
adb shell input keyevent KEYCODE_WAKEUP
adb shell wm dismiss-keyguard 2>/dev/null || adb shell input keyevent 82
shot 07-focus-probe-after-lock 6
adb shell input keyevent KEYCODE_BACK
tap_text "Settings"
shot 08-settings 4
tap_text "Türkçe"
shot 09-settings-tr 3
tap_text "Dark"; tap_text "Koyu"
shot 10-settings-dark 3

adb logcat -d > "$OUT/logcat.txt"
grep -E "FATAL EXCEPTION|ReactNativeJS.*(Error|error)" "$OUT/logcat.txt" > "$OUT/errors.txt" || true
if grep -q "FATAL EXCEPTION" "$OUT/errors.txt"; then echo "App crashed"; cat "$OUT/errors.txt"; exit 1; fi
echo "Smoke test finished"
