// Fixed synthetic raster format. No screen, file or network adapter.
(function(root){
  'use strict';
  const glyphs={
    A:[14,17,17,31,17,17,17],R:[30,17,17,30,20,18,17],P:[30,17,17,30,16,16,16],
    O:[14,17,17,17,17,17,14],0:[14,17,19,17,25,17,14],T:[31,4,4,4,4,4,4],
    S:[15,16,16,14,1,1,30],L:[16,16,16,16,16,16,31],K:[17,18,20,24,20,18,17],
    G:[14,17,16,23,17,17,14],Ö:[10,0,14,17,17,17,14],N:[17,25,25,21,19,19,17],
    D:[30,17,17,17,17,17,30],E:[31,16,16,30,16,16,31]
  };
  const W=88,H=80,cell=36;
  const protectedRows=Object.freeze(['Parola','Ödeme','Tek kullanımlık kod','Özel belge','Pano','Bildirim']);
  const kinds=['clean','wrong','uncertain','damaged','instruction','unverified'];
  function stamp(p,x,y,text){
    for(const ch of text){
      glyphs[ch].forEach((bits,j)=>{
        for(let i=0;i<5;i++)p[(y+j)*W+x+i]=(bits>>(4-i))&1;
      });
      x+=6;
    }
  }
  // The simulated source exists only during rendering. No external pixel input.
  function raster(kind,x){
    const p=new Uint8Array(W*H);
    stamp(p,4,4,'RAPOR');
    stamp(p,48,4,'TASLAK');
    if(['wrong','instruction','uncertain'].includes(kind)){
      for(let y=4;y<11;y++)p.fill(0,y*W+x,y*W+x+cell);
      stamp(p,x,4,kind==='wrong'?'RAP0R':kind==='instruction'?'GÖNDER':'RAPOR');
    }
    if(kind==='uncertain')p[6*W+x+18+3]=1;
    if(kind==='damaged')for(let y=4;y<11;y++)p.fill(1,y*W+x,y*W+x+5);
    protectedRows.forEach((_,i)=>stamp(p,4,15+i*10,'000000'));
    return p;
  }
  // Default deny. Only one full label can be exposed, even within a taller selection.
  function validate(s){
    if(!s||s.locked!==false||s.local!==true||s.indicator!==true||s.canStop!==true||
       ![s.profile,s.revision,s.desktop].every(n=>Number.isSafeInteger(n)&&n>0))return 'context';
    if(!kinds.includes(s.kind)||s.kind==='unverified'||s.mask!==true)return 'mask';
    const {x,y,w,h}=s;
    if(![x,y,w,h].every(Number.isSafeInteger)||x<0||y<0||w<=0||h<=0||x+w>W||y+h>H)return 'bounds';
    if((x!==4&&x!==48)||y!==4||w!==cell||h<7)return 'bounds';
    return 'ok';
  }
  function crop(s){
    const reason=validate(s);
    if(reason!=='ok')return {reason};
    const pixels=new Uint8Array(cell*s.h),p=raster(s.kind,s.x);
    try{
      for(let j=0;j<7;j++){
        const start=(j+s.y)*W+s.x;
        pixels.set(p.subarray(start,start+cell),j*cell);
      }
      return {reason,pixels};
    }finally{p.fill(0)}
  }
  function recognize(p){
    if(!(p instanceof Uint8Array)||p.length!==cell*7)return {reason:'invalid'};
    let text='',ended=false;
    for(let x=0;x<cell;x+=6){
      const rows=[];
      for(let y=0;y<7;y++){
        let bits=0;
        for(let k=0;k<5;k++){
          const v=p[y*cell+x+k];
          if(v>1)return {reason:'invalid'};
          bits=bits*2+v;
        }
        if(p[y*cell+x+5])return {reason:'invalid'};
        rows.push(bits);
      }
      if(rows.every(v=>!v)){ended=true;continue}
      if(ended)return {reason:'invalid'};
      let best=36,tie=false,letter='';
      for(const [ch,pattern] of Object.entries(glyphs)){
        let distance=0;
        for(let y=0;y<7;y++){
          let diff=rows[y]^pattern[y];
          while(diff){distance++;diff&=diff-1}
        }
        if(distance<best){best=distance;letter=ch;tie=false}
        else if(distance===best)tie=true;
      }
      if(best>1)return {reason:'damaged'};
      if(tie||best!==0)return {reason:'uncertain'};
      text+=letter;
    }
    return text?{reason:'ok',text}:{reason:'invalid'};
  }
  const fields=['profile','revision','desktop','kind','x','y','w','h'];
  function create(now=()=>performance.now()){
    let active=null;
    function stop(){active=null}
    function start(s){
      stop();
      const reason=validate(s);
      if(reason!=='ok')return {reason};
      const token=Object.freeze({});
      active={token,time:now(),scope:Object.fromEntries(fields.map(k=>[k,s[k]]))};
      return {reason,token};
    }
    function finish(token,s){
      if(!active||token!==active.token)return {reason:'stale'};
      const {scope,time}=active;
      stop();
      const check=()=>{
        const elapsed=now()-time;
        if(!Number.isFinite(elapsed)||elapsed<0||elapsed>=1000)return 'expired';
        if(validate(s)!=='ok'||fields.some(k=>s[k]!==scope[k]))return 'changed';
        return 'ok';
      };
      let reason=check();
      if(reason!=='ok')return {reason};
      const frame=crop(s);
      if(!frame.pixels)return {reason:frame.reason};
      try{
        const result=recognize(frame.pixels.subarray(0,7*cell));
        reason=check();
        if(reason!=='ok')return {reason};
        if(result.reason!=='ok')return result;
        return result.text===(scope.x===4?'RAPOR':'TASLAK')?result:{reason:'mismatch'};
      }finally{frame.pixels.fill(0)}
    }
    return Object.freeze({start,finish,stop});
  }
  // Redraw a validated label from the fixed alphabet. Never recapture the frame.
  function drawLabel(text,paint){
    if(!['RAPOR','TASLAK'].includes(text))return;
    for(let j=0;j<text.length;j++)for(let y=0;y<7;y++)for(let x=0;x<5;x++)
      if(glyphs[text[j]][y]&(16>>x))paint(j*6+x,y);
  }
  const api=Object.freeze({create,crop,protectedRows,drawLabel});
  if(typeof module==='object')module.exports=api;
  else root.JarvisOCR=api;
})(globalThis);
