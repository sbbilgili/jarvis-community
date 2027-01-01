'use strict';
// Only a fresh temporary profile. Never connect to another browser.
const {chromium}=require('playwright-core');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),a=require('node:assert/strict');
const damaged=process.argv[2]==='creation-damage';
const resultCrash=process.argv[2]==='verify-result-crash';
const closeVerify=process.argv[2]==='verify-close';
const pairCheck=closeVerify||process.argv[2]==='verify-create';
const origin='http://127.0.0.1:48321';
const read=n=>fs.readFileSync(path.join(__dirname,'../web',n),'utf8');
let panel=read('index.html')
 .replace(/<script src="([\w.-]+\.js)"><\/script>/g,(_,n)=>'<script>'+read(n).replace(/<\/script/gi,'<\\/script')+'</script>')
 .replace('<link rel="stylesheet" href="app.css">',()=>'<style>'+read('app.css')+'</style>');
if(resultCrash){
  // Only the intercepted test document gets a breakpoint before any result DOM update.
  const marker='function saveStatus(status){';
  a.equal(panel.split(marker).length,2);
  panel=panel.replace(marker,marker+"if(status==='verified')debugger;");
}
const key='jarvis.community.v1.tasks',receipt='jarvis.community.v1.reminder.receipts';
const initial=JSON.stringify({revision:1,nextId:5,tasks:[],reminders:
 ['OLD','CANCEL','SYNC','NEXT'].map((s,i)=>({id:i+1,title:'TEST '+s,at:[2000,8000,12000,22000][i]}))});
