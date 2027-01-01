'use strict';
const a=require('node:assert/strict'),{chromium}=require('playwright-core');
const {pathToFileURL}=require('node:url'),path=require('node:path');
const url=pathToFileURL(path.resolve(__dirname,'../dist/Jarvis-Community-v'+require('../package.json').version+'-B01-B03-C03.html')).href;
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--disable-background-networking','--disable-gpu','--no-zygote']});
 try{
  for(const [lang,width] of [['tr',360],['en',1100]]){
   const ctx=await b.newContext({offline:true,serviceWorkers:'block',viewport:{width,height:900}});
   const p=await ctx.newPage(),blocked=[];
   p.setDefaultTimeout(180000);
   p.on('request',r=>{if(r.url()!==url)blocked.push('request')});p.on('pageerror',e=>blocked.push(e.message));
   await ctx.addInitScript(()=>{
    window.attempts=[];
    for(const [o,k] of [[navigator.mediaDevices,'getUserMedia'],[navigator,'sendBeacon'],...[ 'SpeechRecognition','webkitSpeechRecognition','fetch','WebSocket','EventSource','XMLHttpRequest','RTCPeerConnection','open','Worker'].map(k=>[window,k]),[window.speechSynthesis,'speak'],[window.indexedDB,'open']]){
     if(o)Object.defineProperty(o,k,{value:function(){attempts.push(k);throw Error('blocked')}});
    }
    document.addEventListener('securitypolicyviolation',()=>attempts.push('policy'));
   });
   await ctx.addInitScript(()=>{
    const write=Storage.prototype.setItem;window.writes=0;
    Storage.prototype.setItem=function(k,v){if(!k.endsWith('.seen'))window.writes++;return write.call(this,k,v)};
   });
   const q=await ctx.newPage();q.on('pageerror',e=>blocked.push(e.message));q.on('request',r=>{if(r.url()!==url)blocked.push(r.url())});
   const pages=[p,q];
   await Promise.all(pages.map(async page=>{
    await page.goto(url,{timeout:180000});if(lang==='en')await page.locator('#lang').press('Enter');
   }));
   const text=await p.evaluate(async()=>{
    const m=new Map(),local={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};
    const s=JarvisCollection.create({profile:'personal',fresh:()=>true,crypto,locks:navigator.locks,local});
    for(const task of ['Imported','Remove me']){
     s.select(-1);await s.confirm(s.preview('save',{task,note:'Sample',reminder:'',at:null}),true,'test-portable-272');
    }
    return s.backup('test-portable-272','backup-example-only');
   });
   const pw='test-portable-272',key=(page,id)=>page.locator('#'+id).press('Enter');
   const state=(page,code)=>page.locator('#result[data-code='+code+']').waitFor({state:'attached',timeout:120000});
   async function save(task){
    await p.fill('#task',task);await p.fill('#pass',pw);await key(p,'review');await state(p,'review');await key(p,'commit');await state(p,'saved');
   }
   async function recall(page){
    await page.reload();if(lang==='en')await key(page,'lang');await key(page,'access');
    await page.fill('#pass',pw);await key(page,'recall');await state(page,'recalled');await key(page,'backupLabel');
   }
   async function preview(page){
    await page.fill('#pass',pw);await key(page,'undo');await state(page,'review');
    const summary=await page.textContent('#summary');
    for(const v of ['Before','Edited','Added','Remove me',lang==='tr'?'Kaldır 1':'Remove 1'])a.ok(summary.includes(v),v);
   }
   await key(p,'access');await save('Before');
   await key(p,'backupLabel');await p.fill('#pass',pw);await p.fill('#secret','backup-example-only');
   await p.setInputFiles('#archive',{name:'sample.jcb',mimeType:'application/octet-stream',buffer:Buffer.from(text)});
   await key(p,'importFile');await state(p,'review');await key(p,'commit');await state(p,'restored');
   await p.locator('#records').press('Home');await p.locator('#records').press('ArrowDown');a.equal(await p.inputValue('#task'),'Imported');
   await save('Edited');await key(p,'add');await save('Added');
   await recall(p);await preview(p);await key(p,'discard');await state(p,'cancel');
   await preview(p);await p.selectOption('#profile','work');a.ok(await p.isHidden('#confirmation'));await key(p,'access');await key(p,'backupLabel');a.ok(await p.isHidden('#undo'));
   for(const page of pages){await recall(page);await preview(page);a.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))}
   const writes=async()=>await p.evaluate(()=>writes)+await q.evaluate(()=>writes),before=await writes();
   await p.evaluate(()=>document.getElementById('commit').click());a.equal(await writes(),before);
   await Promise.all(pages.map(page=>key(page,'commit')));
   await Promise.all(pages.map(page=>page.waitForFunction(()=>['undone','changed','error'].includes(document.getElementById('result').dataset.code),null,{timeout:120000})));
   const states=await Promise.all(pages.map(page=>page.getAttribute('#result','data-code')));
   a.equal(states.filter(s=>s==='undone').length,1);a.equal(await writes()-before,1);
   for(const page of pages)a.deepEqual(await page.evaluate(()=>attempts),[]);
   await recall(p);a.ok(await p.isHidden('#undo'));
   a.deepEqual(await p.locator('#records option').allTextContents(),['1 · Before','2 · Edited','3 · Added']);
   a.deepEqual(blocked,[]);console.log('PASS',lang,width,'undo preview cancel profile tabs=2 writes=1 kept=3 removed=1 reload external=0');
   await ctx.close();
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
