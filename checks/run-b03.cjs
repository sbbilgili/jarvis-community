'use strict';
const a=require('node:assert/strict'),{chromium}=require('playwright-core');
const {pathToFileURL}=require('node:url'),path=require('node:path');
const url=pathToFileURL(path.resolve(__dirname,'../dist/Jarvis-Community-v'+require('../package.json').version+'-B03.html')).href;
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--disable-background-networking','--disable-gpu','--no-zygote']});
 try{
  for(const [lang,width] of [['tr',360],['en',1100]]){
   const ctx=await b.newContext({offline:true,serviceWorkers:'block',viewport:{width,height:900}});
   const p=await ctx.newPage(),blocked=[];
   p.setDefaultTimeout(60000);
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
   const messages=()=>p.locator('li').allTextContents();
   const scope=profile=>p.selectOption('#profile',profile);
   const seed=lang==='tr'?'Rüzgâr enerjisi':'Wind energy',why=lang==='tr'?'Neden?':'Why?';
   if(lang==='en')await key('lang');
   await state('idle');a.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   await p.fill('#question',seed);await key('send');await state('waiting');
   await tick(800);await state('reading');await key('stop');await state('idle');
   await p.evaluate(()=>document.querySelector('#listen').click());await state('idle');
   await key('listen');await state('listening');await p.fill('#speech',why);await key('insert');
   await state('idle');a.equal((await messages()).length,1);a.equal(await p.inputValue('#question'),why);
   await p.locator('#context').press('Space');await key('send');await tick(800);await state('reading');
   a.ok((await messages())[1].includes(seed));await tick(2200);await state('reading');await tick(800);await state('idle');
   await key('summary');await key('send');await tick(800);a.ok((await messages())[2].includes(seed));
   await p.keyboard.press('Escape');await state('idle');
   await p.fill('#question','retired');await key('send');await tick(400);await scope('work');
   a.equal(await p.inputValue('#question'),'');a.ok(!await p.isChecked('#context'));
   await key('why');await key('send');await tick(400);await state('waiting');a.deepEqual(await messages(),[]);
   await tick(400);const result=await messages();a.equal(result.length,1);
   a.ok(result[0].includes(lang==='tr'?'Hangi konudan':'Which topic'));a.ok(!result[0].includes(seed));
   await scope('personal');await tick(4000);await state('idle');a.deepEqual(await messages(),[]);
   await key('listen');await p.fill('#speech','expired');await tick(14999);await state('listening');
   await tick(1);await state('idle');a.equal(await p.inputValue('#speech'),'');
   await key('listen');await p.fill('#speech','private');await scope('work');await state('idle');
   a.equal(await p.inputValue('#speech'),'');await key('topic');await key('send');await key('lang');
   await tick(5000);a.deepEqual(await messages(),[]);await state('idle');
   a.deepEqual(await p.evaluate(()=>attempts),[]);a.deepEqual(blocked,[]);
   console.log('PASS',b.version(),lang,width,'context=3 interrupt=1 freshApproval=1 draftOnly=1 expiry=15000 late=0 profileLeak=0 autoListen=0 mic=0 network=0 persistentWrites=0');
   await ctx.close();
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
