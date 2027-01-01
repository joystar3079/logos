#!/bin/bash
# E 화면(빛나는 말씀)을 진짜 순서대로 본다: 화면을 끄고 켜면 말씀 → 시간이 지나면 잠금 화면 → 풀림. 초당 그림 수도 잰다
source <(sed '/^adb root/,$d' phone-test.sh)
M="/tmp/v/bin/python measure.py"
adb root >/dev/null 2>&1; sleep 3; adb wait-for-device
echo "STATE 안드로이드 $(adb shell getprop ro.build.version.release | tr -d '\r') (API $API) WebView $(adb shell dumpsys package com.google.android.webview com.android.webview | tr -d '\r' | grep -m1 -oE 'versionName=[0-9.]+')"
adb shell settings put system screen_off_timeout 600000; adb shell settings put secure immersive_mode_confirmations confirmed; adb shell locksettings set-pin 1234 >/dev/null
LONG=240 adb install -r old.apk | tail -1 | sed 's/^/STATE 앞 버전 설치: /'; adb shell appops set $P SYSTEM_ALERT_WINDOW allow; adb shell dumpsys deviceidle whitelist +$P >/dev/null
adb shell am start -W -n $P/.MainActivity >/dev/null; sleep 7; $M home 앞버전에서고른것 "(()=>{var s=Object.assign({},APP.state().S,{secs:12,scene:'B',tone:'window',size:3,cur:77,read:5});Phone.save(JSON.stringify(s));return JSON.stringify([s.scene,s.tone,s.size,s.cur,s.read])})()"
adb shell am force-stop $P; LONG=240 adb install -r new.apk | tail -1 | sed 's/^/STATE 새 버전 덮어 설치: /'; echo "STATE $(adb shell dumpsys package $P | tr -d '\r' | grep -m1 -oE 'versionName=[0-9.]+')"
adb shell appops set $P SYSTEM_ALERT_WINDOW allow
COUNT="(()=>{if(!window.F){const R=window.requestAnimationFrame.bind(window);window.F=[];window.requestAnimationFrame=f=>R(t=>{const a=performance.now();f(t);if(f.name==='step')F.push([t,performance.now()-a])})}F.length=0;return 'ok '+APP.state().phase})()"
FRAMES="(()=>{if(!window.F||!F.length)return '그림 없음';const t0=F[0][0],a=F.map(x=>[(x[0]-t0)/1000,x[1]]),q=a.filter(x=>x[0]>2);let w=0;for(let i=1;i<q.length;i++)w=Math.max(w,q[i][0]-q[i-1][0]);const c=document.querySelector('.shine');return JSON.stringify({'준비ms':a.filter(x=>x[0]<2).map(x=>Math.round(x[1])).filter(x=>x>0).slice(0,14),'빛나는 동안 그림':q.length,'초당':+(q.length/3.2).toFixed(1),'가장 길게 멈춤':+w.toFixed(2),'한 장 ms':+(q.reduce((s,x)=>s+x[1],0)/Math.max(1,q.length)).toFixed(1),'끝난 때':+a[a.length-1][0].toFixed(2),'판':c&&[c.width,c.height],'숨쉬는 빛':document.querySelectorAll('.breath').length,'글씨 켜짐':!!document.querySelector('.scene.lit')})})()"
one(){ # 이름 크기 밀도 배경 말씀 글자크기
  local n=$1; W=${2%x*}; H=${2#*x}; adb shell wm size "$2"; adb shell wm density "$3"; sleep 5; echo; echo "STATE ===== $n: 가로 $((W*160/$3)) 배경 $4 말씀 $5 글자 $6 ====="
  adb shell am force-stop $P; sleep 1; adb shell am start -W -n $P/.MainActivity >/dev/null; sleep 7
  [ -n "$FIRST" ] || { FIRST=1; $M home 덮어깐뒤그대로 "(()=>{var s=APP.state().S;return JSON.stringify([s.scene,s.tone,s.back,s.size,s.cur,s.read])})()"; shot "$n-0old"; }
  $M home 고르기 "(()=>{var s=Object.assign({},APP.state().S,{secs:12,scene:'E',back:'$4',cur:$5,size:$6});Phone.save(JSON.stringify(s));APP.home();return JSON.stringify([s.scene,s.back,document.getElementById('backs').hidden,document.getElementById('tones').hidden])})()"; sleep 1.5; shot "$n-1home"
  key 3; sleep 1; off 6; $M read 세기시작 "$COUNT"; on; sleep 2.0; shot "$n-2a"; shot "$n-2b"; shot "$n-2c"; sleep 3; $M read 그림 "$FRAMES"; $M read 크기; shot "$n-3rest"
  if [ -n "$7" ]; then adb shell input tap $((W-W*56/390)) $((H-W*46/390)); sleep 1; $M read 크게누름 "(()=>JSON.stringify([APP.state().S.size,APP.state().phase,document.querySelectorAll('.breath').length]))()"; adb shell input tap $((W-W*108/390)) $((H-W*46/390)); sleep 1; $M read 작게누름 "(()=>JSON.stringify([APP.state().S.size,APP.state().phase]))()"; shot "$n-4zoom"; fi
  wait_until 'NotificationShade|StatusBar|Bouncer|Keyguard' 60; state 시간끝; pin; state 풀린뒤
}
one s360 1080x2340 480 dark 1647 2 zoom
one lake 1080x2340 450 lake 5 2
one long 1080x2400 420 dark 1673 4
[ "$API" = 36 ] && one foldlake 904x2316 420 lake 1673 4
say E 화면에서 여러 번 껐다 켜기
adb shell wm size 1080x2340; adb shell wm density 480; n=0; m=0
for gap in 1 3 6 1; do key 3; sleep 1; off "$gap"; on; sleep 4; m=$((m+1)); front | grep -q LockActivity && n=$((n+1)); wait_until 'NotificationShade|StatusBar|Bouncer|Keyguard' 50; pin; front | grep -q LockActivity && { key 4; sleep 1; pin; }; done; echo "STATE 켤 때 말씀이 먼저 나온 횟수 $n/$m"
adb logcat -d | tr -d '\r' | grep -E 'FATAL EXCEPTION|AndroidRuntime.*(malssum|Caused|Exception)|CONSOLE' | cut -c1-220 | sort | uniq -c | sort -rn | head -10 | sed 's/^/STATE /'
