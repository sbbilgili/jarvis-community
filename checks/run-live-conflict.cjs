const {chromium}=require('playwright-core'),a=require('node:assert/strict'),path=require('node:path');
const url=require('node:url').pathToFileURL(path.resolve(__dirname,'../dist/Jarvis-rc300-A03.html')).href;
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--disable-gpu','--no-zygote','--disable-background-networking']});
 try{
 for(const lang of ['tr','en']){
 const ctx=await b.newContext({offline:true,serviceWorkers:'block'}),pw='example-pass-280',key='jarvis.lab.draft.v1.personal';
 async function tab(){
  const p=await ctx.newPage();p.setDefaultTimeout(60000);await p.goto(url);await p.waitForSelector('#status[data-code=ready]',{state:'attached'});
  if(lang==='en')await p.click('#language');
  const f=p.frames()[1];await f.click('#access');await p.click('#ds');
  async function preview(action){
   await p.fill('#dp',pw);await p.click('#d'+action);await p.waitForSelector('#dc:visible');
  }
  async function commit(){await p.click('#dc');await p.waitForFunction(()=>['Done','Tamamlandı'].includes(document.querySelector('#dm').textContent))}
  return {p,f,preview,commit,run:async action=>{await preview(action);await commit()}};
 }
 const s=await tab();await s.f.fill('#note','First');await s.run('save');
 const q=await tab();await q.run('load');await q.f.fill('#note','Unsaved work');
 await s.p.evaluate(async pw=>{
  const cfg={local:localStorage,locks:navigator.locks,crypto,profile:'personal',fresh:()=>true,clock:()=>0};
  const c=JarvisCollection.create(cfg);await c.confirm(c.preview('save',{task:'live',note:'verified',reminder:'test',at:2100000000000}),true,pw);
  const v=JarvisVersions.create({...cfg,latest:280});
  await v.commit(await v.preview(279,r=>r.raw?1:0),true,()=>true);
 },pw);
 await q.p.waitForSelector('#stage [data-locked]');
 const all=()=>q.p.evaluate(()=>JSON.stringify(localStorage)),before=await all();
 await q.p.click('#caption');await q.p.selectOption('#target','279');await q.p.fill('#personal',pw);await q.p.click('#review');
 await q.p.click('#apply');await q.p.waitForSelector('#status[data-code=done]',{state:'attached'});
 const f=q.p.frames()[1];await f.click('#access');await f.fill('#pass',pw);await f.click('#recall');await f.waitForSelector('#result[data-code=recalled]');
 await f.click('#add');await q.p.click('#draftRestore');a.equal(await f.inputValue('#note'),'Unsaved work');
 await q.preview('save');a.match(await q.p.innerText('#dm'),/Liste değişti|List changed/);a.equal(await all(),before);
 await q.commit();
 const after=JSON.parse(await all());a.ok(after[key+'.conflict']);delete after[key+'.conflict'];a.deepEqual(after,JSON.parse(before));
 console.log('PASS',lang,'live profile archive main unchanged');
 await ctx.close();
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
