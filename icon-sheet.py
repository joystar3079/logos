# 찍은 화면과, 아이콘 자리를 크게 오려 낸 그림을 한 장으로 묶어 기록에 글자로 남긴다
import glob,base64,io,os
from PIL import Image,ImageDraw
I=[]
for f in sorted(glob.glob('out/*.png')):
    try: m=Image.open(f).convert('RGB')
    except Exception as e: print('못 읽음',f,e); continue
    n=os.path.basename(f)[:-4]; k=m.copy(); k.thumbnail((250,560)); I.append((n,k)); x=f[:-4]+'.box'
    if os.path.exists(x):
        a,b,c,d=map(int,open(x).read().split()[:4]); g=max(c-a,d-b); cx,cy=(a+c)//2,(b+d)//2; q=m.crop((cx-g,cy-g,cx+g,cy+g)); q.thumbnail((440,440)); I.append((n+' (크게)'.replace('크게','zoom'),q))
p=6; w,h=446,566; rows=[]; x=0; row=[]; W=1900
for it in I:
    if x+it[1].width+8>W: rows.append(row); row=[]; x=0
    row.append((x,it)); x+=it[1].width+8
rows.append(row); H=sum(max(i[1].height for _,i in r)+24 for r in rows); S=Image.new('RGB',(W,H),(70,70,80)); d=ImageDraw.Draw(S); y=0
for r in rows:
    for x,(t,m) in r: d.text((x+3,y+4),t,fill=(255,255,255)); S.paste(m,(x,y+20))
    y+=max(i[1].height for _,i in r)+24
b=io.BytesIO(); S.save(b,'JPEG',quality=84); t=base64.b64encode(b.getvalue()).decode()
print('SHEET-BEGIN'); [print('B64:'+t[i:i+3000]) for i in range(0,len(t),3000)]; print('SHEET-END',len(t))
