'use strict';
const a=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {chromium}=require('playwright-core');
const {fixture}=require('../web/profile-restore-lab.js');
const origin='https://jarvis.invalid/';
const html='<meta charset="utf-8">'+['commands','spaces','backup','receipt-review','profile-restore-lab']
  .map(n=>'<script>'+fs.readFileSync(path.join(__dirname,'../web',n+'.js'),'utf8')+'</script>').join('');
async function init(){
 const db=await new Promise((ok,fail)=>{
   const r=indexedDB.open('isolated-pair',1);
   r.onupgradeneeded=()=>r.result.createObjectStore('lab').add(crypto.randomUUID(),'generation');
   r.onsuccess=()=>ok(r.result);r.onerror=()=>fail(r.error);
 });
 function change(key,fn){
   return new Promise((ok,fail)=>{
     const tx=db.transaction('lab',fn?'readwrite':'readonly',{durability:'strict'});
     const store=tx.objectStore('lab'),r=store.get(key);
     let outcome;
     r.onsuccess=()=>{
       outcome=fn?fn(r.result):r.result;
       if(fn&&outcome.row)store.put(outcome.row,key);
     };
     tx.oncomplete=()=>ok(outcome);tx.onabort=()=>fail(tx.error);
   });
 }
 const gen=await change('generation'),m=await JarvisProfileTrial.create(gen),s=m.session();
 let ticket;
 for(const id of ['A','B'])await change(id,row=>row?{}:{row:m.initial(id)});
 window.run=async([op,id,other])=>{
   if(op==='read')return change(id);
   if(op==='preview'){
     s.select(id,id,id);const plan=s.preview(await change(id));ticket=plan.ticket;return plan.kind;
   }
   if(op==='apply')return (await change(id,row=>s.commit(row,ticket,true))).kind;
   if(op==='swap'){
     const foreign=await change(other);
     await change(id,row=>({row:{...row,receipt:null,proof:foreign.proof}}));
   }
   if(op==='replace')await change(id,row=>({row:{...row,proof:other}}));
   if(op==='edit')await change(id,row=>{
     row.state.workNotes[0].text+=' güncel';row.state.revision++;return {row};
   });
 };
 return gen;
}
async function trial(id,other){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'jarvis-pair-'));
 let context,marker;
 const errors=[],pids=[];
 async function boot(){
   context=await chromium.launchPersistentContext(dir,{executablePath:process.env.CHROME_PATH,
     serviceWorkers:'block',args:['--disable-background-networking','--disable-sync']});
   const cdp=await context.browser().newBrowserCDPSession();
   const pid=(await cdp.send('SystemInfo.getProcessInfo')).processInfo.find(x=>x.type==='browser').id;
   a.ok(!pids.includes(pid));pids.push(pid);
   await context.route('**/*',r=>{
     if(r.request().url()!==origin){errors.push('unexpected request');return r.abort()}
     return r.fulfill({contentType:'text/html',body:html,headers:{'Content-Security-Policy':"default-src 'none'; script-src 'unsafe-inline'; connect-src 'none'"}});
   });
   const p=context.pages()[0]||await context.newPage();
   p.on('pageerror',e=>errors.push(e.message));await p.goto(origin);
   const gen=await p.evaluate(init);
   a.ok(gen);if(marker)a.equal(gen,marker);else marker=gen;
   return (...arg)=>p.evaluate(x=>window.run(x),arg);
 }
 try{
   let call=await boot();
   const before=await call('read',other);
   a.equal(await call('preview',id),'new');a.equal(await call('apply',id),'saved');
   a.deepEqual(await call('read',other),before);
   await call('preview',other);await context.close();
   call=await boot();a.equal(await call('apply',other),'denied');
   a.deepEqual(await call('read',other),before);
   await call('preview',other);a.equal(await call('apply',other),'saved');
   await call('edit',id);
   const own=await call('read',id),foreign=await call('read',other);
   a.notEqual(own.proof.backup,foreign.proof.backup);
   for(const [key,row] of [[id,own],[other,foreign]]){
     const f=fixture(key);if(key===id)f.local.workNotes[0].text+=' güncel';
     for(const [k,n] of [['tasks',3],['workNotes',3],['reminders',4]])
       a.deepEqual(row.state[k],[f.local[k][0],{...f.incoming[k][0],id:n}]);
     a.equal(row.writes,1);
   }
   await call('swap',id,other);await context.close();
   call=await boot();
   a.equal(await call('preview',id),'wrong-proof');a.equal(await call('apply',id),'denied');
   a.deepEqual((await call('read',id)).state,own.state);
   await call('replace',id,{...own.proof,backup:foreign.proof.backup});
   a.equal(await call('preview',id),'wrong-proof');
   await call('replace',id,own.proof);a.equal(await call('preview',id),'missing');
   await context.close();call=await boot();
   a.equal(await call('apply',id),'denied');a.equal((await call('read',id)).receipt,null);
   a.equal(await call('preview',id),'missing');a.equal(await call('apply',id),'repaired');
   a.equal(await call('apply',id),'denied');await context.close();
   call=await boot();
   a.deepEqual(await call('read',id),own);a.deepEqual(await call('read',other),foreign);
   for(const k of [id,other])a.equal(await call('preview',k),'already');
   a.deepEqual(errors,[]);
   console.log(JSON.stringify({first:id,second:other,pids,writes:[own.writes,foreign.writes],
     foreignProof:'blocked',wrongDigestOnly:'blocked',oldApproval:'denied',allContents:'preserved'}));
 }finally{if(context)await context.close();fs.rmSync(dir,{recursive:true,force:true,maxRetries:4})}
}
(async()=>{await trial('A','B');await trial('B','A')})().catch(e=>{console.error(e);process.exitCode=1});
