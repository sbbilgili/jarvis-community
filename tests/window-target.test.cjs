const test=require('node:test'),a=require('node:assert/strict');
const {create}=require('../web/window-target.js');
function setup(){
  const scene=['A','B'].map(id=>({app:'Jarvis.Fixture',id,start:'start',title:'Rapor',profile:'P',revision:1,
    modal:false,blocked:false,visible:true,originX:-1920,originY:-100,width:400,height:220,scale:1,
    controls:[{id:'preview',role:'button',name:'Önizle',visible:true,enabled:true,intent:'preview',x:11,y:12,width:70,height:22}]}));
  let time=0;
  const g=create(()=>time);
  return {g,scene,w:scene[1],c:scene[1].controls[0],tick:t=>time=t};
}
test('title is not authority, ID survives reorder, duplicate ID denied',()=>{
  const {scene,g,w}=setup();
  a.equal(g.begin(scene,'Rapor'),'ambiguous');
  a.equal(g.begin(scene,''),'choose');
  const ticket=g.begin(scene,'B');
  scene.reverse();
  a.equal(g.accept(ticket,scene,scene),'shown');a.equal(g.read(scene).id,'B');
  scene.push(w);a.equal(g.read(scene),'ambiguous');
});
for(const scale of [1,1.25,1.5])test('physical rectangle at '+scale,()=>{
  const {scene,g,w}=setup();w.scale=scale;
  const copy=structuredClone(scene);
  a.equal(g.accept(g.begin(scene,'B'),scene,scene),'shown');
  a.deepEqual(g.read(scene).rect,{left:-1920+11*scale,top:-100+12*scale,width:70*scale,height:22*scale});
  a.deepEqual(scene,copy);
});
for(const [name,mutate] of Object.entries({
  moved:(w,c)=>c.x++,role:(w,c)=>c.role='link',intent:(w,c)=>c.intent='send',modal:w=>w.modal=true,
  blocked:w=>w.blocked=true,restart:w=>w.start='new',profile:w=>w.profile='work',app:w=>w.app='other',
  scale:w=>w.scale=1.5,monitor:w=>w.originX=0,hidden:(w,c)=>c.visible=false,
  duplicate:(w,c)=>w.controls.push(c),removed:w=>w.controls=[],revision:w=>w.revision++
}))test('stop on '+name+' before or after display',()=>{
  for(const pending of [true,false]){
    const {g,scene,w,c}=setup(),old=structuredClone(scene),t=g.begin(scene,'B');
    if(!pending)a.equal(g.accept(t,old,scene),'shown');
    mutate(w,c);
    if(pending)a.notEqual(g.accept(t,old,scene),'shown');
    a.equal(typeof g.read(scene),'string');a.equal(g.read(old),'revoked');
  }
});
test('no fallback for bad bounds or unknown state',()=>{
  for(const patch of [{scale:2},{originY:NaN},{blocked:undefined},{width:20},{modal:null}]){
    const {scene,g,w}=setup();Object.assign(w,patch);a.equal(typeof g.begin(scene,'B'),'string');
  }
});
test('expiry, rewind and visible lease',()=>{
  for(const t of [-1,1000,1500,NaN]){
    const {g,scene,tick}=setup(),ticket=g.begin(scene,'A');tick(t);
    a.equal(g.accept(ticket,scene,scene),'expired');
  }
  const {g,scene,tick}=setup();g.accept(g.begin(scene,'B'),scene,scene);
  tick(12000);a.equal(g.read(scene),'expired');
});
test('revoked, forged, superseded and replayed observations cannot paint',()=>{
  const {g,scene}=setup(),t=g.begin(scene,'A');g.stop();
  a.equal(g.accept(t,scene,scene),'stale');
  const b=g.begin(scene,'B');
  for(const bad of [{},t,null])a.equal(g.accept(bad,scene,scene),'stale');
  a.equal(g.accept(b,scene,scene),'shown');
  a.equal(g.accept(b,scene,scene),'stale');a.equal(g.read(scene).id,'B');
  g.stop();a.equal(g.read(scene),'revoked');
});
test('reject old observation even when current matches',()=>{
  const {g,scene}=setup(),old=structuredClone(scene);old[1].revision--;
  a.equal(g.accept(g.begin(scene,'B'),old,scene),'changed');
});
