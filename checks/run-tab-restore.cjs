'use strict';
const a=require('node:assert/strict');
const {chromium}=require('playwright-core');
const {origin,fixture,wait,click,snapshot,review,clean,expected,intercept}=require('./restore-fixture.cjs');
async function run(browser,scenario,leader){
 const context=await browser.newContext({serviceWorkers:'block'});
 context.setDefaultTimeout(12000);
 const errors=[],events=[];
 await intercept(context,errors);
 async function tab(name){
   const p=await context.newPage();
   p.on('pageerror',e=>errors.push(e.message));
   await p.goto(origin+'/#'+name);await wait(p,'ready');await clean(p);return p;
 }
 try{
   const other=leader==='A'?'B':'A';
   const x=await tab(leader),y=await tab(other);
   a.equal(context.pages().length,2);
   const initial=await snapshot(y);
   a.deepEqual(initial,{state:fixture.current,receipt:null,writes:0});
   await Promise.all([review(x),review(y)]);
   events.push('both-approved');
   let want=expected(false),writer=other;
   if(['in-flight','edit-queued','no-transfer'].includes(scenario)){
     // A chain of reads keeps the real IDB transaction alive after put success.
     // Only closing the page ends this barrier. No explicit abort is injected.
     if(scenario==='no-transfer')await click(y,'cancel');
     await x.evaluate(()=>{
       window.pauseBeforeCommit=store=>{
         window.probes=0;
         function hold(){window.probes++;store.get('work').onsuccess=hold}
         hold();
       };
     });
     await click(x,'save');await wait(x,'writing');
     if(scenario!=='no-transfer'){
       await click(y,scenario==='edit-queued'?'edit':'save');await wait(y,'queued');
     }
     a.ok(await x.evaluate(()=>window.probes>1&&document.querySelector('#status').textContent==='writing'));
     events.push('put-pending',scenario==='no-transfer'?'other-cancelled':scenario==='edit-queued'?'edit-queued':'other-queued');
     await x.close();a.ok(x.isClosed());events.push('closed');
     if(scenario==='edit-queued'||scenario==='no-transfer'){
       if(scenario==='edit-queued')await wait(y,'edited');
       await clean(y);
       const interim=await snapshot(y);
       a.equal(interim.writes,0);a.equal(interim.receipt,null);
       if(scenario==='edit-queued'){
         a.equal(interim.state.workNotes[0].text,'Giriş güney kapısından');
         want=expected(true);
       }else a.deepEqual(interim,initial);
       const back=await tab(leader);
       await clean(back);a.deepEqual(await snapshot(back),interim);
       await back.close();
       await review(y);await click(y,'save');await wait(y,'saved');
       events.push('no-replay','fresh-review');
     }else{
     await y.waitForFunction(()=>['saved','already'].includes(document.querySelector('#status').textContent));
     const outcome=await y.textContent('#status');
     if(outcome==='already')writer=leader;
     events.push(outcome);
     }
   }else if(scenario==='lost-response'){
     await x.evaluate(()=>window.pauseAfterCommit=true);
     await click(x,'save');await wait(x,'committed');await x.close();
     events.push('committed','closed-before-ack');
     await click(y,'save');await wait(y,'already');writer=leader;
     await click(y,'edit');await wait(y,'edited');
     want.workNotes[0].text='Giriş güney kapısından';want.revision++;
     events.push('duplicate-blocked','edited-after');
   }else if(scenario==='edited'){
     await click(y,'edit');await wait(y,'edited');
     await click(x,'save');await wait(x,'stale');
     await x.close();await clean(y);
     const edited=await snapshot(y);
     a.equal(edited.writes,0);a.equal(edited.state.workNotes[0].text,'Giriş güney kapısından');
     events.push('edited','stale-blocked','closed');
     await review(y);await click(y,'save');await wait(y,'saved');want=expected(true);
     events.push('fresh-review');
   }else{
     await x.close();await y.reload();await wait(y,'ready');await clean(y);
     const reopened=await tab(leader);await clean(reopened);
     a.deepEqual(await snapshot(reopened),initial);
     await reopened.close();events.push('closed-before-submit','no-replay');
     await review(y);await click(y,'save');await wait(y,'saved');
   }
   const final=await snapshot(y);
   a.deepEqual(final.state,want);a.equal(final.writes,1);
   a.deepEqual(final.receipt,{panel:writer,revision:['edited','edit-queued'].includes(scenario)?8:7});
   a.equal(final.state.tasks.filter(t=>t.title==='Kroki kontrolü').length,1);
   a.equal(final.state.workNotes.filter(n=>n.text==='Ölçeği doğrula').length,1);
   await y.close();
   const z=await tab(leader);await clean(z);
   await click(z,'inspect');await wait(z,'already');await clean(z);
   await z.reload();await wait(z,'ready');await clean(z);
   a.deepEqual(await snapshot(z),final);
   a.deepEqual(errors,[]);events.push('reopened-clean','reload-clean');
   console.log(JSON.stringify({scenario,leader,writer,events,writes:final.writes,revision:want.revision,
    counts:[want.tasks.length,want.workNotes.length,want.reminders.length],note:want.workNotes[0].text}));
 }finally{await context.close()}
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--disable-background-networking']});
 try{
   console.log(JSON.stringify({chromium:browser.version()}));
   for(const scenario of ['in-flight','edit-queued','no-transfer','lost-response','edited','before-submit'])
     for(const leader of ['A','B'])await run(browser,scenario,leader);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
