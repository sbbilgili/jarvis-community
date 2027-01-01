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
    const pass='test-portable-271';
    await s.confirm(s.preview('save',{task:'Test 271',note:'Sample',reminder:'',at:null}),true,pass);
    return s.backup(pass,'backup-example-only');
   });
   for(const page of pages){
    const enter=id=>page.locator('#'+id).press('Enter');
    await enter('access');await enter('backupLabel');await page.fill('#pass','test-portable-271');await page.fill('#secret','backup-example-only');
    await page.setInputFiles('#archive',{name:'sample.jcb',mimeType:'application/octet-stream',buffer:Buffer.from(text)});
    await enter('importFile');await page.locator('#result[data-code=review]').waitFor({state:'attached',timeout:120000});
   }
   await Promise.all(pages.map(page=>page.locator('#commit').press('Enter')));
   await Promise.all(pages.map(page=>page.waitForFunction(()=>['restored','changed','error'].includes(document.getElementById('result').dataset.code),null,{timeout:120000})));
   const states=await Promise.all(pages.map(page=>page.getAttribute('#result','data-code')));
   a.equal(states.filter(s=>s==='restored').length,1);
   a.equal((await p.evaluate(()=>writes))+(await q.evaluate(()=>writes)),1);
   for(const page of pages)a.deepEqual(await page.evaluate(()=>attempts),[]);
   a.deepEqual(blocked,[]);console.log('PASS',lang,'restore tabs=2 writes=1 external=0');
   await ctx.close();
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
