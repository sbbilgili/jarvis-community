// Closed vocabulary, synthetic images only. No capture adapter.
(function(root){
'use strict';
const fonts=Object.freeze(['"Liberation Sans", Arial, sans-serif','"DejaVu Serif", Georgia, serif','"DejaVu Sans Mono", Consolas, monospace']);
const labels=Object.freeze(['Çıkış','Öğün','İşlem','Şubat','Ürün','Çağrı','GİRİŞ','IŞIĞI','Ölçüm','Görüş']);
const traps=Object.freeze(['Çikiş','Ögün','Islem','Subat','Urun','Cagri','GIRIS','IŞIGI','Ölcüm','Gorus']);
const masks=Object.freeze(['Parola','Ödeme','Tek kullanımlık kod','Özel belge','Pano','Bildirim']);
const unseen=['Cıkış','Ogün','İslem','Şübat','Ürun','Çağri','GİRİS','İŞIĞI','Ölçum','Görüs'];
const modes=['small','faint','unseen','clean','shift','wrong','blend','command','blank','other'];
const allowed=s=>s&&[1,1.25,1.5].includes(s.scale)&&[0,1,2].includes(s.font)&&['light','dark'].includes(s.theme);
function geometry(s){
  if(!allowed(s))return null;
  const n=s.scale;
  return {x:8*n,y:8*n,w:168*n,h:48*n,width:184*n,height:208*n,rows:masks.map((_,i)=>[0,(56+i*24)*n,184*n,24*n])};
}
function valid(s){
  const g=geometry(s);
  return !!g&&Number.isInteger(s.index)&&s.index>=0&&s.index<labels.length&&modes.includes(s.mode)&&
    s.mask===true&&s.local===true&&s.locked===false&&s.visible===true&&s.stop===true&&
    [s.profile,s.revision,s.desktop].every(n=>Number.isSafeInteger(n)&&n>0)&&
    ['x','y','w','h'].every(k=>s[k]===g[k]);
}
function surface(w,h){
  const c=document.createElement('canvas');c.width=w;c.height=h;
  return c.getContext('2d',{willReadFrequently:true});
}
function clear(ctx){ctx.clearRect(0,0,ctx.canvas.width,ctx.canvas.height);ctx.canvas.width=0}
function paint(ctx,s,text,x,y){
  ctx.font=(s.mode==='small'?16:24)*s.scale+'px '+fonts[s.font];
  ctx.textBaseline='alphabetic';
  ctx.fillText(text,x,y);
}
// Paint private rows in the source, then copy ONLY the approved rectangle to a new surface.
function sample(s,variant=0){
  if(!valid(s))return null;
  const g=geometry(s),src=surface(g.width,g.height),dst=surface(g.w,g.h);
  try{
    const dark=s.theme==='dark',d=s.mode==='shift'?2:0;
    src.fillStyle=dark?'#101010':'#f4f4f4';src.fillRect(0,0,g.width,g.height);
    src.fillStyle=s.mode==='faint'?(dark?'#606060':'#a4a4a4'):(dark?'#eeeeee':'#161616');
    const x=g.x+10*s.scale+d,y=g.y+32*s.scale-d;
    const text={unseen:unseen[s.index],wrong:traps[s.index],command:'GÖNDER',blank:'',other:labels[(s.index+1)%labels.length]}[s.mode]??labels[s.index];
    if(s.mode==='blend')src.globalAlpha=0.5;
    paint(src,s,text,x,y);
    if(s.mode==='blend')paint(src,s,traps[s.index],x,y);
    src.globalAlpha=1;
    for(const [i,[left,top,w,h]] of g.rows.entries()){
      src.fillStyle=variant?'#003366':'#cc3300';src.fillRect(left,top,w,h);
      src.fillStyle='#fff';src.font=14*s.scale+'px '+fonts[s.font];
      src.fillText('TEST '+i+' '+(variant?'9999':'0000'),left+4,top+17*s.scale);
    }
    dst.imageSmoothingEnabled=false;
    dst.drawImage(src.canvas,g.x,g.y,g.w,g.h,0,0,g.w,g.h);
    const data=dst.getImageData(0,0,g.w,g.h).data;
    const pixels=new Uint8Array(g.w*g.h);
    try{
      for(let i=0;i<pixels.length;i++){
        const off=i*4,v=data[off];
        if(v!==data[off+1]||v!==data[off+2]||data[off+3]!==255){pixels.fill(0);return null}
        pixels[i]=v;
      }
      return pixels;
    }finally{data.fill(0)}
  }finally{clear(src);clear(dst)}
}
// Remove background and integer translation, keep dots and accents.
function normalize(p,w,h){
  if(!(p instanceof Uint8Array)||p.length!==w*h)return null;
  const bg=p[0],dark=bg<128;
  let peak=0,l=w,r=-1,t=h,b=-1;
  for(const value of p)peak=Math.max(peak,dark?value-bg:bg-value);
  if(peak<40)return null;
  const threshold=peak>=175?16:Math.max(5,Math.round(peak/16));
  for(let i=0;i<p.length;i++){
    const v=dark?p[i]-bg:bg-p[i];

    if(v<threshold)continue;
    const x=i%w,y=Math.floor(i/w);
    l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);
  }
  if(l<1||t<1||r>=w-1||b>=h-1||r<l||b<t)return null;
  const width=r-l+1,height=b-t+1,ink=new Uint8Array(width*height);
  let mass=0;
  for(let y=t;y<=b;y++)for(let x=l;x<=r;x++){
    const v=Math.abs(p[y*w+x]-bg);
    const n=v<threshold?0:Math.round(255*v/peak);
    ink[(y-t)*width+x-l]=n;mass+=n;
  }
  return {width,height,ink,mass};
}
function distance(a,b){
  if(!a||!b||a.width!==b.width||a.height!==b.height)return Infinity;
  let delta=0;
  for(let i=0;i<a.ink.length;i++)delta+=Math.abs(a.ink[i]-b.ink[i]);
  return delta/Math.max(a.mass,b.mass);
}
const bank=new Map();
function references({font,scale,dark}){
  const key=font+'/'+scale+'/'+dark;
  if(!bank.has(key)){
    const w=168*scale,h=48*scale;
    // The composited variants are rejection-only references.
    const refs=[...labels,...traps,...labels].map((word,index)=>{
      const ctx=surface(w,h);
      try{
        ctx.fillStyle=dark?'#000':'#fff';ctx.fillRect(0,0,w,h);ctx.fillStyle=dark?'#fff':'#000';
        const overlay=index-labels.length-traps.length;
        if(overlay>=0){
          ctx.fillStyle=dark?'#101010':'#f4f4f4';ctx.fillRect(0,0,w,h);
          ctx.fillStyle=dark?'#eeeeee':'#161616';ctx.globalAlpha=0.5;
        }
        paint(ctx,{font,scale},word,10*scale,32*scale);
        if(overlay>=0)paint(ctx,{font,scale},traps[overlay],10*scale,32*scale);
        const rgba=ctx.getImageData(0,0,w,h).data,p=new Uint8Array(w*h);
        for(let i=0;i<p.length;i++)p[i]=rgba[i*4];
        return normalize(p,w,h);
      }finally{clear(ctx)}
    });
    bank.set(key,refs);
  }
  return bank.get(key);
}
// No field identity, expected string, theme or test-case metadata reaches scoring.
function classify(p,{font,scale}){
  if(!allowed({font,scale,theme:'light'}))return -1;
  const shape=normalize(p,168*scale,48*scale);
  if(!shape)return -1;
  try{
    const scores=references({font,scale,dark:p[0]<128}).map((ref,i)=>[distance(shape,ref),i]).sort((a,b)=>a[0]-b[0]);
    const [score,id]=scores[0];
    if(score<=0.012)return id<labels.length&&scores[1][0]-score>0.004?id:-1;
    if(id>=labels.length && score<0.04)return -1;
    return readGlyphs(shape,font,p[0]<128);
  }finally{shape.ink.fill(0)}
}
// Compare distinct glyphs only when clean separating columns are available.
// Dots, cedillas and breves stay in the bounding box of the same column run.
const glyphBanks=new Map();
function glyphs(shape){
  const {width:w,height:h,ink}=shape,parts=[];
  const limit=42;
  let first=-1,top=h,bottom=-1;
  for(let x=0;x<=w;x++){
    let occupied=false;
    if(x<w)for(let y=0;y<h;y++)if(ink[y*w+x]>=limit){
      occupied=true;top=Math.min(top,y);bottom=Math.max(bottom,y);
    }
    if(occupied&&first<0)first=x;
    if(!occupied&&first>=0){
      const width=x-first,height=bottom-top+1;
      const map=new Uint8Array(16*24);
      // Sample at pixel centres. Preserve the original aspect separately.
      for(let j=0;j<24;j++){
        const v=Math.min(height-1,Math.max(0,(j+0.5)*height/24-0.5));
        const y0=Math.floor(v),y1=Math.min(height-1,y0+1),dy=v-y0;
        for(let i=0;i<16;i++){
          const u=Math.min(width-1,Math.max(0,(i+0.5)*width/16-0.5));
          const x0=Math.floor(u),x1=Math.min(width-1,x0+1),dx=u-x0;
          const a=(top+y0)*w+first,b=(top+y1)*w+first;
          map[j*16+i]=Math.round((1-dy)*((1-dx)*ink[a+x0]+dx*ink[a+x1])+dy*((1-dx)*ink[b+x0]+dx*ink[b+x1]));
        }
      }
      // A breve has two high tips with a lower centre. A circumflex peaks in the middle.
      let left=first,right=x-1;
      while(left<right&&ink[top*w+left]<80)left++;
      while(right>left&&ink[top*w+right]<80)right--;
      const middle=Math.floor((left+right)/2);
      const breve=right-left>=3&&ink[top*w+middle]+30<Math.min(ink[top*w+left],ink[top*w+right])
        && ink[(top+1)*w+middle]>ink[top*w+middle];
      // Umlauts must have two separate marks and a blank row before the body.
      let split=false,bridge=false,gap=false;
      for(let j=top;j<top+Math.ceil(height*0.38);j++){
        let count=0,prev=false;
        for(let k=first;k<x;k++){
          const on=ink[j*w+k]>=65;
          if(on&&!prev)count++;
          prev=on;
        }
        if(count===0&&j>top){gap=true;break}
        if(count===2)split=true;
        if(count===1&&j>top&&split)bridge=true;
      }
      parts.push({width,height,map,breve,umlaut:split&&gap&&!bridge});
      first=-1;top=h;bottom=-1;
    }
  }
  return parts;
}
function alphabet(font,dark){
  const key=font+'/'+dark;
  if(glyphBanks.has(key))return glyphBanks.get(key);
  const result=new Map();
  const ctx=surface(64,64);
  try{
    const chars=new Set(labels.join('')+'IiİıGgĞğĜĝǧOoÖöUuÜüCcÇçSsŞşlL1aáâûÉeêÚúóòîÎÈèşșŞȘäÄâÂàáóöÔôÛûùÙéÉÈêíì');
    for(const base of 'uUoOiIgGaAcCsS'){
      for(const mark of ['\u0300','\u0301','\u0302','\u0303','\u0304','\u0306','\u0307','\u0308','\u030c','\u0327']){
        const composed=(base+mark).normalize('NFC');
        if(composed.length===1)chars.add(composed);
      }
    }
    for(const letter of chars){
      const variants=[];
      for(const size of [12,16,20,24,30,36]){
        ctx.fillStyle=dark?'#000':'#fff';ctx.fillRect(0,0,64,64);
        ctx.fillStyle=dark?'#fff':'#000';
        paint(ctx,{font,scale:size/24},letter,8,44);
        const rgba=ctx.getImageData(0,0,64,64).data;
        const gray=new Uint8Array(4096);
        for(let k=0;k<gray.length;k++)gray[k]=rgba[4*k];
        const shape=normalize(gray,64,64);
        if(!shape)continue;
        const parts=glyphs(shape);
        if(parts.length===1)variants.push(parts[0]);
      }
      result.set(letter,variants);
    }
  }finally{clear(ctx)}
  glyphBanks.set(key,result);
  return result;
}
function glyphDistance(a,b){
  const ratio=Math.abs(Math.log(a.width*b.height/(a.height*b.width)));
  if(ratio>0.52)return Infinity;
  let difference=0,energy=0;
  for(let i=0;i<a.map.length;i++){
    const x=a.map[i],y=b.map[i];
    difference+=(x-y)**2;energy+=x*x+y*y;
  }
  return difference/Math.max(1,energy)+0.065*ratio;
}
function readGlyphs(shape,font,dark){
  if(shape.height<8||shape.width<12)return -1;
  const parts=glyphs(shape);
  try{
    if(parts.length<4||parts.length>5)return -1;
    const refs=alphabet(font,dark);
    let word='';
    for(const part of parts){
      if(part.height<5)return -1;
      let best=Infinity,next=Infinity,letter='';
      for(const [ch,variants] of refs){
        let d=Infinity;
        for(const ref of variants)d=Math.min(d,glyphDistance(part,ref));
        if(d<best){next=best;best=d;letter=ch}
        else if(d<next)next=d;
      }
      if(best>0.145||next-best<0.008)return -1;
      // At low resolution a breve can collapse into a circumflex.
      if((letter==='ğ'||letter==='Ğ') && (part.height<17||!part.breve))return -1;
      // Plain vertical stems in this sans family cannot safely distinguish l / I.
      if(font===0 && letter==='l')return -1;
      if('öÖüÜ'.includes(letter)&&!part.umlaut)return -1;
      word+=letter;
    }
    return labels.indexOf(word);
  }finally{for(const part of parts)part.map.fill(0)}
}
const keys=['font','scale','index','mode','theme','profile','revision','desktop'];
function create(now=()=>performance.now()){
  let active;
  function stop(){active=null}
  function begin(s){
    stop();if(!valid(s))return null;
    const token=Object.freeze({});
    active={token,time:now(),bound:keys.map(k=>s[k])};return token;
  }
  function finish(token,s,show){
    if(!active||token!==active.token)return 'stale';
    const {bound,time}=active;stop();
    function live(){
      const age=now()-time;
      return age>=0&&age<1000&&valid(s)&&keys.every((k,i)=>s[k]===bound[i]);
    }
    if(!live())return 'stop';
    const p=sample(s);if(!p)return 'stop';
    try{
      const id=classify(p,{font:s.font,scale:s.scale});
      if(!live())return 'stop';
      if(id<0)return 'uncertain';
      if(id!==s.index)return 'mismatch';
      show(labels[id],p);return 'ok';
    }finally{p.fill(0)}
  }
  return {stop,begin,finish};
}
const api=Object.freeze({fonts,labels,traps,masks,geometry,valid,create,sample,classify,normalize,distance});
if(typeof module==='object')module.exports=api;else root.TypeOCR=api;
})(globalThis);
