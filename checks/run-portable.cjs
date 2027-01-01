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
   const pw='rc269-synthetic-987',topic=lang==='tr'?'Kıyı ölçümü':'Coast survey';
   const key=(page,id)=>page.locator('#'+id).press('Enter');
   const code=async(page,expected)=>{await page.waitForFunction(v=>document.querySelector('#result')?.dataset.code===v||document.querySelector('#result')?.dataset.code==='error',expected,{polling:100,timeout:180000});a.equal(await page.getAttribute('#result','data-code'),expected)};
   const secret='rc271-backup-only',target='rc271-destination',fs=require('node:fs');
   const press=id=>key(p,id),state=v=>code(p,v),fill=(id,v)=>p.fill('#'+id,v);
   async function init(){
    await p.goto(url);if(lang==='en')await press('lang');await press('access');await state('open');
   }
   async function panel(){if(!await p.isVisible('#secret'))await press('backupLabel')}
   async function save(password){
    await fill('pass',password);await press('review');await state('review');await press('commit');await state('saved');
   }
   await init();await fill('task',topic);await fill('note','Original');await save(pw);
   await panel();await fill('pass',pw);await fill('secret',secret);
   const [download]=await Promise.all([p.waitForEvent('download'),press('exportFile')]);await state('exported');
   const bytes=fs.readFileSync(await download.path());
   a.ok(bytes.toString().startsWith('jc1.v1.'));a.ok(!bytes.includes(topic));
   async function preview(buffer=bytes,pass=secret,expect='review'){
    await panel();await fill('pass',target);await fill('secret',pass);
    await p.setInputFiles('#archive',{name:'sample.jcb',mimeType:'application/octet-stream',buffer});
    await press('importFile');await state(expect);
   }
   await press('forget');await press('commit');await state('forgotten');
   await p.selectOption('#profile','work');await press('access');await preview(bytes,secret,'error');
   await p.selectOption('#profile','personal');await press('access');
   await preview(bytes,pw,'error');await preview(bytes.subarray(0,32),secret,'error');await preview(Buffer.alloc(128005),secret,'error');
   await preview();a.ok((await p.textContent('#summary')).includes(topic));await press('discard');await state('cancel');
   a.equal(await p.evaluate(()=>localStorage.length),0);
   await preview();await press('access');a.ok(await p.isHidden('#confirmation'));await press('access');
   await preview();await press('commit');await state('restored');a.equal(await p.inputValue('#note'),'Original');
   await fill('note','Local');await save(target);
   await preview();const summary=await p.textContent('#summary');a.ok(summary.includes('Original')&&summary.includes('Local'));
   a.ok(summary.includes(lang==='tr'?'İkisini koru 1':'Keep both 1'));
   await p.evaluate(()=>document.querySelector('#commit').click());await state('review');
   await press('commit');await state('restored');a.equal(await p.locator('#records option').count(),2);
   const before=await p.evaluate(()=>writes);await preview();
   a.ok((await p.textContent('#summary')).includes(lang==='tr'?'Yinelenen 1':'Duplicate 1'));
   await press('commit');await state('restored');a.equal(await p.evaluate(()=>writes),before);
   a.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   await p.reload();if(lang==='en')await press('lang');await press('access');await fill('pass',target);await press('recall');await state('recalled');
   a.equal(await p.inputValue('#note'),'Local');await p.locator('#records').press('End');a.equal(await p.inputValue('#note'),'Original');
   a.deepEqual(await p.evaluate(()=>attempts),[]);a.deepEqual(blocked,[]);
   console.log('PASS',lang,width,'download profile password truncated oversized cancel revoke restore conflict=2 repeatedWrites=0 reload external=0');
   await ctx.close();
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
