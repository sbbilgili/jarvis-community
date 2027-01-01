const {chromium}=require('playwright-core'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const url=require('node:url').pathToFileURL(path.resolve(__dirname,'../dist/Jarvis-rc300-A03.html')).href;
(async()=>{
for(const lang of ['tr','en']){
 const dir=fs.mkdtempSync('/tmp/persist279-'),pw='sample-secret-279';let ctx,p,f;
 const start=async()=>{ctx=await chromium.launchPersistentContext(dir,{offline:true,executablePath:process.env.CHROME_PATH,args:['--disable-gpu','--no-zygote','--disable-background-networking']});p=ctx.pages()[0];p.setDefaultTimeout(60000);p.on('pageerror',e=>console.log(e.message));await p.goto(url);await ready()};
 async function ready(){await p.waitForSelector('#status[data-code=ready]',{state:'attached'});if(lang==='en')await p.click('#language');f=p.frames()[1];await f.click('#access');await p.click('#ds')}
 const action=async (op,key=pw)=>{await p.fill('#dp',key);await p.click('#d'+op);await p.waitForSelector('#dc:visible');await p.click('#dc');await p.waitForFunction(()=>['Done','Tamamlandı'].includes(document.querySelector('#dm').textContent))};
 const peer='other-secret-285',snapshot=()=>p.evaluate(()=>JSON.stringify(localStorage));
 async function preview(side='third'){
  await p.fill('#dp',pw);await p.fill('#peer',peer);await p.fill('#thirdPw',peer);await p.click('#compare');
  for(const k of ['task','note','text','at','rem'])await p.selectOption('#pick'+k,k==='note'?side:'main');
  await p.click('#mergePreview');await p.waitForSelector('#mergeConfirm:visible');
 }
 try{
 await start();
 await f.fill('#task','main task');await f.fill('#note','third note');await action('save');
 for(const slot of ["copy","third"]){await p.selectOption("#destination",slot);await f.fill("#note",slot);await action("save",peer)}
 const original=JSON.parse(await snapshot());
 await p.fill('#dp',pw);await p.fill('#thirdPw',peer);await p.click('#sendLinked');await p.click('#mergeConfirm');
 await p.waitForFunction(()=>/ready|hazır/.test(document.querySelector('#dm').textContent));
 const final=JSON.parse(await snapshot());for(const k in original)a.equal(final[k],original[k]);
 await ctx.close();await start();await p.goto(require('node:url').pathToFileURL(path.resolve(process.argv[2])).href);await ready();
 await p.selectOption('#destination','third');await action('load',peer);
 a.equal(await f.inputValue('#note'),'third note');a.deepEqual(JSON.parse(await snapshot()),final);
 await f.fill('#note','legacy note');await p.selectOption('#destination','copy');await action('save',peer);
 await ctx.close();await start();await action('load');await f.fill('#task','recent task');await action('save');
 const saved=JSON.parse(await snapshot());
 for(const button of ['dx','mergeConfirm']){
 await p.fill('#dp',pw);await p.fill('#peer',peer);await p.fill('#thirdPw',peer);await p.click('#readLinked');
 for(const k of ['task','note','text','rem','at'])await p.selectOption('#pick'+k,k==='note'?'copy':'main');
 await p.click('#mergePreview');await p.waitForSelector('#mergeConfirm:visible');await p.click('#'+button);
 if(button==='dx')a.deepEqual(JSON.parse(await snapshot()),saved);
 }
 await p.waitForFunction(()=>/updated|güncellendi/.test(document.querySelector('#dm').textContent));
 await ctx.close();await start();await action('load');a.equal(await f.inputValue('#note'),'legacy note');a.equal(await f.inputValue('#task'),'recent task');
 const now=JSON.parse(await snapshot());for(const k in saved)if(k.endsWith('.third')||k.endsWith('.conflict'))a.equal(now[k],saved[k]);
 const auth=async page=>{await page.fill('#dp',pw);await page.fill('#peer',peer);await page.fill('#thirdPw',peer)};
 const archive=async page=>{await auth(page);await page.click('#archivePair');await page.waitForSelector('#vaultOK:visible')};
 await archive(p);await p.click('#dx');a.deepEqual(JSON.parse(await snapshot()),now);
 const first=p;p=await ctx.newPage();await p.goto(url);await ready();const second=p;
 await archive(second);p=first;await archive(first);await first.click('#vaultOK');
 await first.waitForFunction(()=>/verified|doğrulandı/.test(document.querySelector('#dm').textContent));
 await second.waitForSelector('#vaultOK',{state:'hidden'});
 const after=JSON.parse(await snapshot());
 a.equal(Object.keys(after).filter(k=>k.includes('.archive.')&&k.includes('exchange')).length,1);
 for(const k in now)if(!k.includes('.exchange.'))a.equal(now[k],after[k]);
 await ctx.close();await start();
 const key=Object.keys(after).find(k=>k.includes('.archive.')&&k.includes('exchange'));
 await p.evaluate(k=>{localStorage[k+'-dup']=localStorage[k];localStorage[k+'-bad']='{';localStorage[k+'-missing']=''},key);
 const fixture=JSON.parse(await snapshot());
 await auth(p);await p.click('#auditPair');
 await p.waitForFunction(()=>/Mükerrer 1|Duplicates 1/.test(document.querySelector('#dm').textContent));
 const summary=await p.innerText('#dm');
 for(const word of lang==='tr'?['Sağlam 1','Bozuk 2','Eksik 1']:['Verified 1','Broken 2','Incomplete 1'])a.ok(summary.includes(word),summary);
 a.deepEqual(JSON.parse(await snapshot()),fixture);
 await p.evaluate(k=>{for(const suffix of ['-dup','-bad','-missing'])localStorage.removeItem(k+suffix)},key);
 await p.click('#dx');console.log('PASS '+lang+' audit mixed read-only');
 const root=key.slice(0,key.lastIndexOf('.')+1);
 await p.evaluate(root=>{
  for(let i=0;i<55;i++)localStorage[root+'z'+i]='{}';
  const digest=crypto.subtle.digest.bind(crypto.subtle);
  let release;
  const gate=new Promise(r=>release=r);
  window.finishGate=()=>{crypto.subtle.digest=digest;release()};
  crypto.subtle.digest=async(...args)=>{window.hitGate=true;await gate;return digest(...args)};
 },root);
 const pinned=await snapshot();
 await auth(p);await p.click('#auditPair');await p.waitForFunction(()=>window.hitGate);
 await p.click('#auditCancel');a.ok(await p.isHidden('#auditNext'));
 a.match(await p.innerText('#dm'),/iptal|cancelled/);
 await p.evaluate(()=>window.finishGate());
 await auth(p);await p.click('#auditPair');await p.waitForSelector('#auditNav:visible');
 a.equal(await p.innerText('#auditRange'),'1–25 / 56');
 await p.click('#auditMore');a.equal(await p.innerText('#auditRange'),'26–50 / 56');
 await p.click('#auditMore');a.equal(await p.innerText('#auditRange'),'51–56 / 56');
 a.ok(await p.isDisabled('#auditMore'));await p.click('#auditPrev');
 a.equal(await p.innerText('#auditRange'),'26–50 / 56');
 a.equal(await snapshot(),pinned);await p.click('#dx');
 a.ok(await p.isHidden('#auditNav'));a.equal(await p.innerText('#merged'),'');
 await p.evaluate(root=>{for(let i=0;i<55;i++)localStorage.removeItem(root+'z'+i)},root);
 console.log('PASS '+lang+' cancel gate stale discarded restart pages 25 25 6 no writes');
 await p.evaluate(root=>{for(let i=0;i<5;i++)localStorage[root+'!'+i]='{}'},root);
 const large=JSON.parse(await snapshot());
 const begin=async()=>{await auth(p);await p.click('#auditPair');await p.waitForSelector('#auditNext:visible')};
 await begin();
 a.ok((await p.innerText('#dm')).includes('5/6'));
 await auth(p);await p.fill('#peer','other-wrong-secret');await p.click('#auditNext');
 await p.waitForSelector('#auditRetry:visible');
 a.equal(await p.inputValue('#peer'),'');
 await auth(p);await p.click('#auditRetry');
 await p.waitForFunction(()=>/Sağlam 1|Verified 1/.test(document.querySelector('#dm').textContent));
 a.ok((await p.innerText('#dm')).includes('6/6'));
 a.deepEqual(JSON.parse(await snapshot()),large);
 await begin();
 await p.evaluate(()=>{
  Object.defineProperty(document,'hidden',{configurable:true,value:true});
  document.dispatchEvent(new Event('visibilitychange'));delete document.hidden;
 });
 a.equal(await p.innerText('#merged'),'');a.ok(await p.isHidden('#auditNext'));
 await ctx.close();await start();
 await begin();await f.click('#access');
 a.equal(await p.innerText('#merged'),'');a.ok(await p.isHidden('#auditNext'));
 await ctx.close();await start();await begin();
 const sibling=await ctx.newPage();await sibling.goto(url);
 await sibling.evaluate(root=>localStorage.setItem(root+'!other','{}'),root);
 await p.waitForSelector('#auditNext',{state:'hidden'});a.equal(await p.innerText('#merged'),'');
 await sibling.close();
 await p.evaluate(root=>{for(const k of Object.keys(localStorage))if(k.startsWith(root+'!'))localStorage.removeItem(k)},root);
 a.deepEqual(JSON.parse(await snapshot()),after);
 console.log('PASS '+lang+' groups next retry revoke storage read-only');
 await p.click('#pairList');await auth(p);await p.locator('#savedPair').press('End');
 await p.waitForFunction(()=>document.querySelector('#merged').textContent.includes('legacy note'));
 a.ok((await p.innerText('#merged')).includes('third note'));await p.click('#dx');
 const select=async page=>{await page.click('#restorePair');await auth(page);await page.locator('#savedPair').press('End')};
 const prepare=async page=>{await select(page);await page.waitForSelector('#vaultOK:visible')};
 const confirmRestore=async page=>{await page.click('#vaultOK');await page.waitForFunction(()=>/restored|geri yüklendi/.test(document.querySelector('#dm').textContent))};
 await prepare(p);await p.click('#dx');a.deepEqual(JSON.parse(await snapshot()),after);
 await prepare(p);
 await p.evaluate(()=>{
  const put=Storage.prototype.setItem;
  Storage.prototype.setItem=function(k,v){
   if(k.endsWith('.third')&&k.includes('.exchange.'))throw new DOMException('quota','QuotaExceededError');
   return put.call(this,k,v);
  };
 });
 await p.click('#vaultOK');await p.waitForFunction(()=>/Incomplete|tamamlanamadı/.test(document.querySelector('#dm').textContent));
 const partial=JSON.parse(await snapshot());
 a.ok(Object.keys(partial).some(k=>k.includes('.exchange.')&&k.endsWith('.conflict')));
 a.ok(!Object.keys(partial).some(k=>k.includes('.exchange.')&&k.endsWith('.third')));
 await ctx.close();await start();
 const primary=p;p=await ctx.newPage();await p.goto(url);await ready();const rival=p;
 await prepare(rival);p=primary;await prepare(p);
 a.match(await p.innerText('#merged'),/Yarım|Resume/);
 await confirmRestore(p);await rival.waitForSelector('#vaultOK',{state:'hidden'});
 await ctx.close();await start();
 const restored=JSON.parse(await snapshot());
 for(const key in now)a.equal(restored[key],now[key]);
 await select(p);await p.waitForFunction(()=>/occupied|dolu/.test(document.querySelector('#dm').textContent));
 a.deepEqual(JSON.parse(await snapshot()),restored);
 await archive(p);await p.click('#vaultOK');await p.waitForFunction(()=>/verified|doğrulandı/.test(document.querySelector('#dm').textContent));
 a.deepEqual(JSON.parse(await snapshot()),after);
 await prepare(p);await confirmRestore(p);
 await ctx.close();await start();await p.goto(require('node:url').pathToFileURL(path.resolve(process.argv[2])).href);await ready();
 await p.selectOption('#destination','third');await action('load',peer);a.equal(await f.inputValue('#note'),'third note');
 console.log('PASS',lang,'restore interrupted resume tabs occupied no duplicate restart');
 }finally{await ctx?.close();fs.rmSync(dir,{recursive:true,force:true,maxRetries:3})}
}
})().catch(e=>{console.error(e);process.exitCode=1});
