'use strict';
const a=require('node:assert/strict');
const {chromium}=require('playwright-core');
const {join}=require('node:path');
const trial=require('./windows-interruption.cjs');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--js-flags=--jitless','--no-zygote','--disable-background-networking','--disable-gpu']});
 try{
  const origin='http://127.0.0.1:48321';
  const context=await browser.newContext({offline:true,locale:'tr-TR',serviceWorkers:'block',reducedMotion:'reduce'});
  const errors=[];
  context.setDefaultTimeout(120000);
  await context.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(url.origin!==origin){errors.push(url.origin);return route.abort()}
    if(url.pathname==='/api/status')return route.fulfill({json:{ai:false}});
    const file=url.pathname.slice(1)||'index.html';
    if(!/^[\w.-]+\.(js|css|html|svg|woff2)$/.test(file))return route.abort();
    return route.fulfill({path:join(__dirname,'../web',file)});
  });
  async function open(now,mode){
    const p=await context.newPage();
    p.on('pageerror',e=>errors.push(e.message));
    await p.addInitScript(({now,mode,key,sample,receipts})=>{
      Date.now=()=>now;
      sessionStorage.setItem('jarvis.community.v1.context','work:editor');
      if(mode==='start')localStorage.setItem(key,sample);
      if(mode==='corrupt')localStorage.setItem(receipts,'[');
      if(mode==='full'){
        const set=Storage.prototype.setItem;
        Storage.prototype.setItem=function(k,v){
          if(this===localStorage)throw new DOMException('full','QuotaExceededError');
          return set.call(this,k,v);
        };
      }
    },{now,mode,key:trial.key,sample:trial.sample,receipts:trial.receipts});
    await p.goto(origin);
    await p.waitForFunction(()=>document.getElementById('reminders').getAttribute('aria-busy')!=='true');
    a.deepEqual(errors,[]);
    const info=await p.textContent('#info');
    const warning=p.locator('[data-t="remNote"]');
    const warn=await warning.isVisible()&&/doğrulanamadı|could not be verified/.test(await warning.textContent());
    a.equal(await p.evaluate(k=>localStorage.getItem(k),trial.key),trial.sample);
    console.log(now,mode,info,warn);
    await p.close();
    return {info,warn};
  }
  a.equal((await open(2000,'start')).info,'Alpha');
  // Interrupt a load before the main script, then simulate a torn profile.
  const interrupted=await context.newPage();
  await interrupted.route('**/app.js',route=>route.abort('connectionreset'));
  await interrupted.goto(origin);
  a.equal(await interrupted.evaluate(()=>typeof checkAlarms),'undefined');
  const d=trial.disk();
  d.profile=await interrupted.evaluate(k=>localStorage.getItem(k),trial.key);
  trial.update(d,'stage');
  await interrupted.evaluate(k=>{
    sessionStorage.setItem('jarvis.community.v1.context','work:editor');
    localStorage.setItem(k,'{');
  },trial.key);
  await interrupted.close();
  const broken=await context.newPage();
  await broken.addInitScript(()=>sessionStorage.setItem('jarvis.community.v1.context','work:editor'));
  await broken.goto(origin);
  a.match(await broken.textContent('#answer'),/okunamadı|Could not read/);
  d.profile=await broken.evaluate(k=>localStorage.getItem(k),trial.key);
  a.equal(d.profile,'{');
  a.equal(await broken.evaluate(k=>localStorage.getItem(k),trial.receipts),'[[1,2000]]');
  a.equal(trial.restart(d),'ready');
  a.equal(d.profile,trial.sample);
  await broken.evaluate(([k,v])=>localStorage.setItem(k,v),[trial.key,d.profile]);
  await broken.close();
  console.log('Interrupted script / corrupt profile / simulated verified restore PASS');
  const full=await open(2300,'full');a.equal(full.info,'Beta');a.ok(full.warn);
  a.doesNotMatch((await open(2400,'free')).info,/Alpha|Beta/);
  a.doesNotMatch((await open(2500,'again')).info,/Alpha|Beta/);
  const damaged=await open(3000,'corrupt');a.equal(damaged.info,'Gamma');a.ok(damaged.warn);
  a.doesNotMatch((await open(3100,'end')).info,/Alpha|Beta|Gamma/);
  a.deepEqual(errors,[]);
  console.log('PASS quota Beta=1 corrupt Gamma=1');
  console.log('PASS',browser.version());
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
