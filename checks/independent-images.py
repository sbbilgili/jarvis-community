"""Fixed, offline holdout. Pillow reads installed font files, never app templates."""
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops, features
from pathlib import Path
from functools import lru_cache
import base64, hashlib, json, sys, PIL
WORDS=['Çıkış','Öğün','İşlem','Şubat','Ürün','Çağrı','GİRİŞ','IŞIĞI','Ölçüm','Görüş']
NEG=['Çıkıs','Öğun','İşIem','Şubát','Ürüm','Çaĝrı','GİRlŞ','IŞIĞİ','Ölçür','Göruş']
FONTS=['LiberationSans-Regular.ttf','DejaVuSerif.ttf','DejaVuSansMono.ttf']
CASES=['net','18px','12px','kontrast160','kontrast80','bulanık06','bulanık12','örtülü10','örtülü25']
@lru_cache(None)
def face(index,size):
    return ImageFont.truetype(FONTS[index],size)
def emit(x):
    print(json.dumps(x,ensure_ascii=True,separators=(',',':')))
def image(word,font,scale,dark,case,offset):
    size=round(scale*{'18px':18,'12px':12}.get(case,24))
    bg=16 if dark else 244
    delta={'kontrast160':160,'kontrast80':80}.get(case,222)
    fg=bg+delta if dark else bg-delta
    im=Image.new('L',(int(168*scale),int(48*scale)),bg)
    pen=ImageDraw.Draw(im)
    pen.text((round(10*scale)+offset,round(32*scale)),word,font=face(font,size),anchor='ls',fill=fg)
    if case.startswith('bulanık'):
        im=im.filter(ImageFilter.GaussianBlur(scale*float(case[-2:])/10))
    elif case.startswith('örtülü'):
        x,y,r,b=ImageChops.difference(im,Image.new('L',im.size,bg)).getbbox()
        width=max(1,round((r-x)*int(case[-2:])/100))
        start=(x+r-width)//2
        pen.rectangle((start,y,start+width-1,b-1),fill=bg)
    return base64.b64encode(im.tobytes()).decode('ascii')
def main():
    hashes=[hashlib.sha256(Path(face(i,24).path).read_bytes()).hexdigest() for i in range(3)]
    emit(dict(pillow=PIL.__version__,freetype=features.version('freetype2'),fonts=FONTS,hashes=hashes,labels=WORDS,cases=CASES))
    for case in CASES:
        for font in range(3):
            for scale in (1,1.25,1.5):
                for dark in (False,True):
                    batch=[]
                    for i,word in enumerate(WORDS):
                        for group,text,offset in [('positive',word,0),('typo',NEG[i],1),('other',WORDS[(i+3)%10],3)]:
                            batch.append([i,group,text,image(text,font,scale,dark,case,offset)])
                    emit(dict(case=case,font=font,scale=scale,dark=dark,batch=batch))
if __name__=='__main__':
    main()
