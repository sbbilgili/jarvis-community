'use strict';
const a=require('node:assert/strict'),{chromium}=require('playwright-core'),path=require('node:path');
const url=require('node:url').pathToFileURL(path.join(__dirname,'../dist/Jarvis-rc300-A03.html')).href;
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--disable-gpu','--no-zygote','--disable-background-networking','--disable-dev-shm-usage','--js-flags=--jitless']});
 try{
 for(const [lang,width] of [['tr',360],['en',1200]]){
  const ctx=await b.newContext({offline:true,serviceWorkers:'block',viewport:{width,height:910}});
  const p=await ctx.newPage(),pw='demo-personal-300',work='work-example-300',errors=[];
  const watch=page=>{
   page.setDefaultTimeout(120000);
   page.on('request',r=>{if(r.url()!==url)errors.push(r.url())});page.on('pageerror',e=>errors.push(e.message));
  };
  watch(p);
  const key=(page,id)=>page.locator('#'+id).press('Enter');
  const wait=async(page,code)=>{
   await page.waitForFunction(want=>[want,'error'].includes(document.querySelector('#message').dataset.code),code);
   a.equal(await page.locator('#message').getAttribute('data-code'),code,await page.locator('#message').innerText());
  };
  async function open(page){
   await page.goto(url);await page.waitForSelector('#status[data-code=ready]',{state:'attached'});
   if(lang==='en')await key(page,'language');await key(page,'archiveLabel');await page.waitForSelector('#pick');
  }
  await p.goto(url);await p.waitForSelector('#status[data-code=ready]',{state:'attached'});
  await p.evaluate(async({pw,work})=>{
   const create=profile=>JarvisCollection.create({profile,local:localStorage,crypto,locks:navigator.locks,fresh:()=>true});
   const s=create('personal'),w=create('work');
   const put=(s,task,note,pass)=>s.confirm(s.preview('save',{task,note,at:null,reminder:''}),true,pass);
   await put(s,'Survey','Original',pw);s.select(-1);await put(s,'Deleted','Do not revive',pw);await put(w,'Private work','work only',work);
   const v=JarvisVersions.create({latest:300,local:localStorage,locks:navigator.locks});
   await v.commit(await v.preview(273,r=>r.profile==='personal'?2:1),true,()=>true);
   s.select(0);await put(s,'Survey','Edited',pw);s.select(1);await s.confirm(s.preview('forget'),true,pw);
   s.select(-1);await put(s,'Added','Later',pw);
  },{pw,work});
  await open(p);
  const snapshot=()=>p.evaluate(()=>[localStorage.getItem(JarvisVersions.slot),...JarvisVersions.profiles.map(id=>localStorage.getItem(JarvisVersions.key(id)))]);
  const old=await snapshot();
  const review=async(page,action='recover',pass=pw,expected=action)=>{
   await page.fill('#archivePass',pass);await key(page,action);await wait(page,expected);
  };
  await review(p,'recover',work,'error');a.deepEqual(await snapshot(),old);
  // Inject local failures into an isolated browser profile. Verify exact storage equality.
  await p.evaluate(()=>{
   window.oldWrite=Storage.prototype.setItem;
   Storage.prototype.setItem=function(k,v){
    if(k===JarvisVersions.key('personal'))throw new DOMException('quota','QuotaExceededError');
    window.oldWrite.call(this,k,v);
   };
  });
  await review(p);await p.locator('#rows input').first().check();await key(p,'confirmRecovery');await wait(p,'error');
  a.deepEqual(await snapshot(),old);
  await p.evaluate(()=>{Storage.prototype.setItem=window.oldWrite});
  await review(p);await p.locator('#rows input').first().check();
  await p.keyboard.press('Escape');a.ok(await p.isHidden('#confirmRecovery'));a.deepEqual(await snapshot(),old);
  await p.evaluate(()=>{
   const slot=JarvisVersions.slot,j=JSON.parse(localStorage.getItem(slot));
   j.backup[0].raw='m2.v1.damaged';localStorage.setItem(slot,JSON.stringify(j));
  });
  const broken=await snapshot();await review(p,'recover',pw,'error');a.deepEqual(await snapshot(),broken);
  await review(p,'clean',work,'error');a.deepEqual(await snapshot(),broken);
  await review(p,'clean');await key(p,'abortRecovery');a.deepEqual(await snapshot(),broken);
  await review(p,'clean');await key(p,'confirmRecovery');await wait(p,'done');
  const clean=await snapshot(),meta=JSON.parse(clean[0]);
  a.equal(meta.backup[0].raw,null);a.deepEqual(meta.backup[1],JSON.parse(old[0]).backup[1]);
  a.deepEqual(clean.slice(1),old.slice(1));
  await p.evaluate(v=>localStorage.setItem(JarvisVersions.slot,v),old[0]);await open(p);
  await review(p,'clean',pw,'error');
  a.deepEqual(await snapshot(),old);
  await review(p);const text=await p.innerText('#rows');
  a.ok(text.includes('Original')&&text.includes('Edited')&&text.includes('Deleted')&&!text.includes('work only'));
  a.ok(await p.isDisabled('#confirmRecovery'));await p.locator('#rows input').first().check();await key(p,'abortRecovery');
  a.deepEqual(await snapshot(),old);
  await review(p);await p.locator('#rows input').first().check();
  await p.evaluate(()=>document.querySelector('#confirmRecovery').click());a.deepEqual(await snapshot(),old);
  a.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await key(p,'confirmRecovery');await wait(p,'done');
  const saved=await snapshot();a.equal(old[2],saved[2]);a.equal(old[0],saved[0]);a.notEqual(old[1],saved[1]);
  const notes=await p.evaluate(async pw=>{
   const s=JarvisCollection.create({profile:'personal',local:localStorage,crypto,locks:navigator.locks,fresh:()=>true});
   await s.recall(pw);return s.state().items.map(r=>r.note);
  },pw);
  a.deepEqual(notes,['Edited','Later','Original']);
  await review(p);a.ok(await p.locator('#rows input').first().isDisabled());
  a.ok(await p.isDisabled('#confirmRecovery'));a.deepEqual(await snapshot(),saved);await key(p,'abortRecovery');
  await review(p,'erase');await key(p,'abortRecovery');a.deepEqual(await snapshot(),saved);
  const q=await ctx.newPage();watch(q);await open(q);
  await review(p,'erase');await review(q,'erase');
  await Promise.allSettled([p,q].map(page=>page.locator('#confirmRecovery').press('Enter',{timeout:10000})));
  await p.waitForFunction(()=>JSON.parse(localStorage.getItem(JarvisVersions.slot)).backup[0].raw===null);
  const after=await snapshot(),j=JSON.parse(after[0]);a.deepEqual(after.slice(1),saved.slice(1));a.equal(j.active,273);
  a.deepEqual(j.backup[1],JSON.parse(old[0]).backup[1]);a.equal(j.backup[0].seen,null);
  await q.close();await open(p);a.equal(await p.inputValue('#pick'),'work');
  await review(p,'recover',work);a.ok((await p.innerText('#rows')).includes('work only'));
  a.deepEqual(errors,[]);console.log('PASS',lang,width,'clean=1 repeat=0 quota interrupted corrupt password cancel selective conflict kept=3 deleted=absent erase tabs=2 profile=isolated reload external=0');
  await ctx.close();
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
