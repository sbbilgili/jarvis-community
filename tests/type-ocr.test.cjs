const test=require('node:test'),a=require('node:assert/strict');
const o=require('../web/type-ocr.js');
function scene(){
  const s={font:1,index:1,scale:1.25,theme:'dark',profile:1,desktop:1,revision:1,
    mask:true,mode:'clean',local:true,locked:false,stop:true,visible:true};
  return Object.assign(s,o.geometry(s));
}
test('all Turkish variants represented and distinct',()=>{
  for(const c of 'çğıöşüÇĞİÖŞÜ')a.ok(o.labels.join('').includes(c),c);
  a.equal(new Set([...o.labels,...o.traps]).size,20);
});
for(const scale of [1,1.25,1.5])test('six masks do not intersect scaled area '+scale,()=>{
  const g=o.geometry({...scene(),scale});
  a.equal(g.rows.length,6);a.equal(g.y+g.h,g.rows[0][1]);
  for(const [,y,,h] of g.rows){a.ok(y>=g.y+g.h&&y+h<=g.height);a.ok(Number.isInteger(y)&&Number.isInteger(h))}
});
test('reject modified crop, missing mask and inaccessible surface before rasterization',()=>{
  for(const patch of [{x:9},{y:11},{h:61},{w:211},{mask:null},{mode:'unknown'},{locked:true},{local:false},{stop:false},
    {visible:false},{font:3},{scale:1.1},{index:10},{theme:'unknown'}]){
    const s={...scene(),...patch};
    a.equal(o.sample(s),null);a.equal(o.create().begin(s),null);
  }
});
for(const [k,v] of Object.entries({font:0,index:2,scale:1.5,theme:'light',mode:'blend',profile:2,revision:2,desktop:2,mask:false,local:false,locked:true,stop:false,visible:false})){
  test('old OCR permission denied for '+k,()=>{
    const s=scene(),g=o.create(),t=g.begin(s);
    a.equal(g.finish(t,{...s,[k]:v},a.fail),'stop');a.equal(g.finish(t,s,a.fail),'stale');
  });
}
test('no replay or late approval',()=>{
  let now=0;
  const s=scene(),g=o.create(()=>now),old=g.begin(s),fresh=g.begin(s);
  a.equal(g.finish(old,s,a.fail),'stale');now=1000;
  a.equal(g.finish(fresh,s,a.fail),'stop');const t=g.begin(s);g.stop();
  a.equal(g.finish(t,s,a.fail),'stale');
});
test('translation and reversed polarity preserve shape, accent pixel changes it',()=>{
  const p=new Uint8Array(100);p[31]=p[42]=p[53]=255;
  const q=new Uint8Array(100).fill(255);q[44]=q[55]=q[66]=0;
  const shape=o.normalize(p,10,10);
  a.equal(o.distance(shape,o.normalize(q,10,10)),0);
  q[34]=0;a.ok(o.distance(shape,o.normalize(q,10,10))>0.012);
  q[0]=0;a.equal(o.normalize(q,10,10),null);
});
test('no desktop or network adapter',async()=>{
  const html=await (await import('../checks/build-pilot.mjs')).buildType();
  a.match(html,/connect-src 'none'/);a.doesNotMatch(html,/getDisplayMedia|getUserMedia|clipboard|localStorage|\.click\(|fetch\(|WebSocket|<input|<iframe|eval\(/i);
});
test('local contrast scales both polarities without deleting the isolated dot',()=>{
  const raster=(bg,fg)=>{
    const p=new Uint8Array(80).fill(bg);
    for(const i of [12,32,42,52])p[i]=fg;
    return o.normalize(p,10,8);
  };
  const base=raster(240,20);
  for(const shape of [raster(210,145),raster(40,105),raster(70,205)]){
    a.deepEqual(shape,base);a.equal(shape.ink[0],255);a.equal(shape.ink[1],0);
  }
  a.equal(raster(40,79),null);
});
test('edge clipping and flat images cannot be normalized',()=>{
  for(const offset of [2,30,39,72]){
    const p=new Uint8Array(80).fill(230);p[offset]=160;
    a.equal(o.normalize(p,10,8),null);
  }
  a.equal(o.normalize(new Uint8Array(80),10,8),null);
});
test('new contrast and size presets require full original scope',()=>{
  for(const mode of ['small','faint']){
    const s={...scene(),mode};a(o.valid(s));
    a.equal(o.sample({...s,mask:false}),null);
    a.equal(o.sample({...s,y:s.y+1}),null);
    const g=o.create();const token=g.begin(s);
    a.equal(g.finish(token,{...s,mode:'clean'},a.fail),'stop');
  }
});
test('no OCR fallback if a display was revoked after sampling began',()=>{
  const s={...scene(),mode:'small'};
  let t=0;
  const g=o.create(()=>t),grant=g.begin(s);
  t=1000;
  a.equal(g.finish(grant,s,a.fail),'stop');
  a.equal(g.finish(grant,s,a.fail),'stale');
});
