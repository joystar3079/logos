#!/bin/bash
# E 화면의 움직임을 켠 채로 본다. 앱이 꺼지면 그때의 기록을 모두 남긴다
source <(sed '/^adb root/,$d' phone-test.sh)
M="/tmp/v/bin/python measure.py"
adb root >/dev/null 2>&1; sleep 3; adb wait-for-device
for x in window_animation_scale transition_animation_scale animator_duration_scale; do adb shell settings put global $x 1; done
echo "STATE 안드로이드 $(adb shell getprop ro.build.version.release | tr -d '\r') (API $API) WebView $(adb shell dumpsys package com.google.android.webview com.android.webview | tr -d '\r' | grep -m1 -oE 'versionName=[0-9.]+')"
adb logcat -G 16M; adb logcat -c; adb shell settings put system screen_off_timeout 600000; adb shell settings put secure immersive_mode_confirmations confirmed; adb shell locksettings set-pin 1234 >/dev/null
LONG=240 adb install -r new.apk | tail -1 | sed 's/^/STATE 설치: /'; adb shell appops set $P SYSTEM_ALERT_WINDOW allow; adb shell dumpsys deviceidle whitelist +$P >/dev/null
pid(){ adb shell pidof $P | tr -d '\r'; }
why(){ echo "STATE !!!! $1: 앱 번호 $2 → $(pid)"; adb logcat -d -b main,system,crash | tr -d '\r' | grep -vE 'EGL_emulation|HostConnection' | grep -iE "DEBUG  |Fatal signal|FATAL|am_crash|am_kill|am_proc_died|Killing|has died|lowmemory|lmkd|chromium|$P|RenderThread|GLES|gralloc|ANR" | tail -70 | cut -c1-230 | sed 's/^/STATE    /'; adb logcat -c; }
same(){ local n; n=$(pid); if [ "$n" != "$1" ]; then why "$2" "$1"; return 1; fi; return 0; }
adb shell wm size 1080x2340; adb shell wm density 480; sleep 5
BENCH="(()=>{const mk=(w,h,o)=>{const c=document.createElement('canvas');c.width=w;c.height=h;c.g=c.getContext('2d',o);return c},out={};for(const [n,o] of [['GPU',undefined],['CPU',{willReadFrequently:true}]]){const s=mk(1000,1000,o);s.g.font='60px sans-serif';for(let i=0;i<60;i++)s.g.fillText('가',(i%8)*120+20,Math.floor(i/8)*120+70);s.g.getImageData(0,0,1,1);let t=performance.now();const d=mk(1000,1000,o);for(const r of [43,18,6,2]){d.g.shadowColor='rgba(255,240,208,.8)';d.g.shadowBlur=r;d.g.shadowOffsetX=2000;d.g.drawImage(s,-2000,0)}d.g.getImageData(0,0,1,1);out[n+' 큰 그림 번짐 넷']=Math.round(performance.now()-t);t=performance.now();const p=mk(160,160,o);for(let i=0;i<4;i++){p.g.shadowColor='rgba(255,240,208,.8)';p.g.shadowBlur=6;p.g.shadowOffsetX=2000;p.g.drawImage(s,-2000,0,160,160)}p.g.getImageData(0,0,1,1);out[n+' 작은 그림 번짐 넷']=Math.round(performance.now()-t)}return JSON.stringify(out)})()"
say 1 설정 화면에서 화면 바꾸기 되풀이
for i in 1 2 3; do
  adb shell am force-stop $P; sleep 1; adb shell am start -W -n $P/.MainActivity >/dev/null; sleep 6; p0=$(pid)
  [ $i = 1 ] && $M home 준비시간 "$BENCH"
  [ $i = 1 ] && $M home 움직임끄기 "(()=>String(matchMedia('(prefers-reduced-motion:reduce)').matches))()"
  for c in "0 1 2" "0 1 5" "0 2 5" "1 1 5" "0 1 5" "1 2 5"; do set -- $c
    $M home "$i회 $c" "(()=>{const b=document.querySelectorAll('#scenes button')[$3-1];b.click();const t=document.querySelectorAll('#backs button')[$2-1];if($3==5)t.click();return APP.state().S.scene+APP.state().S.back})()" | grep -v 'E\(dark\|lake\)$\|Bdark$\|Blake$'; sleep 2.2; same "$p0" "$i회 $c 에서 꺼짐" || break
  done; echo "STATE [$i] 번호 $p0 → $(pid)"; shot "1home-$i"
