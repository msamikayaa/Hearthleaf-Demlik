#!/usr/bin/env bash
# Installs the APK on a running emulator, walks the main flows and saves
# screenshots + logcat to $OUT. Fails if the app crashes.
set -uo pipefail
APK="$1"; OUT="${2:-emulator-out}"; PKG="${PKG:-app.semaver.focus}"
mkdir -p "$OUT"
shot() { sleep "${2:-3}"; dismiss_anr; adb exec-out screencap -p > "$OUT/$1.png"; echo "shot $1"; }
# Tap the element whose text or content-desc equals $1 (falls back to prefix match).
# Dismiss system "isn't responding" dialogs that slow CI emulators show.
dismiss_anr() {
  adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1
  if adb shell cat /sdcard/ui.xml | grep -q "isn&apos;t responding\|isn't responding"; then
    echo "dismissing ANR dialog"
    local b
    b=$(adb shell cat /sdcard/ui.xml | python3 -c "import re,sys;x=sys.stdin.read();m=re.search(r'text=\"Wait\"[^>]*bounds=\"\[(\d+),(\d+)\]\[(\d+),(\d+)\]\"',x);print(f'{(int(m[1])+int(m[3]))//2} {(int(m[2])+int(m[4]))//2}' if m else '')")
    if [ -n "$b" ]; then adb shell input tap $b; else adb shell input keyevent KEYCODE_BACK; fi
    sleep 2
  fi
}
tap_text() {
  dismiss_anr
  adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1
  adb shell cat /sdcard/ui.xml > "$OUT/ui-last.xml"
  local b
  b=$(python3 - "$1" "$OUT/ui-last.xml" <<'PY'
import re,sys
want=sys.argv[1]; xml=open(sys.argv[2],encoding='utf-8',errors='ignore').read()
nodes=re.findall(r'<node [^>]*>', xml)
def labels(n):
    out=[]
    for k in ('text','content-desc'):
        m=re.search(k+r'="([^"]*)"',n)
        if m and m.group(1): out.append(m.group(1))
    return out
def center(n):
    x1,y1,x2,y2=map(int,re.search(r'bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"',n).groups())
    return f"{(x1+x2)//2} {(y1+y2)//2}"
rid=re.compile(r'resource-id="(?:[^"]*:id/)?'+re.escape(want)+'"')
for n in nodes:
    if rid.search(n):
        print(center(n)); sys.exit()
for exact in (True, False):
    for n in nodes:
        if any((l==want) if exact else l.startswith(want) for l in labels(n)):
            print(center(n)); sys.exit()
PY
)
  # The ticking brew countdown keeps uiautomator from ever seeing an idle UI,
  # so the dump fails there; callers pass known coordinates as a fallback.
  if [ -z "$b" ] && [ -n "${2:-}" ]; then b="$2"; echo "fallback for '$1'"; fi
  if [ -n "$b" ]; then adb shell input tap $b; echo "tap '$1' at $b"; else echo "NOT FOUND: '$1'"; fi
}

