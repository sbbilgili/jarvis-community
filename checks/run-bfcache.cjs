const {chromium}=require('playwright-core'),a=require('node:assert/strict');
const url=require('node:url').pathToFileURL(require('path').resolve(__dirname,'../dist/Jarvis-rc300-A03.html')).href;
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH,ignoreDefaultArgs:['--disable-back-forward-cache'],args:['--disable-gpu','--no-zygote','--disable-background-networking','--enable-features=BackForwardCache']});
 try{
 for(const lang of ['tr','en'])for(const i of [1,2]){
 const ctx=await b.newContext({offline:true,serviceWorkers:'block'}),p=await ctx.newPage();
 await p.addInitScript(()=>window.addEventListener('pageshow',e=>window.restored=e.persisted));
 await p.goto(url);await p.waitForSelector('#status[data-code=ready]',{state:'attached'});
 if(lang==='en')await p.click('#language');
 const f=p.frames()[1];await f.click('#access');await f.fill('#note','sample');
 await p.goto(url+'?next');await p.goBack({waitUntil:'commit',timeout:10000});
 await p.waitForTimeout(500);
 const hit=await p.evaluate(()=>window.restored);
 if(hit){a.ok(await p.isVisible('#stage [data-locked]'));console.log('PASS',lang,i,'persisted=true')}
 else console.log('OPEN',lang,i,'navigation reloaded document');
 await ctx.close();
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
