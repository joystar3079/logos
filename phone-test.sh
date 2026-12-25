#!/bin/bash
# 화면을 끄고 켜며 말씀 화면과 잠금 화면이 나오는 순서를 적는다
P=app.malssum.first; mkdir -p out; T0=$(date +%s.%N); REAL=$(command -v adb)
adb(){ timeout "${LONG:-25}" "$REAL" "$@"; }
alive(){ pgrep -f qemu-system > /dev/null || exit 3; }
el(){ awk -v a="$(date +%s.%N)" -v b="$T0" 'BEGIN{printf "%5.1f",a-b}'; }
front(){ adb shell dumpsys activity activities | tr -d '\r' | grep -m1 -E 'topResumedActivity|mResumedActivity|ResumedActivity:' | grep -oE '[A-Za-z0-9_.]+/[A-Za-z0-9_.$]+' | head -1; }
state(){ alive; local k f; k=$(adb shell dumpsys window policy | tr -d '\r' | grep -E '^ *(showing|occluded|interactiveState)=' | tr -s ' \n' ' '); f=$(adb shell dumpsys window | tr -d '\r' | grep -m1 mCurrentFocus | sed 's/.* u[0-9]* //;s/}.*//'); echo "STATE [$(el)s] $1 | 앞=$(front) | 초점=$f | $k"; }
shot(){ adb exec-out screencap -p > "out/$1.png"; echo "STATE [$(el)s] 사진 $1"; }
key(){ adb shell input keyevent "$1"; }
off(){ key 26; sleep "${1:-6}"; }
on(){ T0=$(date +%s.%N); key 224; }
wait_until(){ local g; for _ in $(seq 1 "$2"); do g=$(adb shell dumpsys window | tr -d '\r' | grep -m1 mCurrentFocus); echo "$g" | grep -qE "$1" && return 0; sleep 0.7; done; echo "STATE [$(el)s] 기다렸지만 나오지 않음: $1"; return 1; }
pin(){ sleep 1.5; adb shell input text 1234; sleep 1; key 66; sleep 4; }
note(){ adb logcat -d -s malssum:I | tr -d '\r' | grep malssum | tail -"${1:-3}" | cut -c7-140 | sed 's/^/STATE   앱 기록: /'; }
say(){ echo; echo "STATE ===== $* ====="; }