# Let the freshly booted emulator settle before driving it.
adb wait-for-device
until [ "$(adb shell getprop sys.boot_completed | tr -d '\r')" = "1" ]; do sleep 2; done
sleep 30
adb shell am broadcast -a android.intent.action.CLOSE_SYSTEM_DIALOGS >/dev/null 2>&1 || true
dismiss_anr
adb logcat -c
adb install -r "$APK" || exit 1
adb shell settings put system screen_off_timeout 600000
adb shell monkey -p "$PKG" -c android.intent.category.LAUNCHER 1 >/dev/null
shot 01-onboarding-1 25
tap_text "Next"; shot 02-onboarding-2 2
tap_text "Next"; shot 03-onboarding-3 2
tap_text "Start brewing"; shot 04-consent 3
tap_text "Save my choice"; shot 05-brew-home 4
tap_text "Custom"; shot 06-brew-custom 2
tap_text "25 min"
tap_text "intent-study"; shot 06b-intent 1
tap_text "brew-start"; shot 07-notification-ask 3
tap_text "notif-allow"; sleep 2
tap_text "Allow"; shot 08-brewing 5
# Lock the screen for 20 s: must NOT turn bitter.
adb shell input keyevent KEYCODE_SLEEP; sleep 20
adb shell input keyevent KEYCODE_WAKEUP; adb shell wm dismiss-keyguard 2>/dev/null || adb shell input keyevent 82
shot 09-after-lock 6
# Quick trip home (5 s): forgiven.
adb shell input keyevent KEYCODE_HOME; sleep 5
adb shell monkey -p "$PKG" -c android.intent.category.LAUNCHER 1 >/dev/null
shot 10-after-quick-switch 5
sleep 35
tap_text "brew-cancel" "540 1544"; shot 11-cancel-confirm 2
tap_text "brew-cancel-confirm" "540 1692"; shot 12-result 3
tap_text "result-done"
# Start another brew and leave for 20 s: must turn bitter.
tap_text "brew-start" "540 1419"; shot 13-brewing-2 3
sleep 65
adb shell input keyevent KEYCODE_HOME; sleep 4
shot 14-cold-notification 1
sleep 16
adb shell monkey -p "$PKG" -c android.intent.category.LAUNCHER 1 >/dev/null
shot 15-bitter-result 6
# v0.5: "a call came in?" rescue keeps the brew going; then pour it out.
tap_text "result-rescue"; shot 30-rescued-brewing 3
tap_text "brew-cancel" "540 1544"; sleep 2
tap_text "brew-cancel-confirm" "540 1692"; sleep 3
tap_text "result-done"
tap_text "Journal"; shot 16-journal 3
tap_text "Village"; shot 17-village 8
# Village building (v0.3): grant test materials, build, upgrade, move.
tap_text "Settings"; sleep 2
adb shell input swipe 540 1900 540 700 400; sleep 1
tap_text "dev-grant"; sleep 1
tap_text "dev-page"; sleep 1
tap_text "dev-page"; sleep 1
tap_text "Village"; sleep 3
tap_text "build-next"; shot 22-village-placing 2
tap_text "place-rotate"; sleep 1
tap_text "place-confirm"; shot 23-village-built 3
tap_text "build-next"; sleep 1
tap_text "place-confirm"; sleep 2
tap_text "build-next"; sleep 1
tap_text "place-confirm"; shot 24-village-bakery 3
adb shell input swipe 540 2000 540 1100 400; sleep 3
tap_text "building-tea_stove"; sleep 2
tap_text "building-upgrade"; shot 25-village-upgraded 2
tap_text "building-move"; sleep 1
tap_text "place-rotate"; shot 26-village-moving 2
tap_text "place-cancel"; sleep 1
# Stories (v0.4): two pages were opened with the dev tool above.
tap_text "Journal"; shot 27-journal-guests 3
tap_text "guest-mira"; shot 28-story-page 3
tap_text "story-prev"; shot 29-story-page-1 2
adb shell input keyevent KEYCODE_BACK; sleep 2
# v1.0: calendar, focus breakdown and badges further down the journal.
adb shell input swipe 540 1900 540 900 400; sleep 3; shot 34-journal-calendar 1
adb shell input swipe 540 1900 540 700 400; sleep 3; shot 35-journal-badges 1
# v1.1: brew types (single / chain / night), deep link and home-screen widget.
adb shell input tap 135 2273; sleep 3
tap_text "mode-chain"; shot 36-mode-chain 2
tap_text "chain-2"; sleep 1
tap_text "brew-start"; shot 37-chain-brewing 4
tap_text "brew-cancel" "540 1544"; sleep 2
tap_text "brew-cancel-confirm" "540 1692"; sleep 3
tap_text "result-done"; sleep 1
tap_text "mode-night"; shot 38-mode-night 2
tap_text "night-15"; sleep 1
tap_text "brew-start"; shot 39-night-brewing 4
tap_text "brew-cancel" "540 1544"; sleep 2
tap_text "brew-cancel-confirm" "540 1692"; sleep 3
tap_text "result-done"; sleep 1
tap_text "mode-focus"; sleep 1
echo "--- appwidget providers ---"
adb shell dumpsys appwidget | grep -i "semaver" | head -5
adb shell am start -a android.intent.action.VIEW -d "semaver://brew?start=25" "$PKG" >/dev/null
shot 40-deeplink-brewing 6
tap_text "brew-cancel" "540 1544"; sleep 2
tap_text "brew-cancel-confirm" "540 1692"; sleep 3
tap_text "result-done"; sleep 1
tap_text "Settings"; sleep 2
adb shell input swipe 540 1900 540 1000 400; sleep 2
tap_text "widget-add"; shot 41-widget-pin-dialog 3
for label in "Add to home screen" "Add automatically" "ADD AUTOMATICALLY" "Add" "ADD"; do
  if adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1 && \
     adb shell cat /sdcard/ui.xml | grep -q "text=\"$label\""; then tap_text "$label"; break; fi
done
sleep 2
adb shell input keyevent KEYCODE_HOME; shot 42-widget-home 4
tap_text "Brew 25 min"; shot 43-widget-tap-brewing 6
tap_text "brew-cancel" "540 1544"; sleep 2
tap_text "brew-cancel-confirm" "540 1692"; sleep 3
tap_text "result-done"; sleep 1
tap_text "Settings"; sleep 2
adb shell input swipe 540 700 540 1900 400; sleep 1
shot 18-settings 2
tap_text "Türkçe"; shot 19-settings-tr 3
tap_text "Koyu"; shot 20-settings-dark 3
tap_text "Demle"; shot 21-brew-tr-dark 3
# v0.5: daily reminder and "delete my data".
tap_text "Ayarlar"; sleep 2
tap_text "reminder-toggle"; sleep 2
tap_text "Allow"; sleep 1
tap_text "İzin ver"; sleep 1
shot 31-settings-reminder 2
adb shell input swipe 540 1900 540 700 400; sleep 3
tap_text "delete-data"; sleep 1
shot 32-delete-confirm 1
tap_text "delete-yes"; shot 33-after-delete 4

adb logcat -d > "$OUT/logcat.txt"
grep -E "FATAL EXCEPTION|ReactNativeJS.*(Error|error)|E ReactNative" "$OUT/logcat.txt" > "$OUT/errors.txt" || true
if grep -q "FATAL EXCEPTION" "$OUT/errors.txt"; then echo "App crashed"; cat "$OUT/errors.txt"; exit 1; fi
echo "Smoke test finished"
