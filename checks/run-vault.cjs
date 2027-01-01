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
 await p.click('#pairList');await auth(p);await p.locator('#savedPair').press('End');
 await p.waitForFunction(()=>document.querySelector('#merged').textContent.includes('legacy note'));
 a.ok((await p.innerText('#merged')).includes('third note'));await p.click('#dx');
 await p.fill('#dp',pw);await p.fill('#thirdPw',peer);await p.click('#sendLinked');await p.click('#mergeConfirm');
 await p.waitForFunction(()=>/ready|hazır/.test(document.querySelector('#dm').textContent));
 const last=JSON.parse(await snapshot());for(const k in after)a.equal(last[k],after[k]);
 await ctx.close();await start();await p.goto(require('node:url').pathToFileURL(path.resolve(process.argv[2])).href);await ready();
 await p.selectOption('#destination','third');await action('load',peer);a.equal(await f.inputValue('#note'),'legacy note');
 console.log('PASS',lang,'vault cancel tabs restart read second transfer');
 }finally{await ctx?.close();fs.rmSync(dir,{recursive:true,force:true,maxRetries:3})}
}
})().catch(e=>{console.error(e);process.exitCode=1});
