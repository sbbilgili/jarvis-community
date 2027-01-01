const {chromium}=require('playwright-core'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const url=require('node:url').pathToFileURL(path.resolve(__dirname,'../dist/Jarvis-rc300-A03.html')).href;
(async()=>{
for(const lang of ['tr','en']){
 const dir=fs.mkdtempSync('/tmp/persist279-'),pw='sample-secret-279';let ctx,p,f;
 const start=async()=>{ctx=await chromium.launchPersistentContext(dir,{offline:true,executablePath:process.env.CHROME_PATH,args:['--disable-gpu','--no-zygote','--disable-background-networking']});p=ctx.pages()[0];p.setDefaultTimeout(15000);p.on('pageerror',e=>console.log(e.message));await p.goto(url);await ready()};
 async function ready(){await p.waitForSelector('#status[data-code=ready]',{state:'attached'});if(lang==='en')await p.click('#language');f=p.frames()[1];await f.click('#access');await p.click('#ds')}
 const action=async op=>{await p.fill('#dp',pw);await p.click('#d'+op);await p.waitForSelector('#dc:visible');await p.click('#dc');await p.waitForFunction(()=>['Done','Tamamlandı'].includes(document.querySelector('#dm').textContent))};
 try{
 await start();await f.fill('#note','Test kayıt\nPrivate');await f.fill('#task','Coast');await action('save');
 const saved=await p.evaluate(()=>JSON.stringify(localStorage));a.ok(!saved.includes('Private')&&!saved.includes(pw));
 await p.reload();await ready();await action('load');a.equal(await f.inputValue('#task'),'Coast');
 await ctx.close();await start();await action('load');a.equal(await f.inputValue('#note'),'Test kayıt\nPrivate');a.equal(await p.evaluate(()=>JSON.stringify(localStorage)),saved);
 await action('delete');a.equal(await p.evaluate(()=>localStorage.length),0);
 console.log('PASS',lang,'reload process-restart encrypted explicit delete');
 }finally{await ctx?.close();fs.rmSync(dir,{recursive:true,force:true,maxRetries:3})}
}
})().catch(e=>{console.error(e);process.exitCode=1});
