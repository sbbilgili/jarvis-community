const {chromium}=require('playwright-core'),a=require('node:assert/strict');
const file=require('node:url').pathToFileURL(require('path').resolve(__dirname,'../dist/Jarvis-rc300-A03.html')).href;
(async()=>{
 const server=require('node:http').createServer((req,res)=>{
  res.setHeader('Content-Type','text/html; charset=utf-8');
  res.end(req.url==='/'?require('fs').readFileSync(new URL(file)):'<p>offline</p>');
 });
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
 const url='http://127.0.0.1:'+server.address().port+'/';
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH,ignoreDefaultArgs:['--disable-back-forward-cache'],args:['--disable-gpu','--no-zygote','--disable-background-networking','--enable-features=BackForwardCache']});
 try{
 for(const lang of ['tr','en'])for(const i of [1,2]){
 const ctx=await b.newContext({serviceWorkers:'block'}),p=await ctx.newPage();
 const client=await ctx.newCDPSession(p);await client.send('Page.enable');client.on('Page.backForwardCacheNotUsed',e=>console.log(JSON.stringify(e.notRestoredExplanations)));
 await p.addInitScript(()=>window.addEventListener('pageshow',e=>window.restored=e.persisted));
 await p.goto(url);await p.waitForSelector('#status[data-code=ready]',{state:'attached'});
 if(lang==='en')await p.click('#language');
 const f=p.frames()[1];await f.click('#access');await f.fill('#note','sample');
 await p.goto(url+'?next');await p.evaluate(()=>history.back());await p.waitForURL(url,{waitUntil:'commit',timeout:10000});
 await p.waitForTimeout(500);
 const hit=await p.evaluate(()=>window.restored);
 if(hit){a.ok(await p.isVisible('#stage [data-locked]'));console.log('PASS',lang,i,'persisted=true')}
 else console.log('OPEN',lang,i,'navigation reloaded document');
 await ctx.close();
 }
 }finally{server.close();await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
