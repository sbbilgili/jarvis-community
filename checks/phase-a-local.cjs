'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright-core');
const root=path.resolve(__dirname,'..');
const directory=pathToFileURL(path.join(root,'web')+path.sep).href;
(async()=>{
 const cmd=fs.readFileSync(path.join(root,'BASLAT.cmd'),'utf8');
 for(const part of ['cd /d "%~dp0"','>= 20','web\\index.html','node server.mjs --open'])assert.ok(cmd.includes(part));
 for(const file of ['web/index.html','server.mjs'])assert.ok(fs.statSync(path.join(root,file)).isFile());
 console.log('PASS W03 launcher references only; Windows execution deferred');
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--js-flags=--jitless','--no-zygote','--disable-gpu','--disable-background-networking','--disable-sync']});
 try{
  for(const lang of ['tr','en']){
   const ctx=await browser.newContext({offline:true,serviceWorkers:'block',reducedMotion:'reduce'});
   try{
    const faults=[];
    await ctx.route('**/*',r=>{
      if(r.request().url().startsWith(directory)&&r.request().method()==='GET')return r.continue();
      faults.push('unexpected request');return r.abort();
    });
    await ctx.addInitScript(lang=>{
      localStorage.setItem('jarvis.community.lang',lang);
      window.fixture={spoken:[],inputs:[],aborts:0};
      Object.defineProperty(window,'webkitSpeechRecognition',{value:undefined});
      Object.defineProperty(window,'SpeechRecognition',{value:undefined});
      window.SpeechSynthesisUtterance=class{constructor(text){this.text=text}};
      Object.defineProperty(window,'speechSynthesis',{value:Object.assign(new EventTarget(),{
        getVoices:()=>[{lang:lang==='tr'?'tr-TR':'en-US',localService:true}],
        speak(u){fixture.spoken.push(u.text);u.onstart();u.onend()},cancel(){}
      })});
    },lang);
    const p=await ctx.newPage();
    p.setDefaultTimeout(120000);
    p.on('pageerror',e=>faults.push(e.message));
    await p.goto(directory+'index.html');
    const report=await p.evaluate(()=>{
      const $=id=>document.getElementById(id);
      $('sound').click();$('clock').click();
      const heading=$('headline').textContent;
      return [document.documentElement.lang,fixture.spoken.length,!!heading&&fixture.spoken.at(-1)?.includes(heading),typeof window.SpeechRecognition];
    });
    assert.deepEqual(report,[lang,2,true,'undefined']);
    assert.deepEqual(faults,[]);
    console.log('PASS W03 file launch W07 simulated output without recognition',lang);
   }finally{await ctx.close()}
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
