const {chromium}=require('playwright-core'),a=require('node:assert/strict'),path=require('node:path');
const url=require('node:url').pathToFileURL(path.resolve(__dirname,'../dist/Jarvis-rc300-A03.html')).href;
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--disable-gpu','--no-zygote','--disable-background-networking']});
 try{
 for(const lang of ['tr','en'])for(const op of ['save','delete']){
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
 const s=await tab();await s.f.fill('#note','first');await s.run('save');
 const q=await tab();await q.run('load');await q.f.fill('#note','second edit');
 await s.f.fill('#note','latest');await s.run(op);
 const main=()=>q.p.evaluate(k=>localStorage.getItem(k),key),prior=await main();
 await q.preview('save');a.match(await q.p.innerText('#dm'),/Conflict copy only|Yalnız çakışma/);
 await q.p.click('#dx');a.equal(await main(),prior);await q.run('save');a.equal(await main(),prior);
 const z=await tab();await z.p.selectOption('#destination','copy');await z.run('load');a.equal(await z.f.inputValue('#note'),'second edit');
 if(op==='save'){const h=await tab();await h.run('load');a.equal(await h.f.inputValue('#note'),'latest')}else a.equal(await main(),null);
 console.log('PASS',lang,op,'cancel isolated branch reload main preserved');await ctx.close();
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
