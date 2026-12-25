# 찍은 화면을 한 장으로 줄여 기록에 글자로 남긴다
import glob,base64,io,os
from PIL import Image,ImageDraw
F=sorted(glob.glob('out/*.png')); I=[]
for f in F:
    try: I.append((os.path.basename(f)[:-4],Image.open(f).convert('RGB')))
    except Exception as e: print('못 읽음',f,e)
w,h,p=234,520,9; n=len(I)
S=Image.new('RGB',(p*(w+6),((n+p-1)//p)*(h+22)),(70,70,80)); d=ImageDraw.Draw(S)
for i,(t,m) in enumerate(I):
    x,y=i%p*(w+6),i//p*(h+22); m.thumbnail((w,h)); S.paste(m,(x,y+16)); d.text((x+3,y+3),t,fill=(255,255,255))
b=io.BytesIO(); S.save(b,'JPEG',quality=72); t=base64.b64encode(b.getvalue()).decode()
print('SHEET-BEGIN'); [print('B64:'+t[i:i+3000]) for i in range(0,len(t),3000)]; print('SHEET-END',len(t))
