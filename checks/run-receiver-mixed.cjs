'use strict';
const a=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {chromium}=require('playwright-core');
const url=require('node:url').pathToFileURL(path.join(__dirname,'../dist/Jarvis-Community-v'+require('../package.json').version+'-Depo-Aktarimi.html')).href;
(async()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'jarvis238-'));
 const source=path.join(root,'source'),target=path.join(root,'target');
 const profiles=process.argv.includes('--only-a')?['A']:process.argv.includes('--only-b')?['B']:['A','B'],rows={},copies={},ids={},errors=[];
 let ctx,boots=0;
 async function tab(width,initial){
   const page=initial??await ctx.newPage();
   page.setDefaultTimeout(90000);
   await page.setViewportSize({width,height:880});
   page.on('pageerror',e=>errors.push(e.message));
   page.on('request',r=>{if(r.url()!==url)errors.push('outside request')});
   await page.addInitScript(()=>{
     window.writes=[];
     for(const method of ['put','add','delete','clear']){
       const original=IDBObjectStore.prototype[method];
       IDBObjectStore.prototype[method]=function(value,key){
         this.transaction.addEventListener('complete',()=>writes.push([method,method==='delete'?value:key]));
         return original.apply(this,arguments);
       };
     }
   });
   await page.goto(url);await ready(page);
   a.equal(await page.evaluate(()=>navigator.onLine),false);
   return page;
 }
 const ready=p=>p.waitForFunction(()=>!document.querySelector('#profile').disabled&&document.querySelector('#primary').textContent!=='—');
 async function boot(dir){
   if(ctx)await ctx.close();
   ctx=await chromium.launchPersistentContext(dir,{executablePath:process.env.CHROME_PATH,offline:true,serviceWorkers:'block',args:['--js-flags=--jitless','--no-zygote','--disable-gpu','--renderer-process-limit=2','--disable-background-networking','--disable-sync']});
   boots++;return tab(360,ctx.pages()[0]);
 }
 async function pick(p,k){await p.selectOption('#profile',k);await ready(p)}
 const read=(p,k)=>p.evaluate(k=>JarvisTransfer.access(k),k);
 const noPrimary=async(p,k)=>a.ok(await p.evaluate(async k=>!(await indexedDB.databases()).some(x=>x.name===JarvisTransfer.names(k).primary),k));
 const writes=p=>p.evaluate(()=>window.writes);
 async function pair(p,k){
   await pick(p,k);await p.click('#pair');
   await p.waitForFunction(()=>document.querySelector('#receiver').value.length>0);
   return p.inputValue('#receiver');
 }
 async function deliver(p,copy,ok=false){
   await p.fill('#incoming',copy.text);await p.fill('#proof',copy.code);
   await p.click('#receive');await ready(p);
   a.match(await p.textContent('#bridgeStatus'),ok?/saklandı/:/reddedildi/);
 }
 const remote={},local={};
 async function send(p,k){
   await p.fill('#destination',ids[k]);await p.click('#send');await ready(p);
   await p.waitForSelector('#result');
   return {text:await p.inputValue('#outgoing'),code:await p.inputValue('#code')};
 }
 async function preview(p,k){
   await p.fill('#remotePacket',remote[k].text);await p.fill('#remoteCode',remote[k].code);
   await p.click('#reviewConflict');await ready(p);await p.waitForSelector('#options');
   a.equal(await p.locator('.conflictRow').count(),4);
   a.match(await p.textContent('#deletedSide-2'),/Kaynak güncel/);
   a.match(await p.textContent('#localSide-2'),/Yerel not/);
   a.match(await p.textContent('#deletedSide-3'),/Yeni not/);
   a.equal(await p.locator('.conflictRow input:checked').count(),0);
   a.match(await p.textContent('#deletedSide-1'),/Silme sürümü 3/);
   a.ok((await p.textContent('#localSide-1')).includes('İkinci '+k));
   a.match(await p.textContent('#deletedSide'),/Silme sürümü 2/);
   a.ok((await p.textContent('#localSide')).includes('Güncel '+k));
   a.ok((await p.textContent('#localSide')).includes('2027-01-08T16:30'));
   for(const id of ['keep','archive','confirmChoice'])a.equal(await p.isChecked('#'+id),false);
   a.ok(await p.isDisabled('#resolveConflict'));
   a.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 }
 async function approve(p,choice){
   const other=choice==='keep'?'archive':'keep';
   await p.check('#'+choice);await p.check('#confirmChoice');
   a.ok(await p.isDisabled('#resolveConflict'));
   await p.check('#'+other+'-1');await p.check('#confirmChoice-1');
   a.ok(await p.isDisabled('#resolveConflict'));
   await p.check('#'+choice+'-2');
   const note=choice==='keep'?'local':'source',alarm=choice==='keep'?'source':'local';
   a.equal(await p.inputValue('#noteFrom-2'),'');
   a.equal(await p.inputValue('#reminderFrom-2'),'');
   await p.selectOption('#noteFrom-2',note);
   a.ok(await p.isDisabled('#confirmChoice-2'));
   await p.selectOption('#reminderFrom-2',alarm);
   await p.check('#confirmChoice-2');
   await p.selectOption('#noteFrom-2',alarm);
   a.ok(!await p.isChecked('#confirmChoice-2'));
   a.ok(await p.isChecked('#confirmChoice-1'));
   await p.selectOption('#noteFrom-2',note);
   await p.check('#confirmChoice-2');
   await p.selectOption('#reminderFrom-2',note);
   a.ok(!await p.isChecked('#confirmChoice-2'));
   await p.selectOption('#reminderFrom-2',alarm);
   await p.check('#confirmChoice-2');
   a.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   await p.check('#'+choice+'-3');a.ok(await p.isDisabled('#resolveConflict'));
   await p.check('#confirmChoice-3');a.ok(await p.isEnabled('#resolveConflict'));
   await p.check('#'+other);
   a.ok(!await p.isChecked('#confirmChoice'));
   a.ok(await p.isChecked('#confirmChoice-1'));
   a.ok(await p.isDisabled('#resolveConflict'));
   await p.check('#'+choice);await p.check('#confirmChoice');
 }
 try{
   let p=await boot(target);
   for(const k of profiles)ids[k]=await pair(p,k);
   p=await boot(source);
   for(const k of profiles){
     await pick(p,k);await p.click('#seed');await p.waitForSelector('#snapshot');
     rows[k]=(await read(p,k)).live;copies[k]=await send(p,k);
   }
   p=await boot(target);
   for(const k of profiles){
     await pick(p,k);await deliver(p,copies[k],true);
     await p.click('#preview');await p.check('#agree');await p.click('#apply');await ready(p);
     const victim=rows[k].state.tasks[3];
     await p.selectOption('#target',victim.id);
     await p.fill('#memo','Güncel '+k);await p.fill('#alarmName','Kontrol '+k);
     await p.fill('#when','2027-01-08T16:30');
     await p.click('#saveEdit');await ready(p);
     await p.selectOption('#target',rows[k].state.tasks[2].id);
     await p.fill('#memo','İkinci '+k);await p.fill('#alarmName','Uyarı '+k);
     await p.fill('#when','2027-01-09T17:35');
     await p.click('#saveEdit');await ready(p);
     await p.selectOption('#target',rows[k].state.tasks[0].id);
     await p.fill('#memo','Yerel not '+k);
     await p.fill('#alarmName','Yerel alarm '+k);await p.fill('#when','2027-04-20T12:34');
     await p.click('#saveEdit');await ready(p);
     local[k]=(await read(p,k)).live;
     a.equal(local[k].state.tasks[3].note.text,'Güncel '+k);
     a.equal(local[k].state.tasks[3].reminder.at,Date.UTC(2027,0,8,16,30));
   }
   p=await boot(source);
   for(const k of profiles){
     await pick(p,k);await p.selectOption('#target',rows[k].state.tasks[3].id);
     await p.check('#confirmRemove');await p.click('#removeTask');await ready(p);
     await p.selectOption('#target',rows[k].state.tasks[2].id);
     await p.check('#confirmRemove');await p.click('#removeTask');await ready(p);
     await p.selectOption('#target',rows[k].state.tasks[0].id);
     await p.fill('#memo','Kaynak güncel '+k);await p.fill('#alarmName','Yeni saat '+k);
     await p.fill('#when','2027-02-02T15:12');
     await p.click('#saveEdit');await ready(p);
     await p.fill('#taskName',rows[k].state.tasks[3].title);
     await p.fill('#memo','Yeni not '+k);await p.fill('#alarmName','Yeni görev uyarısı '+k);
     await p.fill('#when','2027-03-01T11:20');
     await p.click('#addTask');await ready(p);
     remote[k]=await send(p,k);
     a.equal((await read(p,k)).live.state.tasks.length,3);
   }
   console.log('PASS two independent profiles, receiver edited note and reminder, source deleted both IDs, edited another task and added a namesake');
   for(const k of profiles){
     const choice=k==='A'?'keep':'archive';
     p=await boot(target);await pick(p,k);
     // Approval belongs to this revision only. A real edit invalidates it.
     await p.evaluate(async ({k,copy})=>{
       const api=JarvisTransfer;
       const v=await api.access(k,'reviewConflict',copy);
       const decisions=v.items.map(x=>({
         id:(x.local??x.incoming).id,approved:true,
         choice:x.kind==='delete'?'archive':x.kind==='add'?'add':'source',
         ...(x.kind==='edit'?{noteFrom:'source',reminderFrom:'source'}:{})
       }));
       window.attemptOldDecision=()=>api.access(k,'resolveConflict',{...copy,ticket:v.ticket,decisions});
     },{k,copy:remote[k]});
     await p.selectOption('#target',local[k].state.tasks[1].id);
     await p.fill('#memo','Onay sonrası '+k);await p.click('#saveEdit');await ready(p);
     const revised=(await read(p,k)).live;
     a.equal(revised.state.revision,local[k].state.revision+1);
     a.equal(revised.state.tasks[1].note.text,'Onay sonrası '+k);
     const baseline=await writes(p);
     a.deepEqual(baseline,[['put','live']]);
     await a.rejects(p.evaluate(()=>window.attemptOldDecision()),/invalid or stale transfer/);
     a.deepEqual((await read(p,k)).live,revised);
     a.deepEqual(await writes(p),baseline);
     local[k]=revised;
     console.log('PASS',k,'stale approval blocked after edit, zero extra writes');
     // Check an intact envelope with a corrupted inner snapshot against occupied storage.
     const damaged=await p.evaluate(async copy=>{
       const envelope=JSON.parse(copy.text);
       const state=JSON.parse(envelope.packet.raw);
       state.tasks[0].note.text='Bozuk içerik';
       envelope.packet.raw=JSON.stringify(state);
       const text=JSON.stringify(envelope);
       const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text));
       return {text,code:Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('')};
     },remote[k]);
     for(const bad of [damaged,{...remote[k],text:remote[k].text.slice(0,-5)}]){
       await p.fill('#remotePacket',bad.text);await p.fill('#remoteCode',bad.code);
       await p.click('#reviewConflict');await ready(p);
       a.match(await p.textContent('#decisionStatus'),/uygulanamadı/);
       a.ok(await p.isHidden('#options'));a.ok(await p.isDisabled('#resolveConflict'));
       a.deepEqual((await read(p,k)).live,revised);
       a.deepEqual(await writes(p),baseline);
     }
     console.log('PASS',k,'corrupt and truncated backups rejected, occupied data intact');
     p=await boot(target);await pick(p,k);
     await preview(p,k);
     await p.check('#'+choice);a.ok(await p.isDisabled('#resolveConflict'));
     await p.check('#confirmChoice');await p.click('#discardChoice');
     a.deepEqual((await read(p,k)).live,local[k]);a.deepEqual(await writes(p),[]);
     await preview(p,k);
     await p.selectOption('#decisionCut','during');await approve(p,choice);
     await p.click('#resolveConflict');await p.getByText(/Karar yazılıyor/).waitFor();
     a.deepEqual(await writes(p),[]);
     p=await boot(target);await pick(p,k);
     a.deepEqual((await read(p,k)).live,local[k]);a.deepEqual(await writes(p),[]);
     a.ok(await p.isHidden('#options'));
     console.log('PASS',k,'cancel and mid-write close retained exact local state, no replay');
     const second=await tab(1280);await pick(second,k);
     for(const page of [p,second]){
       await preview(page,k);await page.selectOption('#decisionCut','after');
       await approve(page,page===p?choice:k==='A'?'archive':'keep');
     }
     await p.click('#resolveConflict');await p.getByText(/Karar kaydedildi/).waitFor();
     await second.evaluate(()=>document.querySelector('#resolveConflict').click());
     const stored=await p.evaluate(name=>new Promise((resolve,reject)=>{
       const r=indexedDB.open(name);
       r.onerror=()=>reject(r.error);
       r.onsuccess=()=>{
         const db=r.result,t=db.transaction('trial'),q=t.objectStore('trial').get('live');
         t.oncomplete=()=>{db.close();resolve(q.result)};
       };
     }),await p.evaluate(k=>JarvisTransfer.names(k).primary,k));
     a.deepEqual([...await writes(p),...await writes(second)],[['put','live']]);
     const entries=stored.resolution.entries;
     a.deepEqual(entries.map(e=>e.choice),k==='A'?['keep','archive','source','add']:['archive','keep','local','skip']);
     a.deepEqual(entries.slice(0,2).map(e=>e.task),local[k].state.tasks.slice(2).reverse());
     a.deepEqual(stored.state.history.map(x=>x.action),['delete','delete','restore']);
     a.deepEqual(stored.state.history.slice(0,2),JSON.parse(JSON.parse(remote[k].text).packet.raw).history);
     const incoming=JSON.parse(JSON.parse(remote[k].text).packet.raw).tasks;
     const expected=local[k].state.tasks.filter(t=>t.id!==entries.find(e=>e.choice==='archive').task.id);
     a.deepEqual(entries[2].previous,expected[0]);
     if(k==='A'){
       expected[0]={...incoming[0],note:expected[0].note};expected.push(incoming[2]);
     }else{
       expected[0]={...expected[0],note:incoming[0].note};
       a.ok(!JSON.stringify(stored).includes('Yeni not '+k));
     }
     a.equal(expected[0].note.text,(k==='A'?'Yerel not ':'Kaynak güncel ')+k);
     a.equal(expected[0].reminder.at,k==='A'?Date.UTC(2027,1,2,15,12):Date.UTC(2027,3,20,12,34));
     a.deepEqual(stored.state.tasks,expected);
     p=await boot(target);await pick(p,k);await p.waitForSelector('#snapshot');
     a.deepEqual((await read(p,k)).live,stored);
     a.ok((await p.textContent('#decisionStatus')).includes('Güncel '+k));
     a.ok((await p.textContent('#decisionStatus')).includes('Kontrol '+k));
     a.ok(await p.isHidden('#decisionInput'));
     a.ok((await p.textContent('#decisionStatus')).includes('İkinci '+k));
     for(const t of [...local[k].state.tasks,incoming[2]])a.equal(await p.locator('#reminders [data-task="'+t.id+'"]').count(),Number(expected.some(x=>x.id===t.id)));
     a.ok((await p.textContent('#decisionStatus')).includes('Yerel not '+k));
     a.ok((await p.textContent('#decisionStatus')).includes(k==='A'?'Not → Alıcı · Hatırlatıcı → Kaynak':'Not → Kaynak · Hatırlatıcı → Alıcı'));
     a.equal((await p.textContent('#decisionStatus')).includes('Yeni not '+k),k==='A');
     a.ok(await p.evaluate(async k=>{try{await JarvisTransfer.access(k,'resolveConflict',{approved:true,choice:'keep'});return false}catch{return true}},k));
     a.deepEqual(await writes(p),[]);
     console.log('PASS',k,choice,'split note/reminder one commit before reply, exact note/time/history, sibling intact, stale and replay blocked');
     // Third browser profile, no access to the two source databases.
     const clean=path.join(root,'clean-'+k);
     p=await boot(clean);
     const dest=await pair(p,k);
     await noPrimary(p,k);
     a.equal((await read(p,k)).exists,false);
     const openExport=async cut=>{
       p=await boot(target);await pick(p,k);
       a.deepEqual((await read(p,k)).live,stored);
       a.equal(await p.isChecked('#mergedAgree'),false);
       a.ok(await p.isHidden('#result'));
       await p.fill('#destination',dest);
       await p.selectOption('#mergedCut',cut);
       a.ok(await p.isDisabled('#exportMerged'));
       await p.check('#mergedAgree');
       await p.click('#exportMerged');
     };
     await openExport('during');
     await p.getByText(/Birleşik yedek yazılıyor/).waitFor();
     a.deepEqual(await writes(p),[]);
     await openExport('after');
     await p.getByText(/Birleşik yedek kaydedildi/).waitFor();
     a.deepEqual(await writes(p),[['add','merged']]);
     const saved=await p.evaluate(name=>new Promise((resolve,reject)=>{
       const q=indexedDB.open(name);q.onerror=()=>reject(q.error);
       q.onsuccess=()=>{const db=q.result,r=db.transaction('trial').objectStore('trial').get('merged');
         r.onsuccess=()=>{db.close();resolve(r.result)}};
     }),await p.evaluate(k=>JarvisTransfer.names(k).vault,k));
     await openExport('none');await ready(p);
     a.deepEqual({text:await p.inputValue('#outgoing'),code:await p.inputValue('#code')},saved);
     const packet=JSON.parse(saved.text).packet;
     a.deepEqual(JSON.parse(packet.raw),stored.state);
     a.deepEqual(await writes(p),[]);
     console.log('PASS',k,'backup interrupted then committed once, identical packet after lost reply');
     p=await boot(clean);await pick(p,k);
     await deliver(p,copies[k]);await deliver(p,{...saved,text:saved.text.slice(0,-1)});
     a.deepEqual(await writes(p),[]);
     await deliver(p,saved,true);
     await noPrimary(p,k);
     const restore=async cut=>{
       await p.click('#preview');await p.waitForSelector('#approval');
       a.match(await p.textContent('#detail'),/Geçmiş · 3 kayıt/);
       a.ok(await p.isDisabled('#apply'));
       await p.check('#'+cut);await p.check('#agree');await p.click('#apply');
     };
     await restore('restoreCut');await p.getByText(/Geri yükleme yazılıyor/).waitFor();
     a.ok(!(await writes(p)).some(x=>x[1]==='live'));
     p=await boot(clean);await pick(p,k);
     a.ok(!(await read(p,k)).live);a.equal(await p.isChecked('#agree'),false);
     a.deepEqual(await writes(p),[]);
     await restore('pauseAck');await p.getByText(/Yedek bildirimi bekliyor/).waitFor();
     a.deepEqual(await writes(p),[['add','live']]);
     for(let pass=0;pass<2;pass++){
       p=await boot(clean);await pick(p,k);
       const state=await read(p,k);
       a.deepEqual(state.live,{slot:k,state:stored.state,receipt:packet.meta.id});
       a.equal(state.used,true);
       a.ok(await p.isDisabled('#apply'));
       a.ok(await p.isDisabled('#preview'));
       for(const t of stored.state.tasks)a.equal(await p.locator('#reminders [data-task="'+t.id+'"]').count(),1);
       a.deepEqual(await writes(p),pass?[]:[['add','used']]);
       a.ok(await p.evaluate(async ({k,saved})=>{
         for(const op of ['receive','restore']){
           try{await JarvisTransfer.access(k,op,{...saved,approved:true});return false}catch{}
         }
         return true;
       },{k,saved}));
     }
     console.log('PASS',k,'clean restore exact',stored.state.tasks.length,'tasks, notes, reminders, 3 history events, ack only then zero writes');
     // Explicit second cycle, inside this restored synthetic profile.
     const current=structuredClone(stored.state);
     const openClean=async()=>{p=await boot(clean);await pick(p,k)};
     for(const [i,t] of current.tasks.entries()){
       await p.selectOption('#target',t.id);
       t.title='İkinci tur '+k+' '+i;t.note.text='Güncel not '+k+' '+i;
       t.reminder.title='Yeni hatırlatıcı '+k+' '+i;
       t.reminder.at=Date.UTC(2027,5,1,12,i);
       await p.fill('#taskName',t.title);await p.fill('#memo',t.note.text);
       await p.fill('#alarmName',t.reminder.title);
       await p.fill('#when',new Date(t.reminder.at).toISOString().slice(0,16));
       await p.click('#saveEdit');await ready(p);current.revision++;
     }
     const edited=(await read(p,k)).live;
     a.deepEqual(edited.state,current);
     const renewAt=async cut=>{
       a.ok(await p.isDisabled('#renew'));a.ok(!await p.isChecked('#renewAgree'));
       await p.selectOption('#cut',cut);
       await p.check('#renewAgree');await p.click('#renew');
     };
     const vaultRow=async key=>p.evaluate(({name,key})=>new Promise((resolve,reject)=>{
       const q=indexedDB.open(name);q.onerror=()=>reject(q.error);
       q.onsuccess=()=>{const db=q.result,r=db.transaction('trial').objectStore('trial').get(key);
         r.onsuccess=()=>{db.close();resolve(r.result)}};
     }),{name:await p.evaluate(k=>JarvisTransfer.names(k).vault,k),key});
     await p.check('#full');await renewAt('none');await ready(p);
     a.deepEqual(await vaultRow('packet'),packet);
     a.deepEqual((await read(p,k)).live,edited);await p.uncheck('#full');
     await renewAt('during');await p.getByText(/Yazma sürüyor/).waitFor();
     await openClean();
     a.deepEqual(await vaultRow('packet'),packet);a.deepEqual(await vaultRow('used'),packet.meta.id);
     a.deepEqual((await read(p,k)).live,edited);a.deepEqual(await writes(p),[]);
     await renewAt('after');await p.getByText(/Yedek yazıldı/).waitFor();
     const latest=await vaultRow('packet');
     a.notEqual(latest.meta.id,packet.meta.id);
     a.deepEqual(JSON.parse(latest.raw),current);
     a.deepEqual(await writes(p),[['put','pin'],['put','packet'],['put','head'],['delete','used']]);
     await openClean();a.deepEqual(await writes(p),[]);
     a.equal((await read(p,k)).latest,latest.meta.id);
     a.deepEqual((await read(p,k)).live,edited);
     console.log('PASS',k,'second backup quota, mid-write rollback, single commit before lost reply');
     await p.check('#lossAgree');await p.click('#loss');await ready(p);
     await noPrimary(p,k);
     a.ok(await p.evaluate(async ({k,saved,edited})=>{
       for(const op of ['receive','compareCopy','renew','restore']){
         try{await JarvisTransfer.access(k,op,{...saved,expected:JSON.stringify(edited),approved:true});return false}catch{}
       }return true;
     },{k,saved,edited}));
     await restore('restoreCut');await p.getByText(/Geri yükleme yazılıyor/).waitFor();
     await openClean();a.ok(!(await read(p,k)).live);
     a.deepEqual(await vaultRow('packet'),latest);a.deepEqual(await writes(p),[]);
     a.ok(!await p.isChecked('#agree'));
     await restore('pauseAck');await p.getByText(/Yedek bildirimi bekliyor/).waitFor();
     a.deepEqual(await writes(p),[['add','live']]);
     for(let pass=0;pass<2;pass++){
       await openClean();
       const actual=await read(p,k);
       a.deepEqual(actual.live,{slot:k,state:current,receipt:latest.meta.id});
       a.ok(actual.used&&actual.imported);
       a.deepEqual(actual.live.state.history,stored.state.history);
       a.deepEqual(await writes(p),pass?[]:[['add','used']]);
       a.ok(await p.isDisabled('#apply'));a.ok(await p.isDisabled('#preview'));
       for(const t of current.tasks)a.equal(await p.locator('#reminders [data-task="'+t.id+'"]').count(),1);
       a.ok(!await p.locator('#snapshot').innerText().then(x=>x.includes('Yerel not '+k)));
     }
     console.log('PASS',k,'second restore',current.tasks.length,'edited tasks with linked notes and alarms; exact deletion history; stale blocked; no replay');
     // A fresh profile receives the exact second generation. No source files are copied.
     const rescue=path.join(root,'rescue-'+k);
     const reopen=async()=>{p=await boot(rescue);await pick(p,k)};
     p=await boot(rescue);
     const to=await pair(p,k);
     a.notEqual(to,dest);await noPrimary(p,k);
     await openClean();
     const exportPacket=async()=>{
       await p.fill('#destination',to);
       a.ok(await p.isDisabled('#exportLatest'));
       await p.check('#portableAgree');
       await p.fill('#destination',dest);
       a.ok(!await p.isChecked('#portableAgree'));
       await p.fill('#destination',to);await p.check('#portableAgree');
       await p.click('#exportLatest');await ready(p);
       a.ok(!await p.isChecked('#portableAgree'));
       return {text:await p.inputValue('#outgoing'),code:await p.inputValue('#code')};
     };
     const transfer=await exportPacket();
     a.deepEqual(JSON.parse(transfer.text).packet,latest);
     a.deepEqual(await exportPacket(),transfer);
     a.deepEqual(await writes(p),[]);
     await reopen();
     await deliver(p,saved);await deliver(p,{...transfer,code:saved.code});
     a.deepEqual(await writes(p),[]);
     const receiveAt=async cut=>{
       await p.fill('#incoming',transfer.text);await p.fill('#proof',transfer.code);
       await p.selectOption('#receiveCut',cut);await p.click('#receive');
     };
     await receiveAt('during');await p.getByText(/Alıcı yedeği yazılıyor/).waitFor();
     a.deepEqual(await writes(p),[]);
     await reopen();a.ok(!(await read(p,k)).exists);await noPrimary(p,k);
     await receiveAt('after');await p.getByText(/Alıcı yedeği kaydedildi/).waitFor();
     a.deepEqual(await writes(p),[['add','pin'],['add','packet']]);
     await reopen();
     a.deepEqual(await vaultRow('packet'),latest);
     await noPrimary(p,k);a.deepEqual(await writes(p),[]);
     await p.click('#preview');await p.waitForSelector('#approval');
     a.ok(await p.isDisabled('#apply'));
     a.ok((await p.textContent('#detail')).includes(current.tasks[0].note.text));
     await p.click('#cancel');await noPrimary(p,k);
     a.deepEqual(await writes(p),[]);
     await ctx.close();ctx=null;
     a.equal(path.dirname(clean),root);a.equal(path.basename(clean),'clean-'+k);
     a.ok(!fs.lstatSync(clean).isSymbolicLink());
     fs.rmSync(clean,{recursive:true});a.ok(!fs.existsSync(clean));
     console.log('PASS',k,'second packet verified after interrupted receive and lost reply; synthetic source profile removed');
     await reopen();await noPrimary(p,k);
     a.ok(!await p.isChecked('#agree'));
     a.deepEqual(await vaultRow('packet'),latest);
     await restore('restoreCut');await p.getByText(/Geri yükleme yazılıyor/).waitFor();
     await reopen();a.ok(!(await read(p,k)).live);
     a.deepEqual(await vaultRow('packet'),latest);a.deepEqual(await writes(p),[]);
     a.ok(!await p.isChecked('#agree'));
     await restore('pauseAck');await p.getByText(/Yedek bildirimi bekliyor/).waitFor();
     a.deepEqual(await writes(p),[['add','live']]);
     for(let pass=0;pass<2;pass++){
       await reopen();
       const result=await read(p,k);
       a.ok(result.used&&result.imported&&result.receiver===to);
       a.deepEqual(result.live,{slot:k,state:current,receipt:latest.meta.id});
       a.deepEqual(result.live.state.history,stored.state.history);
       a.ok(!fs.existsSync(clean));
       a.ok(await p.isDisabled('#apply'));a.ok(await p.isDisabled('#preview'));
       for(const t of current.tasks)a.equal(await p.locator('#reminders [data-task="'+t.id+'"]').count(),1);
       a.ok(await p.evaluate(async ({k,transfer})=>{
         for(const op of ['receive','restore']){
           try{await JarvisTransfer.access(k,op,{...transfer,approved:true});return false}catch{}
         }
         return true;
       },{k,transfer}));
       a.deepEqual(await writes(p),pass?[]:[['add','used']]);
     }
     console.log('PASS',k,'independent rescue',current.tasks.length,'exact tasks, notes and alarms; history intact; approval reset; one restore and no replay');
   }
   a.deepEqual(errors,[]);
   console.log('PASS',ctx.browser().version(),boots,'offline launches 360/1280');
 }finally{if(ctx)await ctx.close();fs.rmSync(root,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
