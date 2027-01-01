'use strict';
const a=require('node:assert/strict'),{chromium}=require('playwright-core');
const {pathToFileURL}=require('node:url'),path=require('node:path');
const url=pathToFileURL(path.resolve(__dirname,'../dist/Jarvis-Community-v'+require('../package.json').version+'-B01-B03.html')).href;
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
   if(lang==='en')await key('lang');
   const topic=lang==='tr'?'Rüzgâr':'Wind',why=lang==='tr'?'Neden?':'Why?';
   const choose=(id,v)=>p.selectOption('#'+id,v),history=()=>p.locator('#log li').allTextContents();
   const wake=async()=>{await tick(1201);await key('wake');await state('ready')};
   const ask=async(text,include=false)=>{
    await key('approve');await state('listening');await p.fill('#text',text);
    a.equal(await p.isChecked('#context'),false);
    if(include)await p.locator('#context').press('Space');
    await key('send');await state('waiting');a.ok(await p.isDisabled('#send'));
   };
   await state('asleep');a.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   await wake();await p.evaluate(()=>document.querySelector('#approve').click());await state('ready');
   await ask(topic);await tick(850);await state('reading');await key('stop');await state('ready');
   await choose('scenario','slow');await ask(why,true);await tick(300);await choose('model','B');
   await state('asleep');a.equal((await history()).length,1);a.ok(await p.isDisabled('#approve'));
   await choose('scenario','normal');await wake();await ask(why,true);await tick(850);await state('reading');
   const saved=await history();a.equal(saved.length,2);a.ok(saved[1].includes('B · ')&&saved[1].includes(topic.toLocaleUpperCase(lang)));
   await tick(3000);await state('reading');a.deepEqual(await history(),saved);await tick(1000);await state('asleep');
   await choose('scenario','slow');await wake();await ask('timeout',true);
   await tick(3009);await state('waiting');await tick(1);await state('asleep');
   a.match(await p.textContent('#notice'),/Zaman aşımı|Timed out/);
   await tick(2100);a.deepEqual(await history(),saved);
   await choose('scenario','error');await wake();await ask('error');await tick(850);await state('asleep');a.deepEqual(await history(),saved);
   await choose('scenario','slow');await wake();await ask('hidden');
   await p.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'));delete document.hidden});
   await tick(5100);await state('asleep');a.deepEqual(await history(),saved);
   await wake();await key('approve');await p.fill('#text','private');await key('sleep');await state('asleep');a.equal(await p.inputValue('#text'),'');
   await wake();await ask('old profile',true);await choose('profile','work');await tick(5100);await state('asleep');
   a.deepEqual(await history(),[]);a.equal(await p.inputValue('#model'),'A');a.equal(await p.inputValue('#scenario'),'normal');
   await wake();await ask(why);await tick(850);await state('reading');a.ok((await history())[0].includes(lang==='tr'?'Hangi konu':'Which topic'));
   await choose('profile','personal');await tick(4100);a.deepEqual(await history(),[]);
   await wake();await key('approve');await tick(15000);await state('asleep');a.ok(await p.isDisabled('#send'));
   await key('toggle');await state('off');a.ok(await p.isDisabled('#wake'));await key('toggle');await state('asleep');
   a.deepEqual(await p.evaluate(()=>attempts),[]);a.deepEqual(blocked,[]);
   console.log('PASS',b.version(),lang,width,'switch=A>B explicitContext=1 timeout=3000 late=0 duplicate=0 interrupt=1 hidden=1 sleep=1 profileLeak=0 autoListen=0 mic=0 network=0');
   await ctx.close();
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
