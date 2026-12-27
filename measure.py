# 앱 안의 화면에 직접 물어 크기와 밀린 정도를 잰다. 쓰는 법: measure.py <read|home> <이름> [자바스크립트]
import json,sys,urllib.request,subprocess,websocket
def sh(*a): return subprocess.run(a,capture_output=True,text=True,timeout=25).stdout.strip()
pid=sh('adb','shell','pidof','app.malssum.first').split()
if not pid: print('STATE 앱이 떠 있지 않음'); sys.exit()
sh('adb','forward','tcp:9333',f'localabstract:webview_devtools_remote_{pid[0]}')
try: P=json.load(urllib.request.urlopen('http://127.0.0.1:9333/json',timeout=8))
except Exception as e: print('STATE 잴 수 없음',type(e).__name__,e); sys.exit()
JS=sys.argv[3] if len(sys.argv)>3 else '''(()=>{const f=x=>+(+x).toFixed(1),v=visualViewport,p=document.getElementById('phone').getBoundingClientRect(),L=[...document.querySelectorAll('#scene .ln')].map(e=>{const r=document.createRange();r.selectNodeContents(e);return r.getBoundingClientRect()});
const mid=L.length?(Math.min(...L.map(r=>r.left))+Math.max(...L.map(r=>r.right)))/2:0;return JSON.stringify({'화면':[f(v.width),f(v.height)],'inner':[innerWidth,innerHeight],'그림':[f(p.width),f(p.height)],'밀린 정도':[f(v.pageLeft),f(v.pageTop)],'말씀 중심':f(mid-v.offsetLeft),'가운데':f(v.width/2),'단계':APP.state().phase})})()'''
for p in P:
    if not p.get('url','').endswith('#'+sys.argv[1]): continue
    w=websocket.create_connection(p['webSocketDebuggerUrl'],timeout=10,suppress_origin=True); w.send(json.dumps({'id':1,'method':'Runtime.evaluate','params':{'expression':JS,'returnByValue':True}}))
    while True:
        m=json.loads(w.recv())
        if m.get('id')==1: break
    w.close(); print('STATE  ',sys.argv[2],m['result'].get('result',{}).get('value',m['result'].get('exceptionDetails',{}).get('text'))); break
else: print('STATE  ',sys.argv[2],'그 화면이 없음',[p.get('url') for p in P])
