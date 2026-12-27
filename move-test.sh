#!/bin/bash
# 갤럭시와 같은 화면 크기에서 말씀 화면을 손가락으로 밀어 본다. 앞 버전과 새 버전을 견준다
source <(sed '/^adb root/,$d' phone-test.sh)
M="/tmp/v/bin/python measure.py"
adb root >/dev/null 2>&1; sleep 3; adb wait-for-device
echo "STATE 안드로이드 $(adb shell getprop ro.build.version.release | tr -d '\r') (API $API) WebView $(adb shell dumpsys package com.google.android.webview com.android.webview | tr -d '\r' | grep -m1 -oE 'versionName=[0-9.]+')"
adb shell settings put system screen_off_timeout 600000; adb shell settings put secure immersive_mode_confirmations confirmed; adb shell locksettings set-pin 1234 >/dev/null
drag(){ adb shell input swipe $((W*$1/100)) $((H*$2/100)) $((W*$3/100)) $((H*$4/100)) 500; sleep 1; }
one(){ # 이름 크기 밀도 글자배율
  local n=$1; W=${2%x*}; H=${2#*x}; adb shell wm size "$2"; adb shell wm density "$3"; adb shell settings put system font_scale "$4"; sleep 5
  echo; echo "STATE ===== $VER, 화면 $2 밀도 $3 글자 $4 (가로 $((W*160/$3))) ====="
  adb shell am force-stop $P; sleep 1; adb shell am start -W -n $P/.MainActivity >/dev/null; sleep 7; $M home 설정화면
  $M home 시간60초로 "(()=>{var s=Object.assign({},APP.state().S,{secs:40,scene:'$5',cur:3});Phone.save(JSON.stringify(s));APP.home();return JSON.stringify([s.secs,s.scene])})()"
  drag 50 80 50 40; $M home 설정을밀면 "(()=>JSON.stringify({'설정 화면이 내려간 정도':document.getElementById('home').scrollTop}))()"; shot "$n-0home"
  key 3; sleep 1; off 6; on; sleep 7.5; $M read 말씀; shot "$n-1before"
  drag 80 45 20 45; $M read 왼쪽으로밀면; drag 50 70 50 25; $M read 위로밀면; shot "$n-2left-up"; drag 20 45 80 45; drag 50 25 50 70; $M read 오른쪽아래로밀면; shot "$n-3right-down"
  adb shell input swipe $((W/2)) 2 $((W/2)) $((H*20/100)) 300; sleep 1.5; $M read 위에서끌어내리면; shot "$n-4bar"; sleep 4; $M read 막대가사라진뒤
  wait_until 'NotificationShade|StatusBar|Bouncer|Keyguard' 60; pin; state 풀린뒤
}
for VER in 앞버전 새버전; do
  if [ "$VER" = 앞버전 ]; then F=old.apk; k=old; else F=new.apk; k=new; fi
  LONG=240 adb install -r $F | tail -1 | sed "s/^/STATE $VER 설치: /"; echo "STATE $(adb shell dumpsys package $P | tr -d '\r' | grep -m1 -oE 'versionName=[0-9.]+')"
  adb shell appops set $P SYSTEM_ALERT_WINDOW allow; adb shell dumpsys deviceidle whitelist +$P >/dev/null
  one "$k-360" 1080x2340 480 1.0 A
  if [ $k = new ]; then one new-360D 1080x2340 480 1.3 D; one new-384 1080x2340 450 1.0 C; one new-320 1080x2340 540 1.0 B; one new-411 1080x2400 420 1.0 A; fi
done
adb logcat -d | tr -d '\r' | grep -E 'FATAL EXCEPTION|AndroidRuntime.*(malssum|Caused|Exception)|CONSOLE' | cut -c1-220 | sort | uniq -c | sort -rn | head -10 | sed 's/^/STATE /'
