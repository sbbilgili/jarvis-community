const {chromium}=require('playwright-core'),a=require('node:assert/strict'),{pathToFileURL}=require('node:url'),path=require('node:path');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--disable-gpu','--disable-background-networking']});
 try{
 for(const width of [320,390,768,1280]){
 const p=await b.newPage({offline:true,viewport:{width,height:900}});
 await p.goto(pathToFileURL(path.resolve(__dirname,'../dist/Jarvis-Community-v'+require('../package.json').version+'-B01-B03.html')).href);
 for(const lang of ['tr','en']){
 if(lang==='en')await p.locator('#lang').press('Enter');
 const bad=await p.evaluate(()=>[...document.querySelectorAll('button,input,select,textarea,section')].filter(e=>e.getBoundingClientRect().right>innerWidth+1||e.scrollWidth>e.clientWidth+1).map(e=>e.id||e.tagName));
 a.deepEqual(bad,[]);a.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 console.log('PASS',width,lang,'overflow=0');
 }
 await p.close();
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