adb root >/dev/null 2>&1; sleep 3; adb wait-for-device
SIZE=$(adb shell wm size | tr -d '\r' | grep -oE '[0-9]+x[0-9]+' | tail -1); W=${SIZE%x*}; H=${SIZE#*x}; echo "STATE 안드로이드 $(adb shell getprop ro.build.version.release | tr -d '\r') (API $API) 화면 $SIZE WebView $(adb shell dumpsys package com.google.android.webview com.android.webview | tr -d '\r' | grep -m1 -oE 'versionName=[0-9.]+')"
adb shell settings put system screen_off_timeout 600000; adb shell settings put global window_animation_scale 1; adb shell svc power stayon false; adb shell settings put secure immersive_mode_confirmations confirmed
LONG=240 adb install -r old.apk | sed 's/^/STATE 처음 설치: /'; LONG=240 adb install -r new.apk | sed 's/^/STATE 새 버전 덮어 설치: /'; echo "STATE 설치된 버전 $(adb shell dumpsys package $P | tr -d '\r' | grep -m1 -oE 'versionName=[0-9.]+')"; adb shell locksettings set-pin 1234

say 1 처음 열었을 때: 허용 안내
adb shell am start -W -n $P/.MainActivity >/dev/null; sleep 9; shot 01a-setup; state 설정화면
TOP=$(adb shell dumpsys window | tr -d '\r' | grep -m1 -oE 'statusBars frame=\[0,0\]\[[0-9]+,[0-9]+\]' | grep -oE '[0-9]+\]$' | tr -d ']'); TOP=${TOP:-66}; echo "STATE 상태줄 $TOP"
tap(){ adb shell input tap $((W*$1/390)) $((TOP+W*$2/390)); sleep 1.2; }
if [ "$API" -ge 35 ]; then tap 306 430; elif [ "$API" -ge 31 ]; then tap 306 321; else tap 298 331; fi; sleep 3; shot 01c-battery; state 배터리단추; key 4; sleep 2; state 돌아온설정
adb shell appops set $P SYSTEM_ALERT_WINDOW allow; adb shell dumpsys deviceidle whitelist +$P >/dev/null
adb shell am force-stop $P; adb shell am start -W -n $P/.MainActivity >/dev/null; sleep 7; shot 01b-home
adb shell dumpsys activity services $P | tr -d '\r' | grep -E 'ServiceRecord|isForeground|foregroundId' | head -4 | sed 's/^/STATE /'

say 2 끄고 켜기: 말씀이 먼저, 10초 뒤 잠금 화면
key 3; sleep 2; off 7; state 꺼진상태; on
sleep 0.6; shot 02a; sleep 1; shot 02b; sleep 1; shot 02c; state 켠직후; sleep 1.5; shot 02d; sleep 3; shot 02e; state 시간중
wait_until 'NotificationShade|StatusBar|Bouncer|Keyguard' 40; state 시간끝; sleep 1; shot 02f-pin; pin; state 풀린뒤; shot 02g-unlocked; note 4

say 3 시간 중에 홈 단추와 뒤로 단추
off 6; on; sleep 7; state 말씀; key 3; sleep 0.8; state 홈누른직후; shot 03a; sleep 2; state 홈뒤2초; shot 03b; sleep 4; state 홈뒤6초; key 4; sleep 1; state 뒤로; shot 03c
wait_until 'NotificationShade|StatusBar|Bouncer|Keyguard' 50; state 시간끝; sleep 1; shot 03d; pin; state 풀린뒤

if [ -z "$QUICK" ]; then
say 4 긴급 전화
off 6; on; sleep 8; adb shell input tap $((W*65/390)) $((H-W*48/390)); sleep 2.5; state 긴급전화; shot 04a-sos; key 4; sleep 1.5; state 돌아옴; shot 04b
wait_until 'NotificationShade|StatusBar|Bouncer|Keyguard' 60; state 시간끝; pin; state 풀린뒤

say 5 전화가 올 때
off 6; on; sleep 7; adb emu gsm call 01012345678 >/dev/null; sleep 4; state 전화옴; shot 05a-call; sleep 9; state 전화중13초; adb emu gsm cancel 01012345678 >/dev/null; sleep 3; state 전화끝; shot 05b
wait_until 'NotificationShade|StatusBar|Bouncer|Keyguard' 60; state 시간끝; shot 05c; pin; state 풀린뒤
off 4; adb emu gsm call 01012345678 >/dev/null; sleep 5; state 꺼진중전화; shot 05d-call; adb emu gsm cancel 01012345678 >/dev/null; sleep 3; state 전화끝; shot 05e; wait_until 'NotificationShade|StatusBar|Bouncer|Keyguard' 60; pin; state 풀린뒤

say 6 갈릴리 화면과 창빛, 해 보기
adb shell am start -W -n $P/.MainActivity >/dev/null; sleep 4; tap 297 523; tap 290 772; sleep 6; shot 06a-settings; state 설정
tap 195 621; sleep 8; shot 06b-trial; state 해보기; sleep 12; state 해보기끝; shot 06c
off 6; on; sleep 8; shot 06d-galilee; state 갈릴리; wait_until 'NotificationShade|StatusBar|Bouncer|Keyguard' 40; pin; state 풀린뒤

fi
say 7 휴대폰을 껐다 켠 뒤
adb shell appops write-settings; sleep 2; adb reboot; sleep 20; LONG=300 adb wait-for-device; timeout 300 bash -c 'until [ "$(adb shell getprop sys.boot_completed 2>/dev/null | tr -d "\r")" = 1 ]; do sleep 3; done'; sleep 20
sleep "${QUICK:+100}" 2>/dev/null; key 224; sleep 2; shot 07a-boot; key 82; sleep 2; pin; sleep 30; state 부팅뒤; adb shell dumpsys activity services $P | tr -d '\r' | grep -E 'ServiceRecord|isForeground' | head -3 | sed 's/^/STATE /'
echo "STATE 다시 켠 뒤 허용: $(adb shell appops get $P SYSTEM_ALERT_WINDOW | tr -d '\r')"; adb shell appops set $P SYSTEM_ALERT_WINDOW allow; adb shell appops write-settings; echo "STATE 다시 준 허용: $(adb shell appops get $P SYSTEM_ALERT_WINDOW | tr -d '\r')"
off 7; on; sleep 7; state 부팅뒤말씀; shot 07b; note 4
wait_until 'NotificationShade|StatusBar|Bouncer|Keyguard' 50; pin; state 풀린뒤

say 8 잠금을 쓰지 않는 휴대폰
adb shell locksettings clear --old 1234; off 6; on; sleep 8; state 말씀; for _ in $(seq 1 25); do front | grep -q LockActivity || break; sleep 1; done; state 시간끝; shot 08; note 3; adb shell locksettings set-pin 1234

say 9 여러 번 껐다 켜기
n=0; m=0
for gap in 1 2 3 6 10 1 4 15; do
  adb shell am force-stop com.google.android.dialer; key 3; sleep 1; off "$gap"; on; sleep 4; m=$((m+1))
  if front | grep -q LockActivity; then n=$((n+1)); r=말씀; else r="말씀 아님 $(front)"; shot "09-$m"; fi
  echo "STATE [$(el)s] 끈 시간 ${gap}초 → $r"
  wait_until 'NotificationShade|StatusBar|Bouncer|Keyguard' 40; pin; front | grep -q LockActivity && { key 4; sleep 1; pin; }
done
echo "STATE 켤 때 말씀이 먼저 나온 횟수 $n/$m"; note 20

say 기록
adb logcat -d | tr -d '\r' | grep -E 'FATAL EXCEPTION|AndroidRuntime.*(malssum|Caused|Exception)|CONSOLE|Background activity (start|launch)|BAL|ForegroundService.*(malssum|not allowed)' | grep -iE 'malssum|CONSOLE|FATAL|Caused|Exception' | cut -c1-260 | sort | uniq -c | sort -rn | head -30 | sed 's/^/STATE /'