const done=[[1,2000],[3,12000]],old=done.slice(0,1);
async function run(lang,target,simulatedPanel,cut=null){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'jarvis259-')),errors=[],pids=[];
 const noLocks=!!cut||process.argv[2]==='race-idb';
 let ctx,control;
 async function boot(time){
  ctx=await chromium.launchPersistentContext(dir,{executablePath:process.env.CHROME_PATH,
   offline:true,serviceWorkers:'block',reducedMotion:'reduce',viewport:{width:lang==='tr'?360:1280,height:860},
   timeout:240000,args:['--disable-software-rasterizer','--disable-background-networking','--disable-sync','--disable-gpu','--no-zygote','--js-flags=--jitless']});
  if(noLocks)await ctx.addInitScript(()=>Object.defineProperty(navigator,'locks',{value:undefined}));
  control=await ctx.browser().newBrowserCDPSession();
  const pid=(await control.send('SystemInfo.getProcessInfo')).processInfo.find(x=>x.type==='browser').id;
  a.ok(!pids.includes(pid));pids.push(pid);
  await ctx.route('**/*',r=>{
   const req=r.request(),url=new URL(req.url());
   if(req.method()!=='GET'||url.origin!==origin){errors.push('external request');return r.abort()}
   if(url.pathname==='/api/status')return r.fulfill({json:{ai:false}});
   return r.fulfill({contentType:'text/html; charset=utf-8',body:url.pathname==='/'?panel:'<!doctype html><title>Probe</title>'});
  });
  const p=ctx.pages()[0]||await ctx.newPage();
  p.setDefaultTimeout(240000);
  p.on('pageerror',e=>errors.push(e.message));
  const init=pairCheck?ctx:p;await init.addInitScript(simulatedPanel);
  await init.addInitScript(({time,receipt,recreate})=>{
    if(location.pathname!=='/')return;
    sample.time=time;sample.writes={local:0,idb:0};sample.events=[];
    const set=Storage.prototype.setItem,put=IDBObjectStore.prototype.put;
    Storage.prototype.setItem=function beforeLocal(k,v){
      if(this===localStorage&&k===receipt){
        if(sample.cut==='local')debugger;
        if(sample.full==='local')throw new DOMException('test quota','QuotaExceededError');
        sample.writes.local++;
      }
      return set.call(this,k,v);
    };
    IDBObjectStore.prototype.put=function(...args){
      const req=put.apply(this,args);
      if(this.name==='gate'){
        sample.writes.idb++;
        req.addEventListener('success',function beforeCommit(){
          if(sample.cut==='idb')debugger;
          if(sample.full==='idb')req.transaction.abort();
        });
      }
      return req;
    };
    new MutationObserver(rs=>{
      for(const r of rs)for(const n of r.addedNodes){
        if(recreate){
          if(r.target.id==='headline'&&/^(Reminder due|Hat.rlatma zaman.)$/.test(n.textContent))
            sample.events.push(document.querySelector('#info').textContent);
        }else if(r.target.id==='info'&&n.textContent.includes('TEST '))sample.events.push(n.textContent);
      }
    }).observe(document,{childList:true,subtree:true});
  },{time,receipt,recreate:(resultCrash||pairCheck||process.argv[2]==='recreate-crash')});
  await p.goto(origin+'/probe',{waitUntil:'domcontentloaded'});
  a.equal(await p.evaluate(()=>navigator.onLine),false);
  console.log("BOOT",lang,target,time);
  return p;
 }
 const stores=p=>p.evaluate(receipt=>new Promise((resolve,reject)=>{
  const req=indexedDB.open('jarvis.reminders.selection',1);
  req.onerror=()=>reject(req.error);
  req.onsuccess=()=>{
    const db=req.result,read=db.transaction('gate').objectStore('gate').get('personal.main');
    read.onerror=()=>reject(read.error);
    read.onsuccess=()=>resolve({local:JSON.parse(localStorage.getItem(receipt)),idb:read.result});
    db.close();
  };
 }),receipt);
 const settle=p=>p.waitForFunction(()=>document.querySelector('#reminders')?.getAttribute('aria-busy')!=='true',undefined,{polling:50});
 async function show(p){
  await p.goto(origin+'/',{waitUntil:'domcontentloaded'});await settle(p);
  a.equal(await p.evaluate(()=>document.documentElement.lang),lang);
 }
 async function tick(p,t,full=null){
  await p.evaluate(([t,f])=>{sample.full=f;sample.time=t;sample.tick()},[t,full]);await settle(p);
 }
 const events=p=>p.evaluate(()=>sample.events);
 try{
  let p=await boot(1000);
  if(damaged){
    const state={revision:3,nextId:4,tasks:[{id:2,title:'Fixture',done:false}],
      reminders:[{id:3,title:'TEST ONE',at:22000}]};
    await p.evaluate(([k,s,l])=>{localStorage.setItem(k,JSON.stringify(s));localStorage.setItem('jarvis.community.lang',l)},[key,state,lang]);
    const digest=require('node:crypto').createHash('sha256').update(JSON.stringify(state)).digest('hex');
    const fixture={pending:false,revision:2,from:'a'.repeat(64),to:'b'.repeat(64)};
    for(const entry of [{...fixture,to:'bad'},null,{...fixture,revision:3,from:digest,to:digest},fixture]){
      await p.evaluate(value=>new Promise((resolve,reject)=>{
        const open=indexedDB.open('jarvis.reminders.selection',1);
        open.onupgradeneeded=()=>open.result.createObjectStore('gate');
        open.onerror=()=>reject(open.error);
        open.onsuccess=()=>{
          const db=open.result,tx=db.transaction('gate','readwrite');
          tx.objectStore('gate').put(value,'creation:personal.main');
          tx.oncomplete=()=>resolve();tx.onabort=()=>reject(tx.error);db.close();
        };
      }),entry);
      await show(p);
      a.equal(await p.isVisible('#verifyCreation'),entry!==fixture);
      if(entry!==fixture){
        await p.click('#verifyCreation');
        await p.waitForFunction(()=>document.querySelector('#saveCheck').dataset.result==='uncertain',undefined,{polling:50});
      }
      a.deepEqual(await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key),state);
      a.deepEqual(await events(p),[]);
    }
    a.deepEqual(errors,[]);
    console.log('PASS damage',lang,'invalid=3 valid=1 unchanged=1');
    return;
  }
  if((resultCrash||pairCheck||process.argv[2]==='recreate-crash')){
    const title='TEST ONE';
    const seed={revision:1,nextId:3,tasks:[{id:2,title:'Fixture',done:false}],
      reminders:[{id:1,title,at:5000}]};
    const deleted={...seed,revision:2,reminders:[]};
    const saved={...deleted,revision:3,nextId:4,reminders:[{id:3,title,at:22000}]};
    const state=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
    const preview=async seconds=>{
      await p.fill('#text',lang==='tr'?seconds+' saniye sonra '+title:'Remind me in '+seconds+' seconds to '+title);
      await p.press('#text','Enter');
      a.ok(await p.isVisible('#draft'));a.deepEqual(await state(),deleted);
    };
    await p.evaluate(([k,s,l])=>{localStorage.setItem(k,JSON.stringify(s));localStorage.setItem('jarvis.community.lang',l)},[key,seed,lang]);
    await ctx.close();ctx=null;p=await boot(1000);await show(p);
    await p.click('#reminder-1-dismiss');
    await p.evaluate(()=>{sample.remove=document.querySelector('#confirm').onclick;sample.remove()});
    await p.waitForFunction(()=>document.querySelector('#reminders').getAttribute('data-dismiss-pending')==='false',undefined,{polling:50});
    a.deepEqual(await state(),deleted);
    await preview(21);
    await p.evaluate(()=>{sample.remove();sample.cancelled=document.querySelector('#confirm').onclick;document.querySelector('#cancel').click()});
    await preview(21);
    await p.evaluate(()=>sample.cancelled());
    a.deepEqual(await state(),deleted);
    const uncertain=lang==='tr'?'Kalıcı kayıt belirsiz.':'Save uncertain.';
    const success=lang==='tr'?'Kaydedildi ve doğrulandı':'Saved and verified';
    if(['localfull','abort'].includes(target)){
      await p.evaluate(([key,target,success])=>{
        sample.early=false;
        new MutationObserver(rows=>{
          for(const row of rows)for(const n of row.addedNodes)if(n.textContent===success)sample.early=true;
        }).observe(document.querySelector('#headline'),{childList:true});
        const set=Storage.prototype.setItem,put=IDBObjectStore.prototype.put;
        Storage.prototype.setItem=function(k,v){
          if(k===key&&target==='localfull')throw new DOMException('full','QuotaExceededError');
          return set.call(this,k,v);
        };
        IDBObjectStore.prototype.put=function(v,k){
          const req=put.call(this,v,k);
          if(k==='creation:personal.main'&&!v.pending)req.onsuccess=()=>{
            sample.aborted=true;req.transaction.abort();
          };
          return req;
        };
        const approve=document.querySelector('#confirm').onclick;
        approve();approve();
      },[key,target,success]);
      await p.waitForFunction(u=>document.querySelector('#saveCheck').textContent.startsWith(u),uncertain,{polling:50});
      a.equal(await p.evaluate(()=>sample.early),false);
      a.equal(await p.evaluate(()=>!!sample.aborted),target==='abort');
      a.deepEqual(await state(),target==='abort'?saved:deleted);
      await ctx.close();ctx=null;
    }else{
    const session=await ctx.newCDPSession(p);
    await session.send('Debugger.enable');
    const paused=new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>reject(Error('missing write breakpoint')),90000);
      session.once('Debugger.paused',e=>{clearTimeout(timer);resolve(e.callFrames[0].functionName)});
    });
    await p.evaluate(([k,v,mode])=>{
      const set=Storage.prototype.setItem;
      Storage.prototype.setItem=function recreateWrite(name,value){
        if(this!==localStorage||name!==k||value!==JSON.stringify(v))return set.call(this,name,value);
        if(mode==='before')debugger;
        const result=set.call(this,name,value);
        if(mode!=='before'&&localStorage.getItem(k)===value)debugger;
        return result;
      };
      setTimeout(()=>document.querySelector('#confirm').click(),0);
    },[key,saved,target]);
    a.equal(await paused,'recreateWrite');
    if(target==='flush')await new Promise(resolve=>setTimeout(resolve,8500));
    const browser=ctx.browser(),exit=new Promise(resolve=>browser.once('disconnected',resolve));
    control.send('Browser.crash').catch(()=>{});await exit;ctx=null;
    }
    p=await boot(6000);
    const disk=await state();
    a.ok([seed,deleted,saved].some(v=>JSON.stringify(v)===JSON.stringify(disk)));
    await show(p);
    a.deepEqual(await events(p),[]);
    a.ok((await p.textContent('#saveCheck')).startsWith(uncertain));
    const current=await state(),retry=current.revision!==3;
    const receiptState=()=>p.evaluate(()=>new Promise((resolve,reject)=>{
      const open=indexedDB.open('jarvis.reminders.selection',1);
      open.onerror=()=>reject(open.error);
      open.onsuccess=()=>{
        const db=open.result,tx=db.transaction('gate');
        const req=tx.objectStore('gate').get('creation:personal.main');
        tx.oncomplete=()=>resolve(req.result);
        tx.onabort=()=>reject(tx.error);
        db.close();
      };
    }));
    const monitor=()=>{
      window.replays={list:0,receipt:0};
      const put=IDBObjectStore.prototype.put,set=Storage.prototype.setItem;
      Storage.prototype.setItem=function(k,v){
        if(k==='jarvis.community.v1.tasks')replays.list++;
        return set.call(this,k,v);
      };
      IDBObjectStore.prototype.put=function(v,k){
        if(k==='creation:personal.main')replays.receipt++;
        return put.apply(this,arguments);
      };
    };
    let expectedReceipt;
    async function checkRestart(){
      a.deepEqual(await receiptState(),expectedReceipt);
      a.deepEqual(await state(),saved);
      a.deepEqual(await p.evaluate(()=>window.replays),{list:0,receipt:0});
      a.equal(await p.isVisible('#saveCheck'),false);
      a.equal(await p.isVisible('#verifyCreation'),false);
      a.equal(await p.locator('#reminder-3-dismiss').count(),1);
    }
    if(resultCrash){
      a.deepEqual(current,saved);
      const pending=await receiptState();
      a.equal(pending.pending,true);
      expectedReceipt={...pending,pending:false};
      await p.evaluate(monitor);
      const debug=await ctx.newCDPSession(p);
      await debug.send('Debugger.enable');
      const pause=new Promise((resolve,reject)=>{
        const timer=setTimeout(()=>reject(Error('missing result breakpoint')),90000);
        debug.once('Debugger.paused',e=>{clearTimeout(timer);resolve(e.callFrames[0])});
      });
      await p.evaluate(()=>{setTimeout(()=>document.querySelector('#verifyCreation').click(),0)});
      const frame=await pause;
      a.equal(frame.functionName,'saveStatus');
      const check=await debug.send('Debugger.evaluateOnCallFrame',{
        callFrameId:frame.callFrameId,returnByValue:true,
        expression:"[status,document.querySelector('#saveCheck').dataset.result,window.replays]"
      });
      a.deepEqual(check.result.value,['verified','pending',{list:0,receipt:1}]);
      console.log('CUT',lang,'verified=1 visible=pending writes=0 receipt=1');
      const browser=ctx.browser(),exit=new Promise(resolve=>browser.once('disconnected',resolve));
      control.send('Browser.crash').catch(()=>{});await exit;ctx=null;
      p=await boot(7000);await p.addInitScript(monitor);await show(p);
      await checkRestart();a.deepEqual(await events(p),[]);
    }
    let pages;
    if(pairCheck){
      a.equal(retry,target==='localfull');
      const other=await ctx.newPage();
      other.on('pageerror',e=>errors.push(e.message));
      await show(other);
      pages=[p,other];
      const both=fn=>Promise.all(pages.map(fn));
      await both(tab=>tab.evaluate(key=>{
        sample.count={writes:0,receipts:0};
        const put=IDBObjectStore.prototype.put,set=Storage.prototype.setItem;
        Storage.prototype.setItem=function(k,v){
          if(k===key)sample.count.writes++;
          return set.call(this,k,v);
        };
        IDBObjectStore.prototype.put=function(v,k){
          if(k==='creation:personal.main'&&!v.pending)sample.count.receipts++;
          return put.apply(this,arguments);
        };
        // Pause both verification digests so both checks are in flight.
        const digest=crypto.subtle.digest.bind(crypto.subtle);
        crypto.subtle.digest=(...args)=>new Promise(resolve=>{
          sample.release=()=>{crypto.subtle.digest=digest;resolve(digest(...args))};
        });
        document.querySelector('#verifyCreation').click();
      },key));
      await both(tab=>tab.waitForFunction(()=>!!sample.release,undefined,{polling:50}));
      if(closeVerify){
        // Hold the first transaction before the application sees its read.
        // Closing the page releases the gate without a manual abort.
        await both(tab=>tab.evaluate(first=>{
          const get=IDBObjectStore.prototype.get;
          IDBObjectStore.prototype.get=function(k){
            const req=get.call(this,k);
            if(k==='creation:personal.main'&&this.transaction.mode==='readwrite'){
              sample.queued=true;
              if(first)req.addEventListener('success',event=>{
                event.stopImmediatePropagation();
                sample.holding=true;
                const hold=()=>{get.call(this,k).onsuccess=hold};
                hold();
              });
              else req.addEventListener('success',()=>sample.acquired=true);
            }
            return req;
          };
        },tab===p));
        await p.evaluate(()=>sample.release());
        await p.waitForFunction(()=>sample.holding,undefined,{polling:50});
        await other.evaluate(()=>sample.release());
        await other.waitForFunction(()=>sample.queued,undefined,{polling:50});
        a.equal(await other.evaluate(()=>!!sample.acquired),false);
        for(const tab of pages){
          a.deepEqual(await tab.evaluate(()=>sample.count),{writes:0,receipts:0});
          a.equal(await tab.getAttribute('#saveCheck','data-result'),'pending');
        }
        await p.close();
        a.ok(p.isClosed());a.equal(ctx.pages().length,1);
        p=other;pages=[other];
        await p.waitForFunction(()=>sample.acquired,undefined,{polling:50});
        console.log('HANDOFF',lang,target,'held=1 queued=1 closed=1 acquired=1');
      }else await both(tab=>tab.evaluate(()=>sample.release()));
      await both(tab=>tab.waitForFunction(r=>document.querySelector('#saveCheck').dataset.result===r,
        retry?'missing':'verified',{polling:50}));
      await both(tab=>tab.evaluate(()=>document.querySelector('#confirm').click()));
      const counts=await both(tab=>tab.evaluate(()=>sample.count));
      a.equal(counts.reduce((n,c)=>n+c.writes,0),0);
      a.equal(counts.reduce((n,c)=>n+c.receipts,0),retry?0:1);
      a.deepEqual(await state(),current);
      console.log('CHECK',lang,target,'workspace=0 receipts='+Number(!retry));
    }
    if(target==='before')a.ok(retry);
    if(target==='flush')a.ok(!retry);
    a.deepEqual(current,retry?deleted:saved);
    a.equal(await p.locator('#reminder-1-dismiss').count(),0);
    a.equal(await p.isVisible('#draft'),false);
    await p.evaluate(()=>document.querySelector('#confirm').click());
    a.deepEqual(await state(),current);
    if(retry){
      await preview(16);
      await p.evaluate(success=>{
        new MutationObserver(rows=>{
          for(const row of rows)for(const n of row.addedNodes)
            if(n.textContent===success)sample.success=true;
        }).observe(document.querySelector('#headline'),{childList:true});
        const put=IDBObjectStore.prototype.put;
        IDBObjectStore.prototype.put=function(v,k){
          const req=put.call(this,v,k);
          if(k==='creation:personal.main'&&!v.pending)req.onsuccess=()=>{
            sample.beforeCommit=document.querySelector('#headline').textContent;
            sample.busy=!document.querySelector('#saveCheck').hidden;
          };
          return req;
        };
        const confirm=document.querySelector('#confirm').onclick;confirm();confirm();
      },success);
      await p.waitForFunction(()=>sample.success,undefined,{polling:50,timeout:20000}).catch(async e=>{
        console.log(await p.evaluate(()=>[sample.beforeCommit,sample.busy,document.querySelector('#headline').textContent,document.querySelector('#saveCheck').textContent]));
        throw e;
      });
      a.ok(await p.evaluate(()=>sample.busy));
      a.notEqual(await p.evaluate(()=>sample.beforeCommit),success);
    }
    a.deepEqual(await state(),saved);
    a.equal(await p.locator('#reminder-3-dismiss').count(),1);
    if(pairCheck){
      const counts=await Promise.all(pages.map(tab=>tab.evaluate(()=>sample.count)));
      a.equal(counts.reduce((n,c)=>n+c.writes,0),Number(retry));
      if(closeVerify)console.log('WRITES',lang,target,Number(retry));
      for(const time of [21999,22000,22000,23000]){
        await Promise.all(pages.map(tab=>tick(tab,time)));
        a.deepEqual((await Promise.all(pages.map(events))).flat(),time<22000?[]:[title]);
      }
    }else{
    await tick(p,21999);a.deepEqual(await events(p),[]);
    for(const t of [22000,22000,23000]){
      await tick(p,t);a.deepEqual(await events(p),[title]);
    }
    }
    const delivered={local:[[3,22000]],idb:[[3,22000]]};
    a.deepEqual(await stores(p),delivered);
    if(resultCrash)await checkRestart();
    await ctx.close();ctx=null;p=await boot(24000);
    if(resultCrash)await p.addInitScript(monitor);
    await show(p);await tick(p,25000);
    if(resultCrash)await checkRestart();
    a.deepEqual(await state(),saved);a.deepEqual(await events(p),[]);
    a.deepEqual(await stores(p),delivered);a.deepEqual(errors,[]);
    console.log(resultCrash?'PASS verify-result-crash':closeVerify?'PASS verify-close':pairCheck?'PASS verify-create':'PASS recreate',lang,target,'disk='+disk.revision,'freshApproval='+retry,'old=0 new=1 replay=0');
    return;
  }
  const replaceRace=process.argv[2]==='recovery-replace';
  const editRace=replaceRace||process.argv[2]==='recovery-edit';
  const handoff=process.argv[2]==='recovery-close'?(process.env.JARVIS_FLUSH_TEST==='1'||process.env.JARVIS_CLOSE_FINISH==='1'?'finish':'before'):null;
  if(editRace||handoff||['decision-crash','double-crash','pair-recovery'].includes(process.argv[2])){
    const seed={revision:1,nextId:3,tasks:[{id:2,title:'Fixture',done:false}],
      reminders:[{id:1,title:'TEST ONE',at:5000}]};
    const expected={...seed,revision:2,reminders:target==='dismiss'?[]:[{...seed.reminders[0],at:15000}]};
    const state=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
    const decision=()=>p.evaluate(()=>new Promise((resolve,reject)=>{
      const open=indexedDB.open('jarvis.reminders.selection',1);
      open.onerror=()=>reject(open.error);
      open.onsuccess=()=>{
        const db=open.result,r=db.transaction('gate').objectStore('gate').get('dismiss:personal.main');
        r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);db.close();
      };
    }));
    await p.evaluate(([k,s,l])=>{localStorage.setItem(k,JSON.stringify(s));localStorage.setItem('jarvis.community.lang',l)},[key,seed,lang]);
    await ctx.close();ctx=null;p=await boot(1000);
    a.deepEqual(await state(),seed);await show(p);
    await p.evaluate(action=>{
      const choose=document.querySelector('#reminder-1-'+action);
      choose.click();sample.old=document.querySelector('#confirm').onclick;
      document.querySelector('#cancel').click();choose.click();sample.old();
    },target);
    a.deepEqual(await state(),seed);
    const session=await ctx.newCDPSession(p);
    await session.send('Debugger.enable');
    const pause=new Promise((resolve,reject)=>{
      const timeout=setTimeout(()=>reject(Error('missing decision breakpoint')),60000);
      session.once('Debugger.paused',e=>{clearTimeout(timeout);resolve(e.callFrames[0].functionName)});
    });
    await p.evaluate(([k,want])=>{
      const put=IDBObjectStore.prototype.put;
      IDBObjectStore.prototype.put=function(value,name){
        const r=put.call(this,value,name);
        if(name==='dismiss:personal.main'&&value.pending===false)
          r.addEventListener('success',function beforeFinish(){
            if(localStorage.getItem(k)===JSON.stringify(want))debugger;
          });
        return r;
      };
      document.querySelector('#confirm').click();
    },[key,expected]);
    a.equal(await pause,'beforeFinish');
    if(process.env.JARVIS_FLUSH_TEST==='1')await new Promise(resolve=>setTimeout(resolve,8500));
    const browser=ctx.browser(),exit=new Promise(resolve=>browser.once('disconnected',resolve));
    control.send('Browser.crash').catch(()=>{});await exit;ctx=null;
    p=await boot(6000);
    // Pin the pre-repair image regardless of OS flush timing.
    if(editRace)await p.evaluate(([k,s])=>localStorage.setItem(k,JSON.stringify(s)),[key,seed]);
    const disk=await state(),pending=await decision();
    a.ok([seed,expected].some(s=>JSON.stringify(s)===JSON.stringify(disk)));
    a.equal(pending.pending,true);a.equal(pending.id,1);
    a.equal(pending.nextAt,target==='dismiss'?undefined:15000);
    if(editRace||handoff||process.argv[2]==='pair-recovery'){
      const q=await ctx.newPage();
      q.on('pageerror',e=>errors.push(e.message));
      await q.addInitScript(simulatedPanel);
      const tabs=[p,q];
      const both=fn=>Promise.all(tabs.map(fn));
      const allEvents=async()=> (await both(events)).flat();
      await both(tab=>tab.addInitScript(k=>{
        sample.time=6000;sample.delay=true;sample.events=[];
        sample.saved=0;sample.finished=0;
        const digest=crypto.subtle.digest.bind(crypto.subtle);
        crypto.subtle.digest=async(...args)=>{
          // Both tabs must read the unfinished record before either proceeds.
          if(!sample.waiting)await new Promise(resolve=>{
            sample.waiting=true;sample.resume=resolve;
          });
          return digest(...args);
        };
        const set=Storage.prototype.setItem,put=IDBObjectStore.prototype.put;
        Storage.prototype.setItem=function(name,value){
          const result=set.call(this,name,value);
          if(name===k)sample.saved++;
          return result;
        };
        IDBObjectStore.prototype.put=function(v,name){
          const r=put.call(this,v,name);
          if(name==='dismiss:personal.main'&&v.pending===false)
            r.transaction.addEventListener('complete',()=>sample.finished++);
          return r;
        };
      },key));
      await q.addInitScript(()=>{
        new MutationObserver(rs=>{
          for(const r of rs)if(r.target.id==='info')for(const n of r.addedNodes)
            if(n.textContent.includes('TEST '))sample.events.push(n.textContent);
        }).observe(document,{childList:true,subtree:true});
      });
      await both(tab=>tab.goto(origin+'/',{waitUntil:'domcontentloaded'}));
      await both(tab=>tab.waitForFunction(()=>sample.waiting,undefined,{timeout:60000}));
      for(const tab of tabs){
        a.deepEqual(await tab.evaluate(k=>JSON.parse(localStorage.getItem(k)),key),disk);
      }
      if(editRace){
        const editor=process.env.JARVIS_EDIT_SECOND==='1'?q:p;
        const title=replaceRace?seed.reminders[0].title:lang==='tr'?'TEST GÜNCEL':'TEST UPDATED';
        const edited=replaceRace
          ?{...seed,revision:3,nextId:4,reminders:[{id:3,title,at:22000}]}
          :{...seed,revision:2,reminders:[{id:1,title,at:22000}]};
        if(replaceRace){
          // Use the panel's real command reducer while startup holds the UI.
          const removed=await editor.evaluate(k=>{
            const c=JarvisCommands,s=JSON.parse(localStorage.getItem(k));
            sample.obsolete=c.preview(s,{kind:'dismiss',id:1});
            const out=c.apply(s,sample.obsolete);
            localStorage.setItem(k,JSON.stringify(out.state));
            return out.state;
          },key);
          a.deepEqual(removed,{...seed,revision:2,reminders:[]});
          await both(tab=>tab.waitForFunction(([k,v])=>localStorage.getItem(k)===v,[key,JSON.stringify(removed)]));
          const codes=await editor.evaluate(([k,title])=>{
            const c=JarvisCommands,s=JSON.parse(localStorage.getItem(k));
            const draft=c.preview(s,{kind:'remind',title,seconds:16});
            const out=c.apply(s,draft,Date.now());
            localStorage.setItem(k,JSON.stringify(out.state));
            return [sample.obsolete,draft].map(d=>c.apply(out.state,d).code);
          },[key,title]);
          a.deepEqual(codes,['stale','stale']);
        }else await editor.evaluate(([k,v])=>localStorage.setItem(k,JSON.stringify(v)),[key,edited]);
        await both(tab=>tab.waitForFunction(([k,v])=>localStorage.getItem(k)===v,[key,JSON.stringify(edited)]));
        await both(tab=>tab.evaluate(()=>sample.resume()));
        await both(settle);
        const retired={...pending,pending:false,superseded:true};
        a.deepEqual(await decision(),retired);
        for(const tab of tabs){
          a.equal(await tab.evaluate(()=>document.documentElement.lang),lang);
          a.equal(await tab.locator('#draft').isVisible(),false);
          a.ok((await tab.locator('#reminders').textContent()).includes(title));
          await tab.evaluate(()=>{document.querySelector('#confirm').click();document.querySelector('#confirm').click()});
          a.deepEqual(await tab.evaluate(k=>JSON.parse(localStorage.getItem(k)),key),edited);
          if(replaceRace){
            a.equal(await tab.locator('#reminder-1-dismiss').count(),0);
            a.equal(await tab.locator('#reminder-3-dismiss').count(),1);
          }
          a.equal(await tab.evaluate(()=>sample.saved),tab===editor?(replaceRace?2:1):0);
        }
        a.equal((await both(tab=>tab.evaluate(()=>sample.finished))).reduce((x,y)=>x+y),1);
        for(const t of [14999,15000,21999,22000,22000,23000]){
          await both(tab=>tick(tab,t));
          a.deepEqual(await allEvents(),t<22000?[]:[title]);
        }
        if(replaceRace)a.deepEqual(await stores(p),{local:[[3,22000]],idb:[[3,22000]]});
        await ctx.close();ctx=null;p=await boot(24000);await show(p);await tick(p,25000);
        a.deepEqual(await state(),edited);a.deepEqual(await events(p),[]);
        a.deepEqual(await decision(),retired);a.deepEqual(errors,[]);
        if(replaceRace)a.deepEqual(await stores(p),{local:[[3,22000]],idb:[[3,22000]]});
        console.log(replaceRace?'PASS replace':'PASS edit',lang,target,'editor='+(editor===q?2:1),
          replaceRace?'writes=2 removed=1 created=3 staleRejected=2':'writes=1','retired=1 old=0 new=1 replay=0');
        return;
      }
      let ownerCounts=null;
      if(handoff){
        // Both tabs already verified the pending record's identity. Hold the
        // owner's write transaction until the survivor has queued its own.
        await p.evaluate(stage=>{
          const proto=IDBObjectStore.prototype,get=proto.get,put=proto.put;
          function hold(store){
            sample.held=true;
            const loop=()=>{get.call(store,'hold').onsuccess=loop};
            loop();
          }
          proto.get=function(k){
            const r=get.call(this,k);
            if(stage==='before'&&k==='dismiss:personal.main'&&this.transaction.mode==='readwrite')
              r.addEventListener('success',e=>{e.stopImmediatePropagation();hold(this)});
            return r;
          };
          proto.put=function(v,k){
            const r=put.call(this,v,k);
            if(stage==='finish'&&k==='dismiss:personal.main'&&v.pending===false)
              r.addEventListener('success',()=>hold(this));
            return r;
          };
          sample.resume();
        },handoff);
        await p.waitForFunction(()=>sample.held);
        await q.evaluate(()=>{
          const get=IDBObjectStore.prototype.get;
          IDBObjectStore.prototype.get=function(k){
            const r=get.call(this,k);
            if(k==='dismiss:personal.main'&&this.transaction.mode==='readwrite'){
              sample.queued=true;r.addEventListener('success',()=>sample.started=true);
            }
            return r;
          };
          sample.resume();
        });
        await q.waitForFunction(()=>sample.queued);
        a.equal(await q.evaluate(()=>!!sample.started),false);
        ownerCounts=await p.evaluate(()=>[sample.saved,sample.finished]);
        a.deepEqual(ownerCounts,[handoff==='finish'&&disk.revision===1?1:0,0]);
        a.deepEqual(await allEvents(),[]);
        await p.close();a.ok(p.isClosed());tabs.shift();p=q;
        await q.waitForFunction(()=>sample.started);
      }else await both(tab=>tab.evaluate(()=>sample.resume()));

      await both(settle);
      for(const tab of tabs)a.equal(await tab.evaluate(()=>document.documentElement.lang),lang);
      a.deepEqual(await decision(),{...pending,pending:false});
      await both(tab=>tab.evaluate(()=>{
        if(!document.querySelector('#draft').hidden)throw Error('stale review');
        document.querySelector('#confirm').click();
      }));
      const totals=await both(tab=>tab.evaluate(()=>[sample.saved,sample.finished]));
      if(ownerCounts)totals.unshift(ownerCounts);
      const writes=totals[0][0]+totals[1][0];
      a.equal(writes,disk.revision===1?1:0);
      a.equal(totals[0][1]+totals[1][1],1);
      for(const tab of tabs){
        a.deepEqual(await tab.evaluate(k=>JSON.parse(localStorage.getItem(k)),key),expected);
        a.equal(await tab.locator('#reminder-1-dismiss').count(),expected.reminders.length);
      }
      await both(tab=>tick(tab,14999));a.deepEqual(await allEvents(),[]);
      const want=target==='dismiss'?[]:['TEST ONE'];
      for(const time of [15000,15000,16000]){
        await both(tab=>tick(tab,time));
        a.deepEqual(await allEvents(),want);
      }
      await ctx.close();ctx=null;p=await boot(18000);await show(p);await tick(p,19000);
      a.deepEqual(await state(),expected);a.deepEqual(await events(p),[]);
      a.deepEqual(await decision(),{...pending,pending:false});a.deepEqual(errors,[]);
      console.log(handoff?'PASS handoff':'PASS pair',lang,target,handoff||'both','disk='+disk.revision,'writes='+writes,'finalized=1 stale=0 old=0 new='+want.length+' replay=0');
      return;
    }
    if(process.argv[2]==='double-crash'){
      const recovery=await ctx.newCDPSession(p);
      await recovery.send('Debugger.enable');
      const interrupted=new Promise((resolve,reject)=>{
        const timer=setTimeout(()=>reject(Error('recovery did not reach finalization')),90000);
        recovery.once('Debugger.paused',e=>{clearTimeout(timer);resolve(e.callFrames[0].functionName)});
      });
      await p.addInitScript(([key,expected])=>{
        const put=IDBObjectStore.prototype.put;
        IDBObjectStore.prototype.put=function(value,name){
          const req=put.call(this,value,name);
          if(name==='dismiss:personal.main'&&value.pending===false)
            req.addEventListener('success',function recoveryBeforeCommit(){
              if(localStorage.getItem(key)===JSON.stringify(expected)&&
                 document.querySelector('#draft').hidden&&sample.events.length===0)debugger;
            });
          return req;
        };
      },[key,expected]);
      await p.goto(origin+'/',{waitUntil:'commit'});
      a.equal(await interrupted,'recoveryBeforeCommit');
      const second=ctx.browser(),closed=new Promise(resolve=>second.once('disconnected',resolve));
      control.send('Browser.crash').catch(()=>{});await closed;ctx=null;
      p=await boot(8000);
      const again=await state();
      a.ok([seed,expected].some(s=>JSON.stringify(s)===JSON.stringify(again)));
      a.deepEqual(await decision(),pending);
      console.log('RECOVERY CUT',lang,target,'disk='+disk.revision+'->'+again.revision,'pending unchanged');
    }
    await show(p);
    a.deepEqual(await state(),expected);
    a.deepEqual(await decision(),{...pending,pending:false});
    a.equal(await p.locator('#draft').isVisible(),false);
    await p.evaluate(()=>document.querySelector('#confirm').click());
    a.deepEqual(await state(),expected);
    await tick(p,14999);a.deepEqual(await events(p),[]);
    await tick(p,15000);await tick(p,16000);
    a.deepEqual(await events(p),target==='dismiss'?[]:['TEST ONE']);
    await ctx.close();ctx=null;p=await boot(18000);await show(p);await tick(p,19000);
    a.deepEqual(await state(),expected);a.deepEqual(await events(p),[]);
    a.deepEqual(await decision(),{...pending,pending:false});a.deepEqual(errors,[]);
    console.log(process.argv[2]==='double-crash'?'PASS double':'PASS decision',lang,target,'diskRevision='+disk.revision,'pending=true finalized=true stale=0 old=0 new='+expected.reminders.length+' replay=0');
    return;
  }
  if(target==='dismiss'||target==='postpone'){
    const seed={revision:1,nextId:3,tasks:[{id:2,title:'Fixture',done:false}],
      reminders:[{id:1,title:'TEST ONE',at:5000}]};
    const winner=cut==='before'?(target==='dismiss'?'postpone':'dismiss'):target;
    const expected={...seed,revision:2,reminders:winner==='dismiss'?[]:[{...seed.reminders[0],at:15000}]};
    const state=page=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
    await p.evaluate(([k,s,l])=>{localStorage.setItem(k,JSON.stringify(s));localStorage.setItem('jarvis.community.lang',l)},[key,seed,lang]);
    const q=await ctx.newPage();
    q.on('pageerror',e=>errors.push(e.message));
    await q.addInitScript(simulatedPanel);
    await Promise.all([show(p),show(q)]);
    const tabs=[p,q];
    for(const [i,page] of tabs.entries()){
      await page.evaluate(k=>{
        sample.delay=true;sample.saves=0;
        const set=Storage.prototype.setItem;
        Storage.prototype.setItem=function(name,v){
          if(name===k)sample.saves++;
          return set.call(this,name,v);
        };
      },key);
      const action=i===0?target:target==='dismiss'?'postpone':'dismiss';
      await page.locator('#reminder-1-'+action).click();
      await page.evaluate(()=>{sample.old=document.querySelector('#confirm').onclick});
    }
    if(noLocks){
      // Hold the real IndexedDB store until both renderers queue a review.
      await p.evaluate(()=>new Promise((resolve,reject)=>{
        const open=indexedDB.open('jarvis.reminders.selection',1);
        open.onerror=()=>reject(open.error);
        open.onsuccess=()=>{
          const db=open.result,tx=db.transaction('gate','readwrite'),store=tx.objectStore('gate');
          const hold=()=>{if(!sample.release)store.get('hold').onsuccess=hold};
          hold();db.close();resolve();
        };
      }));
      for(const page of tabs){
        a.equal(await page.evaluate(()=>navigator.locks===undefined),true);
        await page.evaluate(cut=>{
          const get=IDBObjectStore.prototype.get;
          IDBObjectStore.prototype.get=function(k){
            const req=get.call(this,k);
            if(this.name==='gate'&&k==='dismiss:personal.main'&&this.transaction.mode==='readwrite'&&!sample.queued){
              sample.queued=true;
              if(cut){
                // Keep the first review transaction active across tab closure.
                // Before: suppress its callback. After: allow the verified write.
                req.addEventListener('success',event=>{
                  if(cut==='before')event.stopImmediatePropagation();
                  const hold=()=>{sample.held=true;get.call(this,'hold').onsuccess=hold};
                  hold();
                });
              }
              this.transaction.addEventListener('complete',()=>sample.finished=true);
            }
            return req;
          };
          document.querySelector('#confirm').click();
        },page===p?cut:null);
        await page.waitForFunction(()=>sample.queued);
        a.deepEqual(await state(page),seed);
      }
      for(const page of tabs)a.equal(await page.evaluate(()=>!!sample.finished),false);
      await p.evaluate(()=>sample.release=true);
      if(cut){
        await p.waitForFunction(()=>sample.held);
        a.equal(await p.evaluate(()=>sample.saves),cut==='before'?0:1);
        a.deepEqual(await state(p),cut==='before'?seed:expected);
        a.equal(await q.evaluate(()=>sample.saves),0);
        a.equal(await q.evaluate(()=>!!sample.finished),false);
        await p.close();
        a.ok(p.isClosed());
        tabs.shift();
      }
      await Promise.all(tabs.map(page=>page.waitForFunction(()=>sample.finished)));
    }else{
      // Hold the workspace lock until both confirmations are pending.
      await p.evaluate(k=>new Promise(resolve=>{
        navigator.locks.request(k,()=>new Promise(release=>{sample.release=release;resolve()}));
      }),key);
      for(const [i,page] of tabs.entries()){
        await page.locator('#confirm').click();
        await p.waitForFunction(async ([k,n])=>(await navigator.locks.query()).pending.filter(x=>x.name===k).length===n,[key,i+1],{timeout:10000});
        a.deepEqual(await state(page),seed);
      }
      await p.evaluate(k=>{sample.release();return navigator.locks.request(k,()=>{})},key);
    }
    if(cut!=='after')await tabs[0].waitForFunction(()=>document.querySelector('#reminders').getAttribute('data-dismiss-pending')==='false');
    for(const page of tabs){
      await page.evaluate(()=>{sample.old();sample.old()});
      a.deepEqual(await state(page),expected);
      a.equal(await page.evaluate(()=>sample.saves),cut?(cut==='before'?1:0):(page===p?1:0));
      a.equal(await page.locator('#reminder-1-dismiss').count(),expected.reminders.length);
    }
    await ctx.close();ctx=null;p=await boot(6000);await show(p);
    a.deepEqual(await state(p),expected);
    await tick(p,14999);a.deepEqual(await events(p),[]);
    await tick(p,15000);await tick(p,16000);
    a.deepEqual(await events(p),winner==='dismiss'?[]:['TEST ONE']);
    await ctx.close();ctx=null;p=await boot(18000);await show(p);await tick(p,19000);
    a.deepEqual(await state(p),expected);a.deepEqual(await events(p),[]);a.deepEqual(errors,[]);
    console.log('PASS race',lang,target,cut||'normal','winner='+winner,'locks='+!noLocks,'writes=1 stale=0 old=0 new='+expected.reminders.length+' replay=0');
    return;
  }
  if(target==='chain'){
    const seed=JSON.stringify({revision:1,nextId:5,tasks:[{id:4,title:'Fixture',done:false}],
      reminders:[5000,8000,12000].map((at,i)=>({id:i+1,title:'TEST '+(i+1),at}))});
    const expected={...JSON.parse(seed),revision:4,reminders:[{id:3,title:'TEST 3',at:22000}]};
    const state=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
    const restart=async time=>{await ctx.close();ctx=null;p=await boot(time)};
    await p.evaluate(([k,v,l])=>{localStorage.setItem(k,v);localStorage.setItem('jarvis.community.lang',l)},[key,seed,lang]);
    await restart(2000);await show(p);
    for(const [i,control] of ['1-dismiss','2-dismiss','3-postpone'].entries()){
      const before=await state();
      await p.locator('#reminder-'+control).click();
      a.deepEqual(await state(),before);
      if(i===2)a.ok((await p.locator('#info').textContent()).includes('TEST 3'));
      await p.locator('#confirm').click();
      await p.waitForFunction(([key,rev])=>JSON.parse(localStorage.getItem(key)).revision===rev,[key,i+2],{timeout:5000});
    }
    await p.waitForFunction(()=>document.querySelector('#reminders').getAttribute('data-dismiss-pending')==='false',undefined,{timeout:8000});
    a.deepEqual(await state(),expected);
    await restart(14000);a.deepEqual(await state(),expected);await show(p);
    a.deepEqual(await events(p),[]);a.deepEqual(await state(),expected);
    console.log('NORMAL',lang,'cancelled=0 old=0');
    // Recreate a stale local document without touching the committed IndexedDB journal.
    await p.evaluate(([k,v])=>localStorage.setItem(k,v),[key,seed]);
    await restart(15000);a.deepEqual(await state(),JSON.parse(seed));await show(p);
    a.deepEqual(await state(),expected);
    a.equal(await p.locator('#reminder-1-dismiss,#reminder-2-dismiss').count(),0);
    await tick(p,21999);a.deepEqual(await events(p),[]);
    await tick(p,22000);a.deepEqual(await events(p),['TEST 3']);
    await tick(p,22000);await tick(p,23000);a.deepEqual(await events(p),['TEST 3']);
    const delivered={local:[[3,22000]],idb:[[3,22000]]};
    a.deepEqual(await stores(p),delivered);
    await restart(24000);await show(p);await tick(p,25000);
    a.deepEqual(await state(),expected);a.deepEqual(await events(p),[]);
    a.deepEqual(await stores(p),delivered);a.deepEqual(errors,[]);
    console.log('PASS chain',lang,ctx.browser().version(),'processes='+pids.length,'cancelled=0 old=0 early=0 at22000=1 replay=0');
    return;
  }
  await p.evaluate(([k,v,l])=>{localStorage.setItem(k,v);localStorage.setItem('jarvis.community.lang',l)},[key,initial,lang]);
  await show(p);await tick(p,3000);
  a.deepEqual(await events(p),['TEST OLD']);
  // Establish a durable pre-cancellation profile before the interruption.
  await ctx.close();ctx=null;p=await boot(3100);
  a.equal(await p.evaluate(k=>localStorage.getItem(k),key),initial);
  await show(p);a.deepEqual(await events(p),[]);
  await p.evaluate(()=>{document.querySelector('#reminder-2-dismiss').click();document.querySelector('#confirm').click()});
  await p.waitForFunction(()=>document.querySelector('#reminders').getAttribute('data-dismiss-pending')==='false',undefined,{polling:50});
  const saved=await p.evaluate(k=>localStorage.getItem(k),key);
  a.deepEqual(JSON.parse(saved).reminders,JSON.parse(initial).reminders.filter(r=>r.id!==2));
  await p.evaluate(()=>sample.events=[]);
  await tick(p,13000,target);
  a.deepEqual(await events(p),['TEST SYNC']);
  const partial={local:done,idb:done,[target]:old};
  a.deepEqual(await stores(p),partial);
  // Allow browser disk flushes without advancing the synthetic reminder clock.
  await new Promise(resolve=>setTimeout(resolve,target==="idb"?6500:1500));
  console.log("PARTIAL",lang,target);
  const cdp=await ctx.newCDPSession(p);
  await cdp.send('Debugger.enable');
  let timer;
  const paused=new Promise((resolve,reject)=>{
    timer=setTimeout(()=>reject(Error('missing repair breakpoint')),90000);
    cdp.once('Debugger.paused',e=>{clearTimeout(timer);resolve(e.callFrames[0].functionName)});
  });
  await p.evaluate(target=>{sample.full=null;sample.cut=target;setTimeout(()=>window.dispatchEvent(new Event('focus')),0)},target);
  a.equal(await paused,target==='local'?'beforeLocal':'beforeCommit');
  console.log('PAUSED',lang,target,'old=1 cancelled=0 sync=1');
  const browser=ctx.browser(),exit=new Promise(resolve=>browser.once('disconnected',resolve));
  control.send('Browser.crash').catch(()=>{});
  await exit;
  ctx=null;
  p=await boot(15000);
  console.log('WORKSPACE',await p.evaluate(k=>JSON.parse(localStorage.getItem(k)).revision,key));
  const disk=await stores(p),other=target==='local'?'idb':'local';
  a.deepEqual(disk[other],done,'intact receipt store must survive restart');
  a.ok(disk[target]===null||JSON.stringify(disk[target])===JSON.stringify(old),'unexpected interrupted history');
  console.log('DISK',JSON.stringify(disk));
  await show(p);
  a.equal(await p.evaluate(k=>localStorage.getItem(k),key),saved);
  a.deepEqual(await stores(p),{local:done,idb:done});
  a.deepEqual(await p.evaluate(()=>sample.writes),{local:0,idb:0,[target]:1});
  a.deepEqual(await events(p),[]);
  await tick(p,21999);a.deepEqual(await events(p),[]);
  await tick(p,22000);await tick(p,23000);
  a.deepEqual(await events(p),['TEST NEXT']);
  const all=[...done,[4,22000]];
  a.deepEqual(await stores(p),{local:all,idb:all});
  await show(p);a.deepEqual(await events(p),[]);
  a.deepEqual(await p.evaluate(()=>sample.writes),{local:0,idb:0});
  await tick(p,23000);
  a.deepEqual(await events(p),[]);
  a.deepEqual(await stores(p),{local:all,idb:all});
  a.equal(await p.locator('#reminder-2-dismiss').count(),0);
  a.equal(await p.evaluate(k=>localStorage.getItem(k),key),saved);
  a.deepEqual(await p.evaluate(()=>sample.spoken),[]);
  a.deepEqual(errors,[]);
  console.log('PASS repair',lang,target,'browser='+ctx.browser().version(),'new-process=true missing=1 repaired=1 intact-writes=0 repeat=0 cancelled=0 next=1 reload=0');
 }finally{
  if(ctx)await ctx.close().catch(()=>{});
  fs.rmSync(dir,{recursive:true,force:true,maxRetries:4});
 }
}
(async()=>{
 const {simulatedPanel}=await import('./reminder-alerts.mjs');
 const only=process.argv[2];
 if(damaged){
   for(const lang of ['tr','en'])await run(lang,'damage',simulatedPanel);
   return;
 }
 if(resultCrash||pairCheck||only==='recreate-crash'){
   for(const t of resultCrash?['abort']:pairCheck?['localfull','abort']:['localfull','abort','before','after','flush'])for(const l of ['tr','en'])
     if(!process.argv[3]||process.argv.slice(3).includes(l+'-'+t))await run(l,t,simulatedPanel);
   return;
 }
 if(only==='recovery-replace'||only==='recovery-edit'||only==='recovery-close'||only==='pair-recovery'||only==='decision-crash'||only==='double-crash'){
   for(const l of ['tr','en'])for(const t of ['dismiss','postpone'])
     if(!process.argv[3]||process.argv.slice(3).includes(l+'-'+t))await run(l,t,simulatedPanel);
   return;
 }
 if(only==='race-close'){
   for(const cut of ['before','after'])for(const l of ['tr','en'])for(const t of ['dismiss','postpone'])
     if(!process.argv[3]||process.argv.slice(3).includes([cut,l,t].join('-')))await run(l,t,simulatedPanel,cut);
   return;
 }
 if(only==='race'||only==='race-idb'){for(const l of ['tr','en'])for(const t of ['dismiss','postpone'])await run(l,t,simulatedPanel);return}
 if(only==='chain'){for(const lang of ['tr','en'])await run(lang,'chain',simulatedPanel);return}
 if(only)a.match(only,/^(tr|en)-(local|idb)$/);
 for(const lang of ['tr','en'])for(const target of ['local','idb']){
  if(!only||only===lang+'-'+target)await run(lang,target,simulatedPanel);
 }
})().catch(e=>{console.error(e);process.exitCode=1});
