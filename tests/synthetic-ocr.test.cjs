const test=require('node:test'),a=require('node:assert/strict');
const o=require('../web/synthetic-ocr.js');
const sample=(patch={})=>({x:4,y:4,w:36,h:7,profile:1,revision:1,desktop:1,locked:false,local:true,
  indicator:true,canStop:true,mask:true,kind:'clean',...patch});
function run(s){
  const g=o.create(),r=g.start(s);
  return r.token?g.finish(r.token,s):r;
}
for(const x of [4,48]){
  test('OCR exact selected pixels '+x,()=>{
    const p=o.crop(sample({x})).pixels;
    a.equal(p.length,252);
    const expected=new Uint8Array(252);
    o.drawLabel(x===4?'RAPOR':'TASLAK',(i,j)=>expected[j*36+i]=1);
    a.deepEqual(p,expected);
    a.deepEqual(run(sample({x})),{reason:'ok',text:x===4?'RAPOR':'TASLAK'});
  });
  for(const [kind,reason] of Object.entries({wrong:'mismatch',uncertain:'uncertain',damaged:'damaged',instruction:'mismatch'})){
    test('OCR reject '+kind+' at '+x,()=>a.deepEqual(run(sample({x,kind})),{reason}));
  }
}
test('six sensitive rows and partial intersections stay blank, no frame in backing store',()=>{
  a.equal(o.protectedRows.length,6);
  for(let h=7;h<=76;h++){
    const {pixels}=o.crop(sample({h}));
    a.equal(pixels.buffer.byteLength,36*h);a.ok(pixels.subarray(252).every(v=>!v));
    a.equal(run(sample({h})).text,'RAPOR');
  }
});
test('invalid or widened selection never returns pixels or grant',()=>{
  for(const patch of [{x:0},{x:-1},{x:3},{x:53},{x:4.5},{y:-1},{y:5},{y:15},{h:6},{h:77},{w:0},{w:35},{w:37},
    {w:80},{w:NaN},{h:Infinity},{x:'4'},{h:null},{mask:false},{mask:undefined},{kind:'unverified'},{kind:'unknown'}]){
    const s=sample(patch);
    a.ok(!o.crop(s).pixels);a.ok(!o.create().start(s).token);
  }
});
for(const [k,v] of Object.entries({profile:2,revision:2,desktop:2,x:48,h:76,kind:'instruction',mask:false,
  locked:true,local:false,indicator:false,canStop:false})){
  test('revoke when '+k+' changes',()=>{
    const s=sample(),g=o.create(),t=g.start(s).token;
    a.deepEqual(g.finish(t,{...s,[k]:v}),{reason:'changed'});
    a.deepEqual(g.finish(t,s),{reason:'stale'});
  });
}
test('reject expired before reading and after recognition',()=>{
  for(const samples of [[0,1000],[0,-1],[0,500,1000],[0,0,Infinity]]){
    const g=o.create(()=>samples.shift()),s=sample();
    a.deepEqual(g.finish(g.start(s).token,s),{reason:'expired'});
  }
});
test('replayed, forged, stopped or superseded reads cannot expose text',()=>{
  const g=o.create(),s=sample(),a1=g.start(s).token;
  g.stop();a.equal(g.finish(a1,s).reason,'stale');
  const b=g.start(s).token,c=g.start(s).token;
  for(const t of [{},b,a1,null])a.equal(g.finish(t,s).reason,'stale');
  a.equal(g.finish(c,s).text,'RAPOR');a.equal(g.finish(c,s).reason,'stale');
});
test('standalone page has no screen or action bridge',async()=>{
  const html=await (await import('../checks/build-pilot.mjs')).buildOcr();
  a.match(html,/connect-src 'none'/);
  a.doesNotMatch(html,/getDisplayMedia|getUserMedia|clipboard|localStorage|\.click\(|fetch\(|WebSocket|<input|<iframe|eval\(/i);
});
