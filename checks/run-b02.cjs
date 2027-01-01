'use strict';
const a=require('node:assert/strict'),{chromium}=require('playwright-core');
const {pathToFileURL}=require('node:url'),path=require('node:path');
const url=pathToFileURL(path.resolve(__dirname,'../dist/Jarvis-Community-v'+require('../package.json').version+'-B02-B03.html')).href;
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--disable-background-networking','--disable-gpu','--no-zygote']});
 try{
  for(const [lang,width] of [['tr',360],['en',1100]]){
   const ctx=await b.newContext({offline:true,serviceWorkers:'block',viewport:{width,height:900}});
   const p=await ctx.newPage(),blocked=[];
   p.setDefaultTimeout(120000);
   p.on('request',r=>{if(r.url()!==url)blocked.push('request')});p.on('pageerror',e=>blocked.push(e.message));
   await p.addInitScript(()=>{
    window.attempts=[];
    for(const [o,k] of [[navigator.mediaDevices,'getUserMedia'],[navigator,'sendBeacon'],...[ 'SpeechRecognition','webkitSpeechRecognition','fetch','WebSocket','EventSource','XMLHttpRequest','RTCPeerConnection','open','Worker'].map(k=>[window,k]),[window.speechSynthesis,'speak'],[Storage.prototype,'setItem'],[window.indexedDB,'open']]){
     if(o)Object.defineProperty(o,k,{value:function(){attempts.push(k);throw Error('blocked')}});
    }
    document.addEventListener('securitypolicyviolation',()=>attempts.push('policy'));
   });
   await p.clock.install({time:new Date('2026-12-30T00:00:00Z')});
   await p.clock.pauseAt(new Date('2026-12-30T00:01:00Z'));
   await p.goto(url);
   const key=id=>p.locator('#'+id).press('Enter'),tick=n=>p.clock.runFor(n);
   const state=async want=>a.equal(await p.getAttribute('#state','data-mode'),want);
   const log=()=>p.textContent('#log'),fill=(id,s)=>p.fill('#'+id,s);
   if(lang==='en')await p.selectOption('#language','en');
   const tr=lang==='tr',topic=tr?'Uzay':'Space',why=tr?'Neden?':'Why?';
   const trigger=async s=>{await fill('keyword',s);await key('go')};
   const ask=async q=>{
    await key('permit');await state('listening');await fill('text',q);
    await key('draft');await state('draft');await key('send');await state('waiting');
   };
   await state('asleep');a.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   await key('toggle');await state('off');await tick(2000);await key('toggle');await state('asleep');
   await trigger('Jarvis Jarvis');await state('asleep');
   await trigger(tr?'Merhaba Jarvis':'Hello Jarvis');await state('ready');
   await key('go');await state('ready');await tick(9999);await state('ready');await tick(1);await state('asleep');
   a.ok((await log()).includes('1 / 1 / 1'));
   await trigger('Jarvis');await p.evaluate(()=>document.querySelector('#permit').click());await state('ready');
   await ask(topic);await tick(700);await state('reading');await key('stop');await state('ready');
   await p.locator('#context').press('Space');await ask(why);await tick(700);await state('reading');
   a.ok((await log()).split('\n').filter(l=>l.includes(topic)).length===2);
   await tick(3300);await state('reading');await tick(700);await state('asleep');
   await trigger('Jarvis');await ask('retired');await tick(200);
   await p.selectOption('#profile','work');await state('asleep');await tick(5000);
   a.ok(!(await log()).includes(topic)&&!(await log()).includes('retired'));
   a.equal(await p.isChecked('#context'),false);a.equal(await p.inputValue('#text'),'');
   await trigger('Jarvis');await ask(why);await tick(700);
   a.ok((await log()).includes(tr?'Hangi konu':'Which topic'));
   await key('sleep');await state('asleep');await tick(1200);
   await trigger('Jarvis');await key('permit');await fill('text','private');await tick(15000);
   await state('asleep');a.equal(await p.inputValue('#text'),'');
   await trigger('Jarvis');await key('permit');await fill('text','hidden');
   await p.selectOption('#profile','personal');await state('asleep');a.equal(await p.inputValue('#text'),'');
   await trigger('Jarvis');await ask('delayed');await key('stop');await tick(800);await state('ready');
   a.ok(!(await log()).includes('delayed'));await key('sleep');await state('asleep');
   a.deepEqual(await p.evaluate(()=>attempts),[]);a.deepEqual(blocked,[]);
   console.log('PASS',b.version(),lang,width,'wake duplicate miss interrupt followup profile sleep reactivate revoked late=0 autoListen=0 mic=0 network=0');
   await ctx.close();
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
