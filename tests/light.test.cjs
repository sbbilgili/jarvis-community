const test=require('node:test'),a=require('node:assert/strict');
const {create}=require('../web/bulb-lab.js');
function setup(id='A'){const g=create();g.select(id);return g}
const state=(g,i=0)=>g.view().bulbs[i];
function start(g,action,value){
 const p=g.previewAction(action,value);a.ok(p);
 const t=g.approve(p,true);a.ok(t);
 a.equal(g.deliver(t,p.bulb),'accepted');a.ok(g.apply(t));
 return t;
}
function finish(g,action,value){
 const t=start(g,action,value);
 if(action==='transition')g.advance(4);
 a.ok(g.report(t,t.bulb,t.value));a.equal(g.view().command.phase,'matched');
 return t;
}
for(const id of ['A','B'])test(id+' explicit off and on preserve setting',()=>{
 const g=setup(id),i=id==='A'?0:1;
 const before=state(g,i);
 a.equal(g.previewAction('on'),null);
 finish(g,'off');a.equal(state(g,i).lit,false);a.equal(state(g,i).level,before.level);
 a.equal(g.previewAction('off'),null);a.equal(g.preview(50),null);
 for(const [k,v] of [['brightness',50],['color','#aabbcc'],['transition',30]])a.equal(g.previewAction(k,v),null);
 finish(g,'on');a.equal(state(g,i).lit,true);a.equal(state(g,i).level,before.level);
 a.equal(state(g,i).color,before.color);
});
for(const n of [1,30,100])test('brightness '+n+' does not affect color',()=>{
 const g=setup(),before=state(g);
 finish(g,'brightness',n);a.equal(state(g).level,n);
 a.equal(state(g).color,before.color);a.equal(state(g).lit,true);
});
for(const c of ['#000000','#ffffff','#c12A66'])test('RGB '+c+' does not affect brightness',()=>{
 const g=setup(),before=state(g);
 finish(g,'color',c);a.equal(state(g).color,c.toUpperCase());a.equal(state(g).level,before.level);
});
test('transition advances by simulated time only',()=>{
 const g=setup(),t=start(g,'transition',20);
 a.equal(g.report(t,'A',20),false);a.equal(state(g).effects,0);
 for(const v of [50,40,30,20]){
   g.advance(1);a.equal(state(g).level,v);
   for(let i=0;i<20;i++){g.advance(0);a.equal(g.apply(t),false);a.equal(g.deliver({...t},'A'),'duplicate')}
   a.equal(state(g).effects,1);a.equal(state(g).level,v);
 }
 a.ok(g.report(t,'A',20));a.equal(g.view().command.phase,'matched');
});
for(const event of ['disconnect','manual','stop','revoke','other-target','power']){
 for(const i of [0,1,2,3])test(event+' interrupts transition at '+i,()=>{
  const g=setup(),t=start(g,'transition',20);
  g.advance(i);const before=state(g);
  if(event==='disconnect'){g.online('A',false);g.online('A',true)}
  if(event==='manual')g.manual('A',75);
  if(event==='stop')g.stop();
  if(event==='revoke')g.revoke('A');
  if(event==='other-target')g.select('B');
  if(event==='power')g.restart('A');
  const frozen=state(g);
  a.equal(frozen.level,event==='manual'?75:event==='power'?0:before.level);
  g.advance(4);g.deliver(t,'A');a.equal(g.apply(t),false);a.equal(g.report(t,'A',20),false);
  a.deepEqual(state(g),frozen);a.equal(state(g,1).level,80);
 });
}
const commands=[['on'],['off'],['brightness',35],['color','#34c0fe'],['transition',25]];
function ready(k){const g=setup();if(k==='on')finish(g,'off');return g}
for(const [k,v] of commands){
 test(k+' single consent, single effect',()=>{
   const g=ready(k),before=state(g).effects,p=g.previewAction(k,v);
   a.equal(g.approve({...p},true),null);const t=g.approve(p,true);
   a.equal(g.approve(p,true),null);a.equal(g.deliver(t,'B'),'blocked');
   a.equal(g.deliver({...t,action:'other'},'A'),'blocked');
   a.equal(g.deliver({...t,value:9},'A'),'blocked');
   a.equal(g.deliver(t,'A'),'accepted');a.ok(g.apply(t));g.advance(4);
   for(let i=0;i<100;i++){a.equal(g.deliver({...t},'A'),'duplicate');a.equal(g.apply(t),false)}
   a.equal(state(g).effects,before+1);a.ok(g.report(t,'A',t.value));
   a.equal(g.report(t,'A',t.value),false);a.equal(g.previewAction(k,v),null);
 });
 for(const stage of ['preview','approved','accepted'])for(const event of ['disconnect','manual']){
  test(k+' '+event+' at '+stage,()=>{
    const g=ready(k),p=g.previewAction(k,v),t=stage==='preview'?null:g.approve(p,true);
    if(stage==='accepted')g.deliver(t,'A');
    if(event==='manual')g.manual('A',75);else{g.online('A',false);g.online('A',true)}
    const clean=state(g);
    a.equal(g.approve(p,true),null);a.notEqual(g.deliver(t,'A'),'accepted');
    a.equal(g.apply(t),false);g.advance(5);a.deepEqual(state(g),clean);
  });
 }
}
for(const [k,v] of [['color','#FFFF00'],['transition',30],['effect','flash'],['toggle'],['__proto__']]){
 test('basic rejects '+k,()=>{
  const g=setup('B'),before=g.view();
  a.equal(g.previewAction(k,v),null);a.deepEqual(g.view(),before);
  const t=g.authorizeUpdate(g.propose('B','good'),true);g.progress(t);g.progress(t);g.health(t,true);
  g.online('B',true);finish(g,'on');a.equal(g.previewAction(k,v),null);
  a.deepEqual(state(g,1).product.capabilities,['on','off','brightness']);
 });
}
for(const [k,v] of [['color','red'],['color','#abcd'],['color',123],['off',false],['brightness',0],['transition',101],['brightness',2.1],['transition','25']]){
 test('invalid '+k+' '+v,()=>{const g=setup();a.equal(g.previewAction(k,v),null);a.equal(state(g).effects,0)});
}
test('another bulb does not interrupt a live transition',()=>{
 const g=setup(),t=start(g,'transition',100);
 g.manual('B',75);g.online('B',false);g.advance(4);
 a.equal(state(g).level,100);a.ok(g.report(t,'A',100));
});
test('offline or expired command cannot start or complete',()=>{
 const g=setup();g.online('A',false);a.equal(g.previewAction('off'),null);
 g.online('A',true);const p=g.previewAction('transition',20);g.advance(8);
 const t=g.approve(p,true);g.deliver(t,'A');g.apply(t);g.advance(1);g.advance(1);
 a.equal(state(g).level,50);a.equal(g.view().command.phase,'expired');
});
test('new action after takeover requires fresh permission',()=>{
 const g=setup(),t=start(g,'transition',20);g.advance(2);g.manual('A',75);
 const u=start(g,'transition',35);a.equal(g.deliver(t,'A'),'blocked');g.advance(4);
 a.equal(state(g).level,35);a.ok(g.report(u,'A',35));
});
