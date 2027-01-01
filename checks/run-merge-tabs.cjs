const {chromium}=require('playwright-core'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const url=require('node:url').pathToFileURL(path.resolve(__dirname,'../dist/Jarvis-rc300-A03.html')).href;
(async()=>{
for(const lang of ['tr','en']){
 const dir=fs.mkdtempSync('/tmp/persist279-'),pw='sample-secret-279';let ctx,p,f;
 const start=async()=>{ctx=await chromium.launchPersistentContext(dir,{offline:true,executablePath:process.env.CHROME_PATH,args:['--disable-gpu','--no-zygote','--disable-background-networking']});p=ctx.pages()[0];p.setDefaultTimeout(15000);p.on('pageerror',e=>console.log(e.message));await p.goto(url);await ready()};
 async function ready(){await p.waitForSelector('#status[data-code=ready]',{state:'attached'});if(lang==='en')await p.click('#language');f=p.frames()[1];await f.click('#access');await p.click('#ds')}
 const action=async (op,key=pw)=>{await p.fill('#dp',key);await p.click('#d'+op);await p.waitForSelector('#dc:visible');await p.click('#dc');await p.waitForFunction(()=>['Done','Tamamlandı'].includes(document.querySelector('#dm').textContent))};
 const peer='other-secret-285',snapshot=()=>p.evaluate(()=>JSON.stringify(localStorage));
 async function preview(){
  await p.fill('#dp',pw);await p.fill('#peer',peer);await p.click('#compare');
  for(const k of ['task','note','text','at','rem'])await p.selectOption('#pick'+k,k==='note'?'copy':'main');
  await p.click('#mergePreview');await p.waitForSelector('#mergeConfirm:visible');
 }
 try{
 await start();
 for(const name of ['main','copy','third']){
  await p.selectOption('#destination',name);await f.fill('#task',name+' task');await f.fill('#note',name+' note');await action('save',name==='main'?pw:peer);
 }
 const before=await snapshot();await preview();await p.click('#dx');a.equal(await snapshot(),before);
 const tab=await ctx.newPage();await tab.goto(url);
 for(const suffix of ['', '.conflict']){
  await preview();
  const key='jarvis.lab.draft.v1.personal'+suffix;
  const raw=await tab.evaluate(k=>{const old=localStorage.getItem(k);localStorage.removeItem(k);return old},key);
  a.ok(raw);await p.waitForSelector('#mergeConfirm',{state:'hidden'});
  a.equal(await p.locator('#choices').textContent(),'');
  a.equal(await p.evaluate(k=>localStorage.getItem(k),key),null);
  await tab.evaluate(([k,v])=>localStorage.setItem(k,v),[key,raw]);
  await p.waitForFunction(()=>document.querySelector('#choices').textContent==='');
 }
 a.deepEqual(JSON.parse(await snapshot()),JSON.parse(before));console.log('PASS',lang,'two tabs main and copy invalidated');
 }finally{await ctx?.close();fs.rmSync(dir,{recursive:true,force:true,maxRetries:3})}
}
})().catch(e=>{console.error(e);process.exitCode=1});
