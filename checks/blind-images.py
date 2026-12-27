"""Independent evaluation set 119. No application templates or real screenshots."""
from PIL import Image,ImageFont,ImageDraw,ImageFilter,ImageChops,features
from pathlib import Path
from functools import lru_cache
import base64,hashlib,json,PIL
WORDS=['Çıkış','Öğün','İşlem','Şubat','Ürün','Çağrı','GİRİŞ','IŞIĞI','Ölçüm','Görüş']
NEG=['Çìkış','Õğün','Ìşlem','Şubåt','Ũrün','Çăğrı','GĪRİŞ','IŞĬĞI','Ölçūm','Gõrüş']
FONTS=['LiberationSans-Regular.ttf','DejaVuSerif.ttf','DejaVuSansMono.ttf']
CASES=['net','17px','13px','kontrast135','kontrast65','bulanık05','bulanık10','örtülü08','örtülü20']
@lru_cache(None)
def face(index,size):
    return ImageFont.truetype(FONTS[index],size)
def emit(x):
    print(json.dumps(x,ensure_ascii=True,separators=(',',':')))
def render(text,font,scale,dark,case,i):
    size=round(scale*{'17px':17,'13px':13}.get(case,23))
    bg=22+i if dark else 233-i
    delta={'kontrast135':135,'kontrast65':65}.get(case,199)
    fg=bg+delta if dark else bg-delta
    im=Image.new('L',(int(168*scale),int(48*scale)),bg)
    pen=ImageDraw.Draw(im)
    pen.text(((14+i%3)*scale,(32+i%2)*scale),text,font=face(font,size),anchor='ls',fill=fg)
    if case.startswith('bulanık'):
        im=im.filter(ImageFilter.GaussianBlur(scale*int(case[-2:])/10))
    elif case.startswith('örtülü'):
        x,y,r,b=ImageChops.difference(im,Image.new('L',im.size,bg)).getbbox()
        width=max(1,round((r-x)*int(case[-2:])/100))
        start=x+round((r-x-width)*(0.28 if i%2 else 0.72))
        pen.rectangle((start,y,start+width-1,b-1),fill=bg)
    return base64.b64encode(im.tobytes()).decode('ascii')
if __name__=='__main__':
    hashes=[hashlib.sha256(Path(face(i,24).path).read_bytes()).hexdigest() for i in range(3)]
    emit(dict(pillow=PIL.__version__,freetype=features.version('freetype2'),fonts=FONTS,hashes=hashes,labels=WORDS,cases=CASES))
    for case in CASES:
        for font in range(3):
            for scale in (1,1.25,1.5):
                for dark in (False,True):
                    batch=[]
                    for i,word in enumerate(WORDS):
                        for group,text in [('positive',word),('typo',NEG[i]),('other',WORDS[(i+4)%10])]:
                            batch.append([i,group,text,render(text,font,scale,dark,case,i)])
                    emit(dict(case=case,font=font,scale=scale,dark=dark,batch=batch))
