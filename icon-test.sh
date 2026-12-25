#!/bin/bash
# 새 아이콘이 앱 목록, 홈 화면, 앱 정보, 알림줄에서 어떻게 보이는지 찍고, 말씀이 전처럼 먼저 나오는지 본다
source <(sed '/^adb root/,$d' phone-test.sh)
adb root >/dev/null 2>&1; sleep 3; adb wait-for-device
SIZE=$(adb shell wm size | tr -d '\r' | grep -oE '[0-9]+x[0-9]+' | tail -1); W=${SIZE%x*}; H=${SIZE#*x}; echo "STATE 안드로이드 $(adb shell getprop ro.build.version.release | tr -d '\r') (API $API) 화면 $SIZE"
adb shell settings put system screen_off_timeout 600000; adb shell settings put secure immersive_mode_confirmations confirmed
LONG=240 adb install -r old.apk | sed 's/^/STATE 앞 버전 설치: /'; echo "STATE $(adb shell dumpsys package $P | tr -d '\r' | grep -m1 -oE 'versionName=[0-9.]+')"
LONG=240 adb install -r new.apk | sed 's/^/STATE 새 버전 덮어 설치: /'; echo "STATE $(adb shell dumpsys package $P | tr -d '\r' | grep -m1 -oE 'versionName=[0-9.]+')"
find_app(){ LONG=60 adb shell uiautomator dump /sdcard/u.xml >/dev/null 2>&1; adb shell cat /sdcard/u.xml | tr -d '\r' | tr '>' '\n' | grep -E 'text="True Light"' | grep -m1 -oE 'bounds="\[[0-9]+,[0-9]+\]\[[0-9]+,[0-9]+\]"' | grep -oE '[0-9]+' | tr '\n' ' '; }

say 1 앱 목록
key 3; sleep 4; shot 1a-home; adb shell input swipe $((W/2)) $((H*85/100)) $((W/2)) $((H*20/100)) 400; sleep 4; B=$(find_app)
for _ in 1 2 3 4 5 6; do [ -n "$B" ] && break; adb shell input swipe $((W/2)) $((H*75/100)) $((W/2)) $((H*40/100)) 500; sleep 2.5; B=$(find_app); done
shot 1b-drawer; echo "STATE 앱 목록 속 자리: ${B:-못 찾음}"; [ -n "$B" ] && echo "$B" > out/1b-drawer.box
say 2 홈 화면에 놓기
if [ -n "$B" ]; then set -- $B; X=$((($1+$3)/2)); Y=$((($2+$4)/2-(($4-$2)/8))); LONG=40 adb shell input draganddrop $X $Y $((W/2)) $((H*45/100)) 2500; sleep 4; key 3; sleep 3; B=$(find_app); shot 2a-home; echo "STATE 홈 화면 속 자리: ${B:-못 찾음}"; [ -n "$B" ] && echo "$B" > out/2a-home.box; fi
if [ "$API" -ge 33 ]; then
  for a in com.google.android.apps.nexuslauncher com.android.launcher3; do for k in set_icon_themed icon_themed; do adb shell content update --uri content://$a.grid_control/$k --bind boolean_value:b:true 2>&1 | tr -d '\r' | head -1 | cut -c1-120 | sed "s/^/STATE 테마 아이콘 $a $k: /"; done; done
  sleep 6; key 3; sleep 3; B=$(find_app); shot 2b-themed; [ -n "$B" ] && echo "$B" > out/2b-themed.box
fi
say 3 앱 정보
adb shell am start -W -a android.settings.APPLICATION_DETAILS_SETTINGS -d package:$P >/dev/null; sleep 5; shot 3-info; key 3; sleep 1
say 4 앱을 열 때와 알림줄
adb shell appops set $P SYSTEM_ALERT_WINDOW allow; adb shell pm grant $P android.permission.POST_NOTIFICATIONS 2>/dev/null; adb shell am force-stop $P; sleep 2; adb shell am start -n $P/.MainActivity >/dev/null; shot 4a-start; sleep 8; shot 4b-app
adb shell cmd statusbar expand-notifications; sleep 3; shot 4c-note; adb shell cmd statusbar collapse; sleep 1
say 5 껐다 켜기 세 번
adb shell locksettings set-pin 1234; n=0
for gap in 3 6 2; do key 3; sleep 1; off "$gap"; on; sleep 4.5; front | grep -q LockActivity && { n=$((n+1)); r=말씀; } || r="말씀 아님 $(front)"; echo "STATE 끈 시간 ${gap}초 → $r"; shot "5-$gap"; wait_until 'NotificationShade|StatusBar|Bouncer|Keyguard' 40; pin; done
echo "STATE 켤 때 말씀이 먼저 나온 횟수 $n/3"; note 4
adb logcat -d | tr -d '\r' | grep -E 'FATAL EXCEPTION|AndroidRuntime.*(malssum|Caused|Exception)|VectorDrawable|AdaptiveIcon|Resources.*malssum' | grep -iE 'malssum|FATAL|Caused|VectorDrawable|Adaptive' | cut -c1-220 | sort | uniq -c | sort -rn | head -12 | sed 's/^/STATE /'
