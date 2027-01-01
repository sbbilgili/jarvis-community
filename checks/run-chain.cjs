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
 for(const name of ['main','copy','third']){
  await p.selectOption('#destination',name);await f.fill('#task',name+' task');await f.fill('#note',name+' note');await action('save',name==='main'?pw:peer);
 }
 const before=await snapshot();await preview();await p.click('#dx');a.equal(await snapshot(),before);
 await preview();await p.click('#mergeConfirm');await p.waitForFunction(()=>document.querySelector('#dm').textContent.includes('updated')||document.querySelector('#dm').textContent.includes('güncellendi'));
 const after=await snapshot();a.notEqual(after,before);a.equal(Object.keys(JSON.parse(before)).filter(k=>JSON.parse(before)[k]!==JSON.parse(after)[k]).length,1);
 await ctx.close();await start();await action('load');a.equal(await f.inputValue('#task'),'main task');a.equal(await f.inputValue('#note'),'third note');
 for(const name of ['copy','third']){
 await p.reload();await ready();await p.selectOption('#destination',name);await action('load',peer);a.equal(await f.inputValue('#task'),name+' task');
 }
 await p.reload();await ready();await preview('copy');await p.click('#mergeConfirm');
 await p.waitForFunction(()=>document.querySelector('#dm').textContent.includes('updated')||document.querySelector('#dm').textContent.includes('güncellendi'));
 await action('load');a.equal(await f.inputValue('#note'),'copy note');

 await f.fill('#task','later');await action('save');
 await ctx.close();await start();
 await p.reload();await ready();await p.fill('#dp',pw);await p.click('#undoMerge');await p.click('#mergeConfirm');
 await p.waitForFunction(()=>document.querySelector('#dm').textContent.includes('updated')||document.querySelector('#dm').textContent.includes('güncellendi'));
 await action('load');a.equal(await f.inputValue('#note'),'third note');
 await p.reload();await ready();await p.fill('#dp',pw);await p.click('#undoMerge');await p.click('#mergeConfirm');
 await p.waitForFunction(()=>document.querySelector('#dm').textContent.includes('updated')||document.querySelector('#dm').textContent.includes('güncellendi'));
 await action('load');a.equal(await f.inputValue('#note'),'main note');
 a.equal(await f.inputValue('#task'),'later');
 console.log('PASS',lang,'two merges restart two undo later task kept');
 }finally{await ctx?.close();fs.rmSync(dir,{recursive:true,force:true,maxRetries:3})}
}
})().catch(e=>{console.error(e);process.exitCode=1});
