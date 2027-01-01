# 켜진 뒤 몇 초 동안 별빛의 자리와 글줄의 밝기를 짧은 사이로 물어 적는다. 쓰는 법: trace.py <이름> <초>
import json,sys,time,urllib.request,subprocess,websocket
def sh(*a): return subprocess.run(a,capture_output=True,text=True,timeout=25).stdout.strip()
pid=sh('adb','shell','pidof','app.malssum.first').split()
if not pid: print('STATE 앱이 떠 있지 않음'); sys.exit()
sh('adb','forward','tcp:9333',f'localabstract:webview_devtools_remote_{pid[0]}')
P=[p for p in json.load(urllib.request.urlopen('http://127.0.0.1:9333/json',timeout=8)) if p.get('url','').endswith('#read')]
if not P: print('STATE 말씀 화면이 없음'); sys.exit()
JS='''(()=>{const o=document.querySelector('.orb')||document.querySelector('#scene .pt .pt .pt>div'),c=document.querySelector('.cap'),b=o&&o.getBoundingClientRect(),S=x=>x?+(+getComputedStyle(x).opacity).toFixed(2):null;return [window.F&&F[0]?Math.round(performance.now()-F[0][0]):-1,b&&b.width?Math.round(b.left+b.width/2):null,b&&b.width?Math.round(b.top+b.height/2):null,S(document.querySelector('.orb')),S(c),window.F?F.length:0,document.hidden?'가려짐':'보임',APP.state().phase]})()'''
w=websocket.create_connection(P[0]['webSocketDebuggerUrl'],timeout=15,suppress_origin=True); n=0; out=[]
def ask(e):
    global n; n+=1; w.send(json.dumps({'id':n,'method':'Runtime.evaluate','params':{'expression':e,'returnByValue':True}}))
    while True:
        m=json.loads(w.recv())
        if m.get('id')==n: return m['result'].get('result',{}).get('value')
print('STATE   듣기',ask(sys.argv[3]) if len(sys.argv)>3 else ''); subprocess.Popen(['adb','shell','input','keyevent','224']); t=time.time()
while time.time()-t<float(sys.argv[2]):
    try: out.append(ask(JS))
    except Exception as e: out.append(type(e).__name__); break
    time.sleep(.22)
print('STATE  ',sys.argv[1],'[그림 시각 ms, 별빛 가로, 세로, 별빛 밝기, 글줄 밝기, 그린 수, 보임, 단계]')
for i in range(0,len(out),5): print('STATE     ',' '.join(json.dumps(x,ensure_ascii=False,separators=(',',':')) for x in out[i:i+5]))
