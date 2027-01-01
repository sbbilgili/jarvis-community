// Pass the original rc.299 standalone HTML. Only a temporary copy is replaced.
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),a=require('node:assert/strict');
const {chromium}=require('playwright-core'),{pathToFileURL}=require('node:url');
(async()=>{
 const old=process.argv[2],dir=fs.mkdtempSync(path.join(os.tmpdir(),'jarvis-upgrade-'));
 const file=path.join(dir,'sample.html'),url=pathToFileURL(file).href;
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--disable-background-networking','--disable-gpu','--no-zygote']});
 try{
  for(const lang of ["tr","en"]){
  const ctx=await browser.newContext({offline:true,serviceWorkers:'block'}),p=await ctx.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(r.url()!==url)errors.push('external')});
  p.setDefaultTimeout(120000);
  const key=id=>p.locator('#'+id).press('Enter'),pw='upgrade-example-123';
  async function open(){await p.goto(url);if(lang==='en')await key('lang');a.equal(await p.getAttribute('html','lang'),lang);await key('access');await p.fill('#pass',pw)}
  async function expect(code){await p.locator('#result[data-code='+code+']').waitFor({state:'attached'})}
  fs.copyFileSync(old,file);await open();a.ok((await p.textContent('footer')).includes('rc.299'));
  const data={task:'Deneme',note:'Bir\nİki',rem:'Örnek',at:'2038-11-23T11:15'};
  for(const [id,v] of Object.entries(data))await p.fill('#'+id,v);
  await key('review');await key('commit');await expect('saved');
  await key('add');await p.fill('#note','Second entry');await p.fill('#pass',pw);await key('review');await key('commit');await expect('saved');
  const snapshot=await p.evaluate(()=>JSON.stringify(localStorage));
  await p.goto('about:blank');fs.copyFileSync(path.resolve(__dirname,'../dist/Jarvis-Community-v0.57.0-rc.300-B01-B03-C03.html'),file);
  await open();a.ok((await p.textContent('footer')).includes('rc.300'));await key('recall');await expect('recalled');
  a.equal(await p.evaluate(()=>JSON.stringify(localStorage)),snapshot);
  a.equal(await p.locator('#records option').count(),2);
  for(const [id,v] of Object.entries(data))a.equal(await p.inputValue('#'+id),v);
  await p.locator('#records').press('End');a.equal(await p.inputValue('#note'),'Second entry');
  a.deepEqual(errors,[]);console.log('PASS rc.299 original HTML -> rc.300 same path, two entries, no rewrite, task + multiline note + reminder + time identical',lang);
  await ctx.close();
  }
 }finally{await browser.close();fs.rmSync(dir,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
