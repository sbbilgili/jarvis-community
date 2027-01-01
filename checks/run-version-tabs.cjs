'use strict';
const a=require('node:assert/strict'),{chromium}=require('playwright-core'),path=require('node:path');
const url=require('node:url').pathToFileURL(path.join(__dirname,'../dist/Jarvis-rc300-A03.html')).href;
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--disable-gpu','--no-zygote','--disable-background-networking','--disable-dev-shm-usage','--js-flags=--jitless']});
 try{
  const ctx=await b.newContext({offline:true,serviceWorkers:'block'});
  const pages=[await ctx.newPage(),await ctx.newPage()];
  let writes=0;const errors=[];
  await ctx.exposeFunction('trackReleaseWrite',()=>{writes++});
  await ctx.addInitScript(()=>{
   const put=Storage.prototype.setItem;
   Storage.prototype.setItem=function(k,v){put.call(this,k,v);if(k==='jarvis.lab.release.v1')window.trackReleaseWrite()};
  });
  for(const [i,page] of pages.entries()){
   page.setDefaultTimeout(120000);
   page.on('request',r=>{if(r.url()!==url)errors.push(r.url())});page.on('pageerror',e=>errors.push(e.message));
   await page.goto(url);await page.waitForSelector('#status[data-code=ready]',{state:'attached'});
   if(i)await page.locator('#language').press('Enter');
   await page.locator('#caption').press('Enter');
   await page.selectOption('#target',i?'271':'272');
   await page.locator('#review').press('Enter');await page.waitForSelector('#apply:visible');
  }
  await Promise.allSettled(pages.map(page=>page.locator('#apply').press('Enter',{timeout:10000})));
  for(const page of pages)await page.waitForFunction(()=>document.querySelector('iframe:not([hidden])')?.dataset.version===String(JSON.parse(localStorage.getItem('jarvis.lab.release.v1'))?.active));
  const active=await Promise.all(pages.map(page=>page.getAttribute('iframe:not([hidden])','data-version')));
  a.ok(['271','272'].includes(active[0]));a.equal(active[1],active[0]);a.equal(writes,1);a.deepEqual(errors,[]);
  console.log('PASS two tabs, one release write, consistent active version',active[0],'external=0');
  await ctx.close();
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
