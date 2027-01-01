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
   p.setDefaultTimeout(120000);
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
   const code=async(page,expected)=>{await page.waitForFunction(v=>document.querySelector('#result')?.dataset.code===v||document.querySelector('#result')?.dataset.code==='error',expected,{polling:100,timeout:25000});a.equal(await page.getAttribute('#result','data-code'),expected)};
   async function init(page){
    await page.goto(url);if(lang==='en')await key(page,'lang');
    await key(page,'access');await code(page,'open');
   }
   async function input(page,task){
    await page.fill('#task',task);await page.fill('#pass',pw);
    await page.fill('#at',due);await page.fill('#rem',topic);
   }
   async function recall(page){await page.fill('#pass',pw);await key(page,'recall');await code(page,'recalled')}
   await p.clock.install({time:new Date('2026-12-30T12:00:00Z')});
   await p.clock.pauseAt(new Date('2026-12-30T12:01:00Z'));
   await init(p);await key(p,'wake');await key(p,'approve');await p.fill('#text',topic);await key(p,'send');await p.clock.runFor(900);
   const copy=field=>p.locator('[data-copy="'+field+'"]').press('Enter');
   await copy('task');await copy('reminder');await p.selectOption('.copyrow select','answer');await copy('note');
   a.equal(await p.inputValue('#task'),topic);a.equal(await p.inputValue('#rem'),topic);a.ok((await p.inputValue('#note')).includes(topic));
   const due=await p.evaluate(()=>{const dt=new Date(Date.now()+20100);return new Date(+dt-dt.getTimezoneOffset()*60000).toISOString().slice(0,19)});
   await p.fill('#at',due);await p.fill('#pass',pw);await key(p,'review');await code(p,'review');
   a.ok((await p.textContent('#summary')).includes(topic));await p.evaluate(()=>document.querySelector('#commit').click());
   a.equal(await p.evaluate(()=>writes),0);await key(p,'discard');await code(p,'cancel');
   await key(p,'review');await p.fill('#note','edit');a.ok(await p.isHidden('#confirmation'));
   await copy('note');await key(p,'review');await key(p,'access');a.ok(await p.isHidden('#confirmation'));a.equal(await p.evaluate(()=>writes),0);
   await key(p,'access');await p.selectOption('.copyrow select','question');await copy('task');await copy('reminder');
   await p.selectOption('.copyrow select','answer');await copy('note');await p.fill('#at',due);await p.fill('#pass',pw);
   await key(p,'review');await code(p,'review');a.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   const q=await ctx.newPage();q.on('pageerror',e=>blocked.push(e.message));q.on('request',r=>{if(r.url()!==url)blocked.push('request')});
   await q.clock.install({time:new Date('2026-12-30T12:00:00Z')});await q.clock.pauseAt(new Date('2026-12-30T12:01:00Z'));
   await init(q);await input(q,topic);await q.fill('#note',await p.inputValue('#note'));await key(q,'review');
   await Promise.all([key(p,'commit'),key(q,'commit')]);
   const outcome=page=>page.waitForFunction(()=>['changed','saved','error'].includes(document.querySelector('#result').dataset.code),null,{polling:100,timeout:60000});
   await Promise.all([outcome(p),outcome(q)]);
   const states=await Promise.all([p,q].map(page=>page.getAttribute('#result','data-code')));
   a.equal(states.filter(s=>s==='saved').length,1);
   a.equal(await p.evaluate(()=>writes)+await q.evaluate(()=>writes),1);
   a.ok(!(await p.evaluate(()=>JSON.stringify(localStorage))).includes(topic));
   const other=states[0]==='saved'?q:p;
   if(await other.isVisible('#access')&&await other.isHidden('#editor'))await key(other,'access');
   await recall(other);
   const alarms=async()=>Promise.all([p,q].map(page=>page.textContent('#alarm')));
   a.deepEqual(await alarms(),['','']);
   await Promise.all([p.clock.runFor(22000),q.clock.runFor(22000)]);
   await new Promise(r=>setTimeout(r,400));a.equal((await alarms()).filter(v=>v.includes(topic)).length,1);
   a.deepEqual(await q.evaluate(()=>attempts),[]);await q.close();
   await p.reload();if(lang==='en')await key(p,'lang');await key(p,'access');await recall(p);
   a.equal(await p.inputValue('#task'),topic);a.ok((await p.inputValue('#note')).includes(topic));
   await p.clock.runFor(2000);a.equal(await p.textContent('#alarm'),'');
   await p.fill('#task','Corrected');await p.fill('#at','');await p.fill('#rem','');await p.fill('#pass',pw);
   await key(p,'review');await key(p,'commit');await code(p,'saved');
   await p.fill('#pass',pw);await p.fill('#task','discard');await key(p,'review');await p.selectOption('#profile','work');
   a.ok(await p.isHidden('#confirmation'));await key(p,'access');a.equal(await p.inputValue('#task'),'');
   await p.selectOption('#profile','personal');await key(p,'access');await recall(p);
   a.equal(await p.inputValue('#task'),'Corrected');await key(p,'forget');await key(p,'commit');await code(p,'forgotten');
   a.equal(await p.evaluate(()=>localStorage.length),0);a.deepEqual(await p.evaluate(()=>attempts),[]);a.deepEqual(blocked,[]);
   console.log('PASS',lang,width,'task note reminder preview cancel revoke raceWrites=1 alarm=1 replay=0 reload correction profile forget external=0');
   await ctx.close();
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
