// Closed vocabulary, synthetic images only. No capture adapter.
(function(root){
'use strict';
const fonts=Object.freeze(['"Liberation Sans", Arial, sans-serif','"DejaVu Serif", Georgia, serif','"DejaVu Sans Mono", Consolas, monospace']);
const labels=Object.freeze(['Çıkış','Öğün','İşlem','Şubat','Ürün','Çağrı','GİRİŞ','IŞIĞI','Ölçüm','Görüş']);
const traps=Object.freeze(['Çikiş','Ögün','Islem','Subat','Urun','Cagri','GIRIS','IŞIGI','Ölcüm','Gorus']);
const masks=Object.freeze(['Parola','Ödeme','Tek kullanımlık kod','Özel belge','Pano','Bildirim']);
const unseen=['Cıkış','Ogün','İslem','Şübat','Ürun','Çağri','GİRİS','İŞIĞI','Ölçum','Görüs'];
const modes=['unseen','clean','shift','wrong','blend','command','blank','other'];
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
  ctx.font=24*s.scale+'px '+fonts[s.font];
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
    src.fillStyle=dark?'#eeeeee':'#161616';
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
  for(let i=0;i<p.length;i++){
    const v=dark?p[i]-bg:bg-p[i];
    if(v>peak)peak=v;
    if(v<16)continue;
    const x=i%w,y=Math.floor(i/w);
    l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);
  }
  if(peak<175||l<1||t<1||r>=w-1||b>=h-1||r<l||b<t)return null;
  const width=r-l+1,height=b-t+1,ink=new Uint8Array(width*height);
  let mass=0;
  for(let y=t;y<=b;y++)for(let x=l;x<=r;x++){
    const v=Math.abs(p[y*w+x]-bg);
    const n=v<16?0:Math.round(255*v/peak);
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
    const refs=[...labels,...traps].map(word=>{
      const ctx=surface(w,h);
      try{
        ctx.fillStyle=dark?'#000':'#fff';ctx.fillRect(0,0,w,h);ctx.fillStyle=dark?'#fff':'#000';
        paint(ctx,{font,scale},word,10*scale,32*scale);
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
    return id<labels.length&&score<=0.012&&scores[1][0]-score>0.004?id:-1;
  }finally{shape.ink.fill(0)}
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
