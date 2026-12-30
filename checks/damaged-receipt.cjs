'use strict';
const a=require('node:assert/strict');
const {wait,click,snapshot,review,clean}=require('./restore-fixture.cjs');
const cases=['missing','null','malformed','wrong-panel','wrong-revision','no-journal','wrong-profile','changed'];
async function corrupt(p,kind){
 await p.evaluate(k=>new Promise((resolve,reject)=>{
   const db=indexedDB.open('synthetic-restore-205');
   db.onerror=()=>reject(db.error);
   db.onsuccess=()=>{
     const conn=db.result,tx=conn.transaction('demo','readwrite',{durability:'strict'});
     const store=tx.objectStore('demo'),get=store.get('work'),proof=store.get('journal');
     proof.onsuccess=()=>{
       const row=get.result;
       if(k==='null')row.receipt=null;
       else if(k==='malformed')row.receipt='{"panel":';
       else if(k==='wrong-panel')row.receipt.panel='B';
       else if(k==='wrong-revision')row.receipt.revision++;
       else delete row.receipt;
       if(k==='no-journal')store.delete('journal');
       if(k==='wrong-profile')store.put({...proof.result,profile:'personal'},'journal');
       if(k==='changed'){row.state.workNotes[0].text='Giriş doğu kapısından';row.state.revision++}
       store.put(row,'work');
     };
     tx.oncomplete=()=>{conn.close();resolve()};
     tx.onabort=()=>reject(tx.error);
   };
 }),kind);
}
async function damaged({scenario,abrupt,boot,stop,pids,errors}){
 const blocked=['wrong-profile','no-journal'].includes(scenario);
 const first=await boot();
 await review(first);await click(first,'save');await wait(first,'saved');
 await click(first,'edit');await wait(first,'edited');
 const original=await snapshot(first);
 a.equal(original.writes,1);
 await corrupt(first,scenario==='changed'?'missing':scenario);
 let broken=await snapshot(first);a.deepEqual(broken.state,original.state);
 await stop(abrupt);
 const second=await boot();
 a.deepEqual(await snapshot(second),broken);
 const warning=await second.innerText('#warning');
 a.match(warning,/güney/);a.match(warning,/kuzey/);a.match(warning,/11:00.*12:00/);
 a.ok(await second.isVisible('#warning'));
 await click(second,'inspect');await wait(second,blocked?'blocked':'repair');
 if(blocked){
   await click(second,'consent');a.ok(await second.isDisabled('#save'));
 }else{
   a.match(await second.innerText('#save'),/Yalnız/);
   a.ok(await second.isDisabled('#save'));
   await click(second,'consent');await click(second,'cancel');await clean(second);
   a.deepEqual(await snapshot(second),broken);
   await click(second,'inspect');await wait(second,'repair');await click(second,'consent');
 }
 await stop();
 const third=await boot();
 await third.evaluate(()=>document.querySelector('#save').dispatchEvent(new Event('click')));
 await clean(third);a.deepEqual(await snapshot(third),broken);
 await click(third,'inspect');await wait(third,blocked?'blocked':'repair');
 a.ok(await third.isDisabled('#save'));
 if(!blocked){
   await click(third,'consent');
   if(scenario==='changed'){
     await corrupt(third,'changed');broken=await snapshot(third);
     await click(third,'save');await wait(third,'stale');
     a.deepEqual(await snapshot(third),broken);
     await click(third,'inspect');await wait(third,'repair');
     a.match(await third.textContent('#summary'),/doğu/);
     a.ok(await third.isDisabled('#save'));await click(third,'consent');
   }
   await click(third,'save');await wait(third,'repaired');
   await third.evaluate(()=>document.querySelector('#save').dispatchEvent(new Event('click')));
 }
 const expected=blocked?broken:{...broken,receipt:original.receipt};
 a.deepEqual(await snapshot(third),expected);
 await stop();
 const fourth=await boot();await click(fourth,'inspect');await wait(fourth,blocked?'blocked':'already');
 await clean(fourth);a.deepEqual(await snapshot(fourth),expected);a.deepEqual(errors,[]);
 await stop();
 console.log(JSON.stringify({scenario,exit:abrupt?'forced':'normal',pids,writes:expected.writes,
   result:blocked?'blocked':'receipt-only',note:expected.state.workNotes[0].text,staleReplay:false}));
}
module.exports={cases,damaged};
