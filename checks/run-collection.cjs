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
   async function init(page){
    await page.goto(url);if(lang==='en')await key(page,'lang');
    await key(page,'access');await code(page,'open');
   }
   async function input(page,task){
    await page.fill('#task',task);await page.fill('#pass',pw);
    await page.fill('#at',due);await page.fill('#rem',topic);
   }
   async function recall(page){await page.fill('#pass',pw);await key(page,'recall');await code(page,'recalled')}
   await init(p);
   const seed=await p.evaluate(async({pw,topic})=>{
    const s=JarvisTransfer.create({profile:'personal',local:localStorage,locks:navigator.locks,crypto,fresh:()=>true});
    const data={task:topic,note:'legacy note',reminder:'Alarm A',at:Date.UTC(2039,0,1)};
    await s.confirm(s.preview('save',data),true,pw);
    return localStorage.getItem(s.key);
   },{pw,topic});
   const read=async(page,expect,password=pw)=>{await page.fill('#pass',password);await key(page,'recall');await code(page,expect)};
   const action=async(btn,expect)=>{await p.fill('#pass',pw);await key(p,btn);await code(p,'review');await key(p,'commit');await code(p,expect)};
   await read(p,'error',pw+'bad');await read(p,'legacy');
   a.equal(await p.inputValue('#task'),topic);a.ok(await p.isDisabled('#review'));
   await p.fill('#pass',pw);await key(p,'migrate');await key(p,'discard');
   a.equal(await p.evaluate(()=>localStorage.getItem(localStorage.key(0))),seed);
   await action('migrate','saved');a.equal(await p.inputValue('#note'),'legacy note');
   await key(p,'add');await p.fill('#task','Second');await p.fill('#note','new note');
   await p.fill('#rem','Alarm B');await p.fill('#at',await p.evaluate(()=>{const dt=new Date(Date.UTC(2039,0,1));return new Date(+dt-dt.getTimezoneOffset()*60000).toISOString().slice(0,16)}));
   await action('review','saved');a.equal(await p.locator('#records option').count(),2);
   await p.locator('#records').press('Home');a.equal(await p.inputValue('#note'),'legacy note');await p.fill('#note','edited');await action('review','saved');
   await p.locator('#records').press('End');a.equal(await p.inputValue('#note'),'new note');
   await p.fill('#pass',pw);await key(p,'forget');await key(p,'access');a.ok(await p.isHidden('#confirmation'));
   await p.selectOption('#profile','work');await key(p,'access');a.equal(await p.inputValue('#note'),'');a.equal(await p.locator('#records option').count(),1);
   await p.selectOption('#profile','personal');await key(p,'access');await read(p,'recalled');
   a.equal(await p.inputValue('#note'),'edited');
   const q=await ctx.newPage();q.setDefaultTimeout(180000);await init(q);await read(q,'recalled');
   for(const page of [p,q])await page.evaluate(()=>{Date.now=()=>Date.UTC(2039,0,2)});
   await Promise.race([p,q].map(page=>page.waitForFunction(()=>document.querySelector('#alarm').textContent.includes('Alarm B'))));
   await p.waitForTimeout(1200);
   const alarms=(await Promise.all([p,q].map(page=>page.textContent('#alarm')))).join('');
   for(const name of ['Alarm A','Alarm B'])a.equal(alarms.split(name).length,2);
   a.deepEqual(await q.evaluate(()=>attempts),[]);await q.close();
   await p.locator('#records').press('End');await action('forget','forgotten');
   await p.reload();if(lang==='en')await key(p,'lang');await key(p,'access');await read(p,'recalled');
   a.equal(await p.locator('#records option').count(),1);a.equal(await p.inputValue('#note'),'edited');
   await p.evaluate(()=>{Date.now=()=>Date.UTC(2039,0,2)});await p.waitForTimeout(1100);
   a.equal(await p.textContent('#alarm'),'');a.ok(!await p.evaluate(()=>JSON.stringify(localStorage).includes('edited')));
   a.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));a.deepEqual(await p.evaluate(()=>attempts),[]);a.deepEqual(blocked,[]);
   console.log('PASS',lang,width,'legacy wrong-password cancel migrate add edit revoke profile simultaneous=2 tabs=2 forget reload replay=0 external=0');
   await ctx.close();
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
