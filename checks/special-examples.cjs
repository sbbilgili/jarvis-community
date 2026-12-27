// Offline Chromium smoke test. Pass the bundled SesliSohbet HTML path.
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),{pathToFileURL}=require('url');
(async()=>{
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--disable-gpu']});
try{
console.log(b.version());
const p=await b.newPage({offline:true,viewport:{width:360,height:850}});p.setDefaultTimeout(2500);
await p.clock.install();
const errors=[];p.on('pageerror',e=>errors.push(e.message));
await p.addInitScript(()=>{window.calls=0;window.SpeechRecognition=class{start(){window.calls++}}});
for(const lang of ['tr','en'])for(const width of [320,360,768,1280]){
 await p.setViewportSize({width,height:850});
 await p.goto(pathToFileURL(process.argv[2]).href);
 if(lang==='en')await p.click('#en');await p.click('#guided');
 const visible=await p.locator('#practiceActions>button:visible').count();
 const height=await p.locator('#practiceActions').evaluate(e=>e.offsetHeight);
 console.log(lang,width,visible,height);

 assert.equal(visible,3);
 const check=async()=>assert.deepEqual(await p.evaluate(()=>[...document.querySelectorAll('#practiceActions,#practiceActions button,#practiceActions details,#practiceActions summary')].filter(e=>e.offsetWidth&&(e.scrollWidth>e.clientWidth+1||e.getBoundingClientRect().right>innerWidth+1||e.getBoundingClientRect().left<0)).map(e=>e.id)),[]);
 await check();
 await p.focus('#withMic');await p.keyboard.press('Tab');
 const focus=async id=>assert.equal(await p.evaluate(()=>document.activeElement.id),id);
 await focus('specialSummary');await p.keyboard.press('Enter');
 assert.equal(await p.locator('#specialExamples button:visible').count(),10);
 await check();
 if(process.argv.includes('--screenshots')&&(width===360||width===1280))await p.locator('#practiceActions').screenshot({path:'layout'+lang+width+'.png'});
 await p.keyboard.press('Space');assert.equal(await p.locator('#specialExamples button:visible').count(),0);
 await p.keyboard.press('Tab');await focus('readoutSummary');
 for(const id of await p.locator('#specialExamples button').evaluateAll(nodes=>nodes.map(e=>e.id))){
   await p.focus('#specialSummary');await p.keyboard.press('Enter');await p.keyboard.press('Tab');await focus('simulateDenial');
   await p.focus('#'+id);await p.keyboard.press('Enter');await focus('stopPractice');
   await p.keyboard.press('Escape');await focus('specialSummary');
   await p.keyboard.press('Enter');
   assert.ok(await p.isVisible('#simulateDenial')&&await p.isHidden('#stopPractice'));
   await p.keyboard.press('Enter');
   assert.equal(await p.locator('#specialExamples').evaluate(e=>e.open),false);
 }
 for(const id of ['simulateMismatch','simulateTimeout','simulateBreak']){
   await p.click('#specialSummary');await p.click('#'+id);
   if(id==='simulateBreak')await p.clock.runFor(10000);else await p.clock.fastForward(19000);
   assert.ok(await p.isVisible('#typeInstead'));
   await p.clock.fastForward(id==='simulateBreak'?51000:42000);
   await focus('specialSummary');
   await p.keyboard.press('Enter');
   assert.ok(await p.isVisible('#'+id)&&await p.isHidden('#stopPractice'));
   await p.keyboard.press('Enter');
 }
 await p.click('#specialSummary');await p.click('#simulateMismatch');
 await p.clock.runFor(1100);await p.click('#typeInstead');await focus('typedWords');
 await p.clock.fastForward(60000);await focus('specialSummary');
 assert.ok(await p.isHidden('#writing')&&await p.isHidden('#stopPractice'));
 for(const id of ['simulateNoStart','simulateNoEnd']){
   await p.focus('#readoutSummary');await p.keyboard.press('Enter');
   await p.focus('#'+id);await p.keyboard.press('Enter');await focus('stopPractice');
   await p.keyboard.press('Escape');await focus('readoutSummary');
   await p.keyboard.press('Enter');
   assert.ok(await p.isVisible('#'+id)&&await p.isHidden('#stopPractice'));
   await p.click('#'+id);
   await p.waitForSelector('#writeInstead:visible');
   await p.click('#writeInstead');await focus('typedWords');
   await p.keyboard.press('Escape');await focus('readoutSummary');
   assert.ok(await p.isHidden('#'+id)&&await p.isHidden('#stopPractice'));
   await p.click('#readoutSummary');await p.click('#'+id);
   await p.clock.runFor(1600);await p.clock.fastForward(59000);
   await focus('readoutSummary');
   assert.match(await p.textContent('#practiceStatus'),/60/);
   await p.keyboard.press('Enter');
   assert.ok(await p.isVisible('#'+id)&&await p.isHidden('#stopPractice'));
   await p.keyboard.press('Enter');
 }
 await p.click('#specialSummary');await p.click('#simulateMismatch');
 await p.waitForSelector('#typeInstead:visible');await focus('typeInstead');
 await p.keyboard.press('Enter');await focus('typedWords');
 await p.keyboard.press('Escape');await focus('specialSummary');
 await p.click('#simulate');await p.keyboard.press('Escape');await focus('simulate');
 await p.click('#startTyping');await p.keyboard.press('Escape');await focus('startTyping');
 await p.click('#specialSummary');await p.click('#single');await p.click('#guided');
 assert.equal(await p.locator('#specialExamples').evaluate(e=>e.open),false);
 assert.equal(await p.evaluate(()=>window.calls),0);
 assert.deepEqual(errors,[]);console.log('PASS',lang,width);
}
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
