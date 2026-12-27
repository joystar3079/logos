#!/bin/bash
# 설정 화면이 손가락으로 잘 내려가는지 앞 버전과 새 버전을 같은 조건에서 견준다
source <(sed '/^adb root/,$d' phone-test.sh)
M="/tmp/v/bin/python measure.py"
adb root >/dev/null 2>&1; sleep 3; adb wait-for-device; echo "STATE 안드로이드 $(adb shell getprop ro.build.version.release | tr -d '\r') (API $API)"
adb shell settings put system screen_off_timeout 600000; adb shell locksettings set-pin 1234 >/dev/null
LOG="(()=>{window.EV={};['touchstart','touchmove','touchend','touchcancel','pointercancel','scroll'].forEach(k=>addEventListener(k,e=>{const v=EV[k]=EV[k]||[0,0,0],t=Math.round(performance.now());v[0]++;v[1]=v[1]||t;v[2]=t},{capture:true,passive:true}));return 'ok'})()"
GET="(()=>{const r=JSON.stringify({'내려간 정도':Math.round(document.getElementById('home').scrollTop),'신호':Object.fromEntries(Object.entries(EV).map(([k,v])=>[k,v[0]+'번 '+(v[2]-v[1])+'ms']))});for(const k in EV)delete EV[k];return r})()"
TOP="(()=>{document.getElementById('home').scrollTop=0;return '맨 위로'})()"
one(){ local s=$1 d=$2 c=$3; W=${s%x*}; H=${s#*x}; adb shell wm size "$s"; adb shell wm density "$d"; sleep 5; echo; echo "STATE ===== $VER 가로 $((W*160/d)) 화면 $c ====="
  adb shell am force-stop $P; sleep 1; adb shell am start -W -n $P/.MainActivity >/dev/null; sleep 7
  $M home 준비 "(()=>{var s=Object.assign({},APP.state().S,{secs:40,scene:'$c',cur:3});Phone.save(JSON.stringify(s));APP.home();return s.scene})()" >/dev/null; $M home 듣기 "$LOG" >/dev/null
  for way in "50 80 50 40 500" "50 80 50 40 500" "25 85 25 45 500" "75 60 75 20 900" "50 80 50 40 250"; do set -- $way; adb shell input swipe $((W*$1/100)) $((H*$2/100)) $((W*$3/100)) $((H*$4/100)) $5; sleep 1.6; $M home "$way" "$GET"; $M home 위로 "$TOP" >/dev/null; sleep 0.7; done; }
for VER in 앞버전 새버전; do
  [ "$VER" = 앞버전 ] && F=old.apk || F=new.apk
  LONG=240 adb install -r $F | tail -1 | sed "s/^/STATE $VER 설치: /"; adb shell appops set $P SYSTEM_ALERT_WINDOW allow
  one 1080x2340 480 A; one 1080x2340 450 C; one 1080x2340 540 B; one 1080x2400 420 A
done
mkdir -p out; shot end
