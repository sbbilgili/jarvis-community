// Only the isolated browser page gets a wall-clock change.
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),{pathToFileURL}=require('url');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--disable-gpu']});
 try{
  console.log(b.version());
  for(const lang of ['tr','en'])for(const width of [320,360,768,1280]){
   const p=await b.newPage({offline:true,viewport:{width,height:850}});
   await p.clock.install();
   await p.addInitScript(()=>{window.calls=0;window.SpeechRecognition=class{start(){window.calls++}}});
   await p.goto(pathToFileURL(process.argv[2]).href);
   if(lang==='en')await p.click('#en');
   await p.click('#guided');await p.click('#specialSummary');await p.click('#simulateMismatch');
   const wake=()=>p.evaluate(()=>window.dispatchEvent(new Event('focus')));
   const left=async id=>Number((await p.textContent(id)).match(/\d+/)?.[0]);
   await p.clock.fastForward(1100);await p.clock.fastForward(48900);await wake();
   const before=await left('#retryTime');assert.ok(before===10||before===9);
   await p.clock.setSystemTime(new Date(await p.evaluate(()=>Date.now()-20000)));await wake();
   const after=await left('#retryTime');assert.ok(after>0&&after<=before);
   await p.click('#typeInstead');const writing=await left('#writingTime');
   assert.ok(writing>0&&writing<=after);
   if(process.argv.includes('--screenshots')&&[360,1280].includes(width))
     await p.screenshot({path:'layout'+lang+width+'.png',fullPage:true});
   await p.clock.fastForward(5000);await wake();
   const later=await left('#writingTime');assert.ok(later>0&&later<=writing-4);
   await p.clock.fastForward(5100);await wake();
   assert.ok(await p.isHidden('#writing')&&await p.isHidden('#stopPractice'));
   assert.equal(await p.evaluate(()=>window.calls),0);
   console.log('PASS',lang,width,before,after,writing,later,'expired');
   await p.close();
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
