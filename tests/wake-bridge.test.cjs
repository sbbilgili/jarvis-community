'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const create=require('../web/wake-bridge.js'),dialogue=require('../web/dialogue.js');
test('B02/B03 paired 62 assertions against real session modules',async()=>{
 const rows=await require('../checks/wake-bridge.cjs')();
 a.deepEqual(rows.map(x=>[x.language,x.checks]),[['tr',31],['en',31]]);
});
for(const lang of ['tr','en']){
 function fixture(){
  let n=0;
  const d=dialogue.create({now:()=>n,respond:dialogue.answer});
  return {x:create(d,lang,()=>n),advance:v=>n+=v};
 }
 test(lang+' B02 local greeting, interim, replay and foreign greeting',()=>{
  const {x}=fixture(),cb=x.capture();
  a.equal(x.capture()(lang==='tr'?'Hello Jarvis':'Merhaba Jarvis'),'ignored');
  a.equal(cb('Jarvis',false),'partial');
  a.equal(cb(lang==='tr'?'Merhaba Jarvis':'Hello Jarvis'),'wake');
  a.equal(cb('Jarvis'),'stale');
 });
 test(lang+' B02 disabled callbacks remain inert',()=>{
  const {x}=fixture();const before=x.capture();x.enable(false);const off=x.capture();
  x.enable(true);a.equal(off('Jarvis'),'disabled');a.equal(before('Jarvis'),'stale');a.equal(x.view().mode,'asleep');
 });
 test(lang+' B02 debounce boundary and permission retired on sleep',()=>{
  const {x,advance}=fixture();x.capture()('Jarvis');const old=x.approve(true);x.sleep();advance(1199);
  a.equal(x.capture()('Jarvis'),'duplicate');advance(1);a.equal(x.capture()('Jarvis'),'wake');
  a.equal(old('invalid'),false);a.equal(x.view().mode,'ready');
 });
 test(lang+' B02 discard old draft and metrics on profile change',async()=>{
  const {x}=fixture();x.capture()('Jarvis');x.approve(true)('draft');x.change('work',lang);
  a.equal(await x.send(true),'blocked');a.equal(x.view().metrics.wakes,0);a.equal(x.view().buffer,'');
 });
 test(lang+' B02 interrupt while waiting, late response and fresh approval',async()=>{
  let resolve;const d=dialogue.create({respond:()=>new Promise(r=>resolve=r)});
  const x=create(d,lang);x.capture()('Jarvis');x.approve(true)('old');const p=x.send();
  a.ok(x.interrupt());resolve('late');a.equal(await p,'stale');a.equal(await x.send(),'blocked');
  a.deepEqual(x.view().history,[]);a.ok(x.approve(true));x.sleep();
 });
}
