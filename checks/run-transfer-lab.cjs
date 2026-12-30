'use strict';
const a=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {chromium}=require('playwright-core');
const url=require('node:url').pathToFileURL(path.join(__dirname,'../dist/Jarvis-Community-v'+require('../package.json').version+'-Depo-Aktarimi.html')).href;
(async()=>{
 const cut=process.argv.includes('--cut'),renewing=cut||process.argv.includes('--renew'),editing=renewing||process.argv.includes('--edit'),quota=editing||process.argv.includes('--quota');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'jarvis227-')),ids=[],errors=[];
 let ctx;
 async function tab(width){
   const p=await ctx.newPage();p.setDefaultTimeout(90000);
   await p.setViewportSize({width,height:850});
   p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(r.url()!==url)errors.push('outside request')});
   await p.addInitScript(()=>{
     window.changes=0;window.markers=0;window.aborts=0;window.written=[];window.attempts=[];
     const put=IDBObjectStore.prototype.add;
     IDBObjectStore.prototype.add=function(value,key){
       if(String(key).startsWith('live'))window.changes++;
       if(key==='used'){
         this.transaction.addEventListener('complete',()=>window.markers++);
         this.transaction.addEventListener('abort',()=>window.aborts++);
       }
       return put.apply(this,arguments);
     };
   });
   await p.addInitScript(()=>{
     for(const method of ['add','put','delete','clear']){
       const original=IDBObjectStore.prototype[method];
       IDBObjectStore.prototype[method]=function(value,key){
         attempts.push([method,key]);
         this.transaction.addEventListener('complete',()=>written.push([method,key]));
         return original.apply(this,arguments);
       };
     }
   });
   await p.goto(url);await p.waitForFunction(()=>document.querySelector("#primary").textContent!=="—");
   a.equal(await p.evaluate(()=>navigator.onLine),false);
   return p;
 }
 async function boot(){
   if(ctx)await ctx.close();
   ctx=await chromium.launchPersistentContext(dir,{executablePath:process.env.CHROME_PATH,offline:true,serviceWorkers:'block',args:['--disable-background-networking','--disable-sync']});
   const c=await ctx.browser().newBrowserCDPSession();
   const pid=(await c.send('SystemInfo.getProcessInfo')).processInfo.find(x=>x.type==='browser').id;
   a.ok(!ids.includes(pid));ids.push(pid);
   return [await tab(360),await tab(1280)];
 }
 const read=(p,k)=>p.evaluate(k=>JarvisTransfer.access(k),k);
 const databases=p=>p.evaluate(async()=> (await indexedDB.databases()).map(d=>d.name));
 const writeCount=p=>p.evaluate(()=>changes);
 async function screen(p,row){
   await p.waitForSelector('#snapshot');
   for(const t of row.state.tasks){
     const q='[data-task="'+t.id+'"]';
     a.ok((await p.textContent('#tasks '+q)).includes(t.title));
     a.ok((await p.textContent('#notes '+q)).includes(t.note.text));
     a.equal(await p.getAttribute('#notes '+q,'data-note'),t.note.id);
     a.equal(await p.getAttribute('#reminders '+q,'data-reminder'),t.reminder.id);
     a.equal(await p.getAttribute('#reminders '+q+' time','datetime'),new Date(t.reminder.at).toISOString());
   }
   for(const name of ['tasks','notes','reminders'])a.equal(await p.locator('#'+name+' > div').count(),4);
   a.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 }
 async function packet(p,k,replacement){
   return p.evaluate(({k,replacement})=>new Promise((resolve,reject)=>{
     const q=indexedDB.open(JarvisTransfer.names(k).vault);
     q.onsuccess=()=>{
       const db=q.result,tx=db.transaction('trial',replacement?'readwrite':'readonly'),t=tx.objectStore('trial');
       const r=replacement?t.put(replacement,'packet'):t.get('packet');
       tx.oncomplete=()=>{db.close();resolve(r.result)};tx.onabort=()=>reject(tx.error);
     };
   }),{k,replacement});
 }
 async function pick(p,k){
   await p.selectOption('#profile',k);
   await p.waitForFunction(()=>document.querySelector('#primary').textContent!=='—');
 }
 async function deny(p,k,op){
   a.equal(await p.evaluate(async({k,op})=>{try{await JarvisTransfer.access(k,op,{approved:true,session:JarvisTransfer.session()});return false}catch{return true}},{k,op}),true);
 }
 async function approve(p){
   await p.click('#preview');await p.waitForSelector('#approval');
   a.equal(await p.isChecked('#agree'),false);a.ok(await p.isDisabled('#apply'));
   await p.check('#agree');
 }
 try{
   let [p,q]=await boot();
   const rows={},packs={},names={};
   for(const k of ['A','B']){
     await pick(p,k);await p.click('#seed');await p.waitForSelector('#snapshot');
     rows[k]=(await read(p,k)).live;await screen(p,rows[k]);
     names[k]=await p.evaluate(k=>JarvisTransfer.names(k),k);
     await p.click('#transfer');await p.getByText('Yedek var',{exact:true}).waitFor();
     packs[k]=await packet(p,k);a.deepEqual(JSON.parse(packs[k].raw),rows[k].state);
     await deny(p,k,'transfer');await deny(p,k,'restore');
     a.ok(await p.isDisabled('#loss'));
     console.log('PASS transfer verified, duplicate blocked',k);
   }
   for(const k of ['A','B']){
     const other=k==='A'?'B':'A';
     await pick(p,k);
     const broken={...packs[k],raw:packs[k].raw.slice(0,-5)};
     await packet(p,k,broken);await deny(p,k,'loss');
     a.deepEqual((await read(p,k)).live,rows[k]);
     await packet(p,k,packs[k]);await p.check('#lossAgree');await p.click('#loss');
     await p.getByText(/Ana depo bulunamadı/).waitFor();
     a.ok(!(await databases(p)).includes(names[k].primary));
     a.ok((await databases(p)).includes(names[k].vault));
     for(const bad of [broken,packs[other],{...packs[k],raw:packs[k].raw.replace('Doğu','Başka')}]){
       await packet(p,k,bad);await p.click('#preview');await p.getByText(/İşlem durdu/).waitFor();
       a.equal(await p.textContent('#detail'),'');a.ok(await p.isDisabled('#apply'));
       a.ok(!(await databases(p)).includes(names[k].primary));
     }
     await packet(p,k,packs[k]);await approve(p);
     await packet(p,k,packs[other]);await p.click('#apply');await p.getByText(/İşlem durdu/).waitFor();
     a.ok(!(await databases(p)).includes(names[k].primary));
     await packet(p,k,packs[k]);await approve(p);await p.click('#cancel');
     a.ok(await p.isDisabled('#apply'));await approve(p);
     [p,q]=await boot();
     for(const page of [p,q]){
       await pick(page,k);
       a.ok(await page.isDisabled('#apply'));a.equal(await page.isChecked('#agree'),false);
       a.ok(!(await databases(page)).includes(names[k].primary));
       a.equal(await writeCount(page),0);await approve(page);
     }
     if(quota||process.argv.includes('--gap')){
       if(quota)await p.check('#full');
       await p.check('#pauseAck');await p.check('#agree');await p.click('#apply');
       await p.getByText(/Yedek bildirimi bekliyor/).waitFor();
       // Read directly while the restoring tab still holds the application lock.
       const raw=async(name,key)=>p.evaluate(({name,key})=>new Promise((resolve,reject)=>{
         const req=indexedDB.open(name);
         req.onerror=()=>reject(req.error);
         req.onsuccess=()=>{
           const db=req.result,tx=db.transaction('trial'),r=tx.objectStore('trial').get(key);
           tx.oncomplete=()=>{db.close();resolve(r.result)};tx.onabort=()=>reject(tx.error);
         };
       }),{name,key});
       let expected=structuredClone({...rows[k],receipt:packs[k].meta.id});
       a.deepEqual(await raw(names[k].primary,'live'),expected);
       a.equal(await raw(names[k].vault,'used'),undefined);
       a.equal(await writeCount(p)+await writeCount(q),1);
       console.log('PASS',k,'primary committed, no vault marker, closing browser');
       [p,q]=await boot();
       await Promise.all([p,q].map(page=>pick(page,k)));
       for(const page of [p,q]){
         await screen(page,rows[k]);
         a.deepEqual((await read(page,k)).live,expected);
         a.equal(await page.isChecked('#agree'),false);
         a.ok(await page.isDisabled('#apply'));
         await deny(page,k,'restore');
       }
       if(quota){
         for(const page of [p,q]){
           await page.waitForSelector('#retry');
           a.ok(await page.isChecked('#full'));
           a.ok(await page.isDisabled('#preview'));
           a.ok(await page.evaluate(()=>aborts>0));
           a.deepEqual(await page.evaluate(()=>written),[]);
         }
         a.equal(await raw(names[k].vault,'used'),undefined);
         a.deepEqual(await packet(p,k),packs[k]);
         const rejected=await p.evaluate(()=>aborts)+await q.evaluate(()=>aborts);
         await p.waitForTimeout(2200);
         a.equal(await p.evaluate(()=>aborts)+await q.evaluate(()=>aborts),rejected);
         console.log('PASS',k,'quota aborts',rejected,'no automatic retry, both tabs readable, no committed writes');
         if(editing){
           const old=structuredClone(expected),task=rows[k].state.tasks[3];
           a.equal(task.title,rows[k].state.tasks[2].title);
           await p.selectOption('#target',task.id);
           await p.fill('#taskName','Yeni saha '+k);
           await p.check('#completed');await p.fill('#memo','Yeni not '+k);
           await p.fill('#alarmName','Yeni tur '+k);await p.fill('#when','2027-01-02T16:25');
           await p.click('#saveEdit');await p.getByText(/ana kayda kaydedildi/).waitFor();
           task.title='Yeni saha '+k;task.done=true;task.note.text='Yeni not '+k;
           task.reminder.title='Yeni tur '+k;task.reminder.at=Date.UTC(2027,0,2,16,25);
           rows[k].state.revision++;
           expected=await raw(names[k].primary,'live');
           a.deepEqual(expected.state,rows[k].state);
           a.equal(expected.receipt,old.receipt);
           await q.waitForFunction(t=>document.querySelector('#tasks').textContent.includes(t),task.title);
           for(const page of [p,q])await screen(page,rows[k]);
           a.equal(await q.evaluate(async({k,old,task})=>{
             try{await JarvisTransfer.access(k,'edit',{expected:JSON.stringify(old),id:task.id,approved:true,
               value:{title:'Stale',text:'Stale',label:'Stale',at:task.reminder.at,done:false}});return false}
             catch{return true}
           },{k,old,task}),true);
           a.deepEqual([...await p.evaluate(()=>written),...await q.evaluate(()=>written)],[['put','live']]);
           a.equal(await raw(names[k].vault,'used'),undefined);
           a.deepEqual(await packet(p,k),packs[k]);
           console.log('PASS',k,'one edit while full, same-title sibling preserved, stale operation blocked');
           [p,q]=await boot();await pick(p,k);await pick(q,k);
           for(const page of [p,q]){
             await page.waitForSelector('#retry');await screen(page,rows[k]);
             a.deepEqual((await read(page,k)).live,expected);
             a.deepEqual(await page.evaluate(()=>written),[]);
           }
           console.log('PASS',k,'edits survived restart before repair');
         }
         await Promise.all([p,q].map(page=>page.evaluate(()=>document.querySelector('#retry').click())));
         for(const page of [p,q]){
           await page.waitForFunction(()=>document.querySelector('#vault').textContent==='Kullanıldı');
           await screen(page,rows[k]);
           a.ok(await page.isHidden('#retry'));
         }
         a.deepEqual([...await p.evaluate(()=>written),...await q.evaluate(()=>written)],[['add','used']]);
         a.deepEqual(await packet(p,k),packs[k]);
         a.deepEqual(await raw(names[k].primary,'live'),expected);
         console.log('PASS',k,'concurrent repair only used key committed, identical primary and packet');
       }
       a.equal(await raw(names[k].vault,'used'),expected.receipt);
       a.equal(await p.evaluate(()=>markers)+await q.evaluate(()=>markers),1);
       a.equal(await writeCount(p)+await writeCount(q),0);
       console.log('PASS',k,'reopen verified 4 tasks, 4 notes, 4 reminders, 1 marker, 0 primary writes');
       [p,q]=await boot();await pick(p,k);await pick(q,k);
       a.deepEqual(await raw(names[k].primary,'live'),expected);
       if(editing){
         for(const page of [p,q]){
           await screen(page,rows[k]);a.deepEqual(await page.evaluate(()=>written),[]);
           a.equal(await page.isHidden('#editor'),true);
           a.ok((await page.textContent('#reminders')).includes('Yeni tur '+k));
           await deny(page,k,'restore');
         }
         a.deepEqual(await packet(p,k),packs[k]);
       }
       a.deepEqual((await read(p,other)).live.state,rows[other].state);
       a.equal(await p.evaluate(()=>markers+changes)+await q.evaluate(()=>markers+changes),0);
       console.log('PASS',k,'second restart zero writes');
       if(renewing){
         for(const page of [p,q]){
           a.ok(await page.isDisabled('#renew'));a.ok(await page.isDisabled('#loss'));
           a.ok((await page.textContent('#renewList')).includes('Yeni not '+k));
         }
         const rejectRenew=async(approved,full)=>a.equal(await p.evaluate(async({k,expected,approved,full})=>{
           try{await JarvisTransfer.access(k,'renew',{approved,expected:JSON.stringify(expected),full:()=>full});return false}
           catch(e){return !full||e.name==='QuotaExceededError'}
         },{k,expected,approved,full}),true);
         await rejectRenew(false,false);await rejectRenew(true,true);
         a.deepEqual(await packet(p,k),packs[k]);a.equal(await raw(names[k].vault,'used'),expected.receipt);
         a.deepEqual(await raw(names[k].primary,'live'),expected);
         if(cut){
           const snapshot=()=>p.evaluate(name=>new Promise((resolve,reject)=>{
             const req=indexedDB.open(name);
             req.onerror=()=>reject(req.error);
             req.onsuccess=()=>{
               const db=req.result,tx=db.transaction('trial'),t=tx.objectStore('trial');
               const keys=t.getAllKeys(),values=t.getAll();
               tx.oncomplete=()=>{db.close();resolve(Object.fromEntries(keys.result.map((key,i)=>[key,values.result[i]])))};
               tx.onabort=()=>reject(tx.error);
             };
           }),names[k].vault);
           const old=await snapshot();
           a.deepEqual(Object.keys(old).sort(),['packet','pin','used']);
           for(const mode of ['during','after']){
             await p.selectOption('#cut',mode);
             a.ok(await p.isDisabled('#renew'));
             await p.check('#renewAgree');
             await p.evaluate(()=>{window.attempts=[];window.written=[];document.querySelector('#renew').click()});
             await p.waitForFunction(mode=>document.querySelector('#cutInfo').textContent.includes(mode==='during'?'Yazma sürüyor':'Yanıt bekliyor'),mode);
             const info=await p.evaluate(()=>({attempts,written}));
             let committed;
             if(mode==='during'){
               a.deepEqual(info.attempts,[['put','pin']]);a.deepEqual(info.written,[]);
             }else{
               a.equal(info.written.length,4);
               committed=await snapshot();
               a.deepEqual(Object.keys(committed).sort(),['head','packet','pin']);
               a.deepEqual(JSON.parse(committed.packet.raw),expected.state);
               a.equal(committed.head.previous.id,old.pin.meta.id);
             }
             console.log('CLOSE',k,mode,'attempted',info.attempts.length,'committed key operations',info.written.length);
             [p,q]=await boot();await pick(p,k);await pick(q,k);
             a.deepEqual(await snapshot(),mode==='during'?old:committed);
             a.deepEqual(await raw(names[k].primary,'live'),expected);
             for(const page of [p,q]){
               await screen(page,rows[k]);
               a.equal(await page.isChecked('#renewAgree'),false);
               a.ok(await page.isDisabled('#renew'));
               a.equal(await page.inputValue('#cut'),'none');
               a.equal(await page.isDisabled('#lossAgree'),mode==='during');
               await deny(page,k,'restore');
               a.deepEqual(await page.evaluate(()=>attempts),[]);
             }
             console.log('PASS',k,mode,'exact vault and primary, no stale approval, no write attempts');
           }
         }else{
         for(const page of [p,q])await page.check('#renewAgree');
         await Promise.all([p,q].map(page=>page.evaluate(()=>document.querySelector('#renew').click())));
         for(const page of [p,q])await page.waitForFunction(()=>document.querySelector('#vault').textContent==='Güncel yedek');
         }
         const fresh=await packet(p,k);
         a.notEqual(fresh.meta.id,expected.receipt);
         a.deepEqual(JSON.parse(fresh.raw),rows[k].state);
         a.equal([...await p.evaluate(()=>written),...await q.evaluate(()=>written)].filter(x=>x[1]==='packet').length,cut?0:1);
         await rejectRenew(true,false);
         console.log('PASS',k,cut?'only completed revision accepted, duplicate rejected':'consent required, quota rollback, concurrent renewal committed once');
         [p,q]=await boot();await pick(p,k);await pick(q,k);
         a.equal(await p.isChecked('#lossAgree'),false);
         await p.check('#lossAgree');await p.click('#loss');await p.getByText(/Ana depo bulunamadı/).waitFor();
         a.ok(!(await databases(p)).includes(names[k].primary));
         for(const bad of [packs[k],packs[other],{...fresh,raw:fresh.raw.slice(2)}]){
           await packet(p,k,bad);
           a.ok(await p.evaluate(async k=>{
             try{await JarvisTransfer.access(k,'preview',{session:JarvisTransfer.session()});return false}catch{return true}
           },k));
           a.ok(!(await databases(p)).includes(names[k].primary));
         }
         await packet(p,k,fresh);
         [p,q]=await boot();await pick(p,k);await pick(q,k);
         for(const page of [p,q]){
           a.equal(await page.isChecked('#agree'),false);
           await approve(page);
           a.ok((await page.textContent('#detail')).includes('Yeni not '+k));
         }
         a.ok(!(await databases(p)).includes(names[k].primary));
         await Promise.all([p,q].map(page=>page.evaluate(()=>document.querySelector('#apply').click())));
         for(const page of [p,q]){
           await screen(page,rows[k]);
           const restored=await read(page,k);
           a.deepEqual(restored.live,{slot:k,state:rows[k].state,receipt:fresh.meta.id});
           a.equal(restored.used,true);
           await deny(page,k,'restore');
         }
         a.equal(await writeCount(p)+await writeCount(q),1);
         a.equal(await p.evaluate(()=>markers)+await q.evaluate(()=>markers),1);
         console.log('PASS',k,'second loss, old/foreign/corrupt rejected, latest only, 1 restore and 1 marker');
         [p,q]=await boot();await pick(p,k);await pick(q,k);
         for(const page of [p,q]){
           await screen(page,rows[k]);a.deepEqual(await page.evaluate(()=>written),[]);
           a.deepEqual((await read(page,k)).live.state,rows[k].state);
           a.ok(await page.isDisabled('#apply'));a.ok(await page.isDisabled('#renew'));
         }
         a.deepEqual((await read(p,other)).live.state,rows[other].state);
         console.log('PASS',k,'latest 4 tasks, 4 notes, 4 reminders, zero replay on reopen');
       }
       continue;
     }
     await Promise.all([p,q].map(page=>page.evaluate(()=>document.querySelector('#apply').click())));
     for(const page of [p,q]){
       await screen(page,rows[k]);
       const restored=await read(page,k);
       a.deepEqual(restored.live.state,rows[k].state);
       a.equal(restored.live.receipt,packs[k].meta.id);
       a.equal(restored.used,true);
     }
     a.equal(await writeCount(p)+await writeCount(q),1);
     await deny(p,k,'restore');await deny(p,k,'transfer');
     [p,q]=await boot();await pick(p,k);await screen(p,rows[k]);
     a.deepEqual((await read(p,k)).live.state,rows[k].state);
     a.equal(await writeCount(p),0);
     a.deepEqual((await read(p,other)).live.state,rows[other].state);
     console.log(JSON.stringify({k,deletedPrimary:true,invalidRejected:3,swappedRejected:true,oldConsent:false,concurrentWrites:1,tasks:4,notes:4,reminders:4,reopenWrites:0}));
   }
   a.deepEqual(errors,[]);console.log('PASS',ctx.browser().version(),ids.length,'browser processes, offline, 360/1280');
 }finally{if(ctx)await ctx.close();fs.rmSync(dir,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