done
echo "STATE 기억 공간(설정): $(adb shell dumpsys meminfo $P | tr -d '\r' | grep -E '^ +(Graphics|TOTAL|Java Heap|Native Heap):|TOTAL PSS' | tr -s ' ' | tr '\n' ';')"
COUNT="(()=>{if(!window.F){const R=window.requestAnimationFrame.bind(window);window.F=[];window.requestAnimationFrame=f=>R(t=>{const a=performance.now();f(t);if(f.name==='step')F.push([t,performance.now()-a])})}F.length=0;return 'ok '+APP.state().phase})()"
FRAMES="(()=>{if(!window.F||!F.length)return '그림 없음';const t0=F[0][0],a=F.map(x=>[(x[0]-t0)/1000,x[1]]),q=a.filter(x=>x[0]>1.9);let w=0;for(let i=1;i<q.length;i++)w=Math.max(w,q[i][0]-q[i-1][0]);const c=document.querySelector('.shine');return JSON.stringify({'준비ms':a.filter(x=>x[0]<2).map(x=>Math.round(x[1])).slice(0,14),'빛나는 동안 그림':q.length,'초당':+(q.length/3.3).toFixed(1),'가장 길게 멈춤':+w.toFixed(2),'한 장 ms':+(q.reduce((s,x)=>s+x[1],0)/Math.max(1,q.length)).toFixed(1),'끝난 때':+a[a.length-1][0].toFixed(2),'판':c&&[c.width,c.height],'숨쉬는 빛':document.querySelectorAll('.breath').length,'단계':APP.state().phase})})()"
one(){ local n=$1; W=${2%x*}; H=${2#*x}; adb shell wm size "$2"; adb shell wm density "$3"; sleep 5; echo; echo "STATE ===== $n: 가로 $((W*160/$3)) 화면 $4 배경 $5 말씀 $6 글자 $7 ====="
  adb shell dumpsys window policy | grep -q ' showing=true' && { key 82; sleep 2; pin; state 먼저풀기; }
  adb shell am force-stop $P; sleep 1; adb shell am start -W -n $P/.MainActivity >/dev/null; sleep 6; p0=$(pid)
  $M home 고르기 "(()=>{var s=Object.assign({},APP.state().S,{secs:10,scene:'$4',back:'$5',tone:'white',cur:$6,size:$7});Phone.save(JSON.stringify(s));APP.home();return JSON.stringify([s.scene,s.back])})()"; sleep 1.5; same "$p0" "$n 고른 뒤"; shot "$n-0"
  key 3; sleep 1; same "$p0" "$n 홈 단추 뒤" || p0=$(pid); off 6; same "$p0" "$n 화면 끈 뒤" || p0=$(pid); $M read 세기시작 "$COUNT"; on; for k in a b c d e f g h; do adb exec-out screencap -p > "out/$n-$k.png"; echo -n "STATE [$(el)s] $n-$k "; done; echo; sleep 1; $M read 그림 "$FRAMES"
  [ -n "$8" ] && { adb shell input tap $((W-W*56/390)) $((H-W*46/390)); sleep 1.2; $M read 크게누름 "(()=>JSON.stringify([APP.state().S.size,APP.state().phase,document.querySelectorAll('.breath').length]))()"; shot "$n-zoom"; }
  echo "STATE 기억 공간: $(adb shell dumpsys meminfo $P | tr -d '\r' | grep -E '^ +Graphics:|TOTAL PSS|^ +TOTAL:' | tr -s ' ' | tr '\n' ';')"
  wait_until 'NotificationShade|StatusBar|Bouncer|Keyguard' 60; state 시간끝; same "$p0" "$n 에서 꺼짐"; pin; state 풀린뒤
}
one A360 1080x2340 480 A dark 1647 2
one E360 1080x2340 480 E dark 1647 2 zoom
one Elake 1080x2340 450 E lake 5 2
one Elong 1080x2400 420 E dark 1673 4
one A2 1080x2340 480 A dark 1647 2
one E2 1080x2340 480 E dark 1647 2
one B2 1080x2340 480 B dark 1647 2
one E3 1080x2340 480 E dark 1785 3
say 3 여러 번 껐다 켜기
adb shell wm size 1080x2340; adb shell wm density 480; n=0; m=0; p0=$(pid)
for gap in 1 2 4 1 3; do key 3; sleep 1; off "$gap"; on; sleep 5; m=$((m+1)); front | grep -q LockActivity && n=$((n+1)); wait_until 'NotificationShade|StatusBar|Bouncer|Keyguard' 50; pin; front | grep -q LockActivity && { key 4; sleep 1; pin; }; done; echo "STATE 켤 때 말씀이 먼저 나온 횟수 $n/$m"; same "$p0" '여러 번 껐다 켜다가 꺼짐'
adb logcat -d | tr -d '\r' | grep -E 'FATAL EXCEPTION|Fatal signal|AndroidRuntime.*(malssum|Caused|Exception)|CONSOLE' | cut -c1-220 | sort | uniq -c | sort -rn | head -10 | sed 's/^/STATE /'
