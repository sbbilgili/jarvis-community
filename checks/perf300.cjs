// Run sequentially after all regression sessions end. One invocation runs both rounds.
'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),crypto=require('node:crypto').webcrypto;
const Memory=require('../web/chat-memory.js');
const p='personal',main='jarvis.lab.draft.v1.personal',base='jarvis.lab.exchange.v1.personal',root=base+'.archive.';
const pw='synthetic-main',pass='synthetic-first',alt='synthetic-second';
async function encode(key,password,link){
 let value=null;
 const storage={keyFor:()=>key,getItem:()=>value,setItem:(k,v)=>{value=v}};
 const answer=JSON.stringify({task:'synthetic',note:'a'.repeat(480),text:'b'.repeat(800),rem:'',at:'',link});
 await Memory.create({crypto,language:'tr',mode:'practice',storage}).save({password,expected:null,turns:[{question:'draft-v1',answer}]});
 return value;
}
async function fixture(n){
 const map=new Map([[main,await encode(main,pw)]]);
 for(let i=0;i<n;i++){
  const id=crypto.randomUUID(),password=i<n-5?pass:alt;
  const source=await encode(base+'.third',password,id),edit=await encode(base+'.conflict',password,id);
  map.set(root+id,JSON.stringify({version:1,profile:p,id,source,edit}));
 }
 return map;
}
function mixed(source){
 const map=new Map(source),sample=[...map.values()][1];
 for(let i=0;i<485;i++){
  // Altered, duplicated and missing envelopes, with keys after valid IDs.
  const key=root+'z'+String(i).padStart(4,'0');
  map.set(key,i%5===0?'':i%5===1?sample:sample.slice(0,-16)+String(i).padStart(14,'0')+'"}');
 }
 return map;
}
// Node, Playwright Core, CHROME_PATH. Pass the extracted rc.290 source directory.
const {chromium}=require('playwright-core'),fs=require('node:fs'),{pathToFileURL}=require('node:url');
const header='rc;language;size;step;op;firstFrameMs;resultMs;maxFrameGapMs;jsHeapPeakBytes;rendererHwmKiB;cancelDomMs;residualRows;cancelFrameMs;round;digestMs;mainReadMs;pairReadMs;finalCheckMs;uiDomMs;longTasks;maxTaskMs;longTaskInWorstGap;rendererCpuMs;cpuWindowMs;hostBusyPct;worstGapStartMs';
const baseDir=process.argv[2];
const hwm=pid=>{
 try{return +fs.readFileSync('/proc/'+pid+'/status','utf8').match(/VmHWM:\s+(\d+)/)[1]}catch{return 0}
};
// Measure temporary copies only. Recompute the inline script hash, keeping CSP enabled.
function probe(version,dir){
 const file=path.resolve(__dirname,'../dist/Jarvis-rc'+parseInt(version)+'-A03.html');
 const html=fs.readFileSync(file,'utf8');
 const a=html.indexOf('<script>const releaseData=')+8,b=html.lastIndexOf('</script>');
 assert(a>7&&b>a);
 const original=html.slice(a,b);
 let code=original;
 function insert(what,before,after=''){
  assert.equal(code.split(what).length,2,what);
  code=code.replace(what,()=>before+what+after);
 }

 insert('const hashes=[];','const timing=window.jarTimes=[0,0,0,0,0];let mark=performance.now();');
 insert("if(cfg.yieldTask)await checkpoint('main',0,0);",'timing[0]=performance.now()-mark;','mark=performance.now();');
 insert('let rows,duplicates;','timing[1]=performance.now()-mark;');
 insert('await verify(x,raw[i],','mark=performance.now();');
 insert('snapshot.delete(keys[i]);','timing[2]+=performance.now()-mark;');
 insert('const finalKeys=inventory();','mark=performance.now();');
 insert('const token=Object.freeze({});','timing[3]=performance.now()-mark;');
 insert('auditToken=token;','const renderStart=performance.now();');
 insert('showRows(Math.floor((Math.max(1,action===', '', '');
 const spot=code.indexOf('busy(false);',code.indexOf('const renderStart='));
 assert(spot>0);
 code=code.slice(0,spot)+'window.jarTimes[4]=performance.now()-renderStart;'+code.slice(spot);
 const hash=x=>require('node:crypto').createHash('sha256').update(x).digest('base64');
 const dest=path.join(dir,version+'.html');
 assert(html.slice(0,a).includes(hash(original)));
 fs.writeFileSync(dest,html.slice(0,a).replace(hash(original),hash(code))+code+html.slice(b));
 return dest;
}
async function measure(version,lang,data){
 const dir=fs.mkdtempSync(path.join(require("node:os").tmpdir(),"measure300-"));
 const br=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--no-zygote','--enable-precise-memory-info','--disable-gpu','--disable-background-networking']});
 try{
  const page=await br.newPage({offline:true,viewport:{width:1180,height:800}});
  page.setDefaultTimeout(60000);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const file=probe(version,dir);
  await page.goto(pathToFileURL(file).href);
  await page.waitForSelector('#status[data-code=ready]',{state:'attached'});
  for(let j=0;j<data.size;j+=25)await page.evaluate(entries=>{for(const [k,v] of entries)localStorage.setItem(k,v)},[...data].slice(j,j+25));
  if(lang==='en')await page.click('#language');
  await page.frames()[1].click('#access');await page.click('#ds');
  const cd=await br.newBrowserCDPSession();
  const pids=(await cd.send('SystemInfo.getProcessInfo')).processInfo.filter(p=>p.type==='renderer').map(p=>p.id);
  async function cpu(){
   const info=(await cd.send('SystemInfo.getProcessInfo')).processInfo;
   const seconds=info.filter(p=>pids.includes(p.id)).reduce((a,p)=>a+p.cpuTime,0);
   const j=fs.readFileSync('/proc/stat','utf8').split('\n')[0].trim().split(/\s+/).slice(1,9).map(Number);
   return {seconds,stamp:performance.now(),total:j.reduce((a,b)=>a+b,0),idle:j[3]+j[4]};
  }
  const peak=()=>Math.max(0,...pids.map(hwm));
  await page.evaluate(()=>{
   const el=id=>document.getElementById(id);
   let current;
   const tasks=[];
   const collect=entries=>{for(const e of entries)tasks.push([e.startTime,e.duration])};
   const observer=new PerformanceObserver(list=>collect(list.getEntries()));
   observer.observe({type:'longtask'});
   window.taskStats=()=>{
    collect(observer.takeRecords());
    const {start,end,left,right}=window.interval;
    const hits=tasks.filter(([s,d])=>s<end&&s+d>start);
    return [hits.length,Math.max(0,...hits.map(v=>v[1])),+hits.some(([s,d])=>s<right&&s+d>left),+(left-start).toFixed(2)];
   };
   document.addEventListener('click',e=>{
    if(!e.isTrusted)return;
    if(['auditPair','auditNext','auditRetry'].includes(e.target.id)){
     const start=performance.now();
     current={start,last:start,first:0,gap:0,heap:performance.memory.usedJSHeapSize};
     window.sample=null;
    }
    if(current&&['auditCancel','dx'].includes(e.target.id)){
     const record=current;record.cancel=performance.now();
     queueMicrotask(()=>record.cleared=performance.now()-record.cancel);
    }
   },true);
   function tick(){
    if(current){
     const now=performance.now(),x=current;
     x.first ||= now-x.start;if(now-x.last>x.gap){x.left=x.last;x.right=now;x.gap=now-x.last;}x.last=now;
     x.heap=Math.max(x.heap,performance.memory.usedJSHeapSize);
     const done=x.cancel!=null||/Salt okunur|Read only/.test(el('dm').textContent);
     if(done){
      // Force layout so that the following frame includes updated results.
      el('merged').getBoundingClientRect();
      if(x.done&&(!x.cancel||(el("merged").textContent===""&&el("auditCancel").hidden))){window.interval={start:x.start,end:now,left:x.left??x.start,right:x.right??now};window.sample=[x.first,x.done-x.start,x.gap,x.heap,x.cleared??-1,x.cancel==null?-1:now-x.cancel];current=null}
      else x.done=performance.now();
     }
    }
    requestAnimationFrame(tick);
   }
   requestAnimationFrame(tick);
  });
  let seq=0;
  const total=data.size-1;
  async function step(op,password=pass){
   await page.fill('#dp',pw);await page.fill('#peer',password);await page.fill('#thirdPw',password);
   const before=await cpu();
   await page.click(op==='retry'?'#auditRetry':op==='next'?'#auditNext':'#auditPair');
   if(op==='cancel'){
    await page.click('#auditCancel');
   }
   await page.waitForFunction(()=>window.sample!=null);
   const [first,time,gap,heap,cancel,visual,phases]=await page.evaluate(()=>[...window.sample,window.jarTimes]);
   const after=await cpu();
   const [count,longest,overlap,offset]=await page.evaluate(()=>window.taskStats());
   const busy=after.total>before.total?(100*(1-(after.idle-before.idle)/(after.total-before.total))).toFixed(2):'';
   let stale=0;
   if(op==='cancel'){
    await page.waitForTimeout(850);
    stale=await page.evaluate(()=>document.querySelector('#merged').textContent.length+['auditNext','auditRetry','auditChoice'].filter(id=>!document.getElementById(id).hidden).length);
    assert.equal(stale,0);assert.ok(cancel>=0);
   }
   console.log([version,lang,total,++seq,op,first.toFixed(2),time.toFixed(2),gap.toFixed(2),heap,peak(),cancel.toFixed(2),stale,visual.toFixed(2),process.env.ROUND,...(op==='cancel'?Array(5).fill(''):phases.map(n=>n.toFixed(2))),count,longest,overlap,((after.seconds-before.seconds)*1000).toFixed(2),(after.stamp-before.stamp).toFixed(2),busy,offset].join(';'));
  }
  await step('cancel');
  await step('start');
  for(let n=5;n<total;n+=5)await step('next');
  assert.equal(await page.locator('#auditChoice option').count(),5);
  for(let i=0;i<5;i++)await step('retry',alt);
  assert.equal(await page.locator('#auditChoice option').count(),0);
  const summary=await page.innerText('#dm');
  assert.ok(summary.includes(total+'/'+total),summary);
  assert.ok(summary.includes((lang==='en'?'Verified ':'Sağlam ')+(total===500?15:100)),summary);
  assert.deepEqual(await page.evaluate(()=>Object.fromEntries(Object.entries(localStorage).filter(([k])=>k.startsWith('jarvis.lab.exchange.')||k.startsWith('jarvis.lab.draft.')))),Object.fromEntries(data));
  assert.deepEqual(errors,[]);
  return summary;
 }finally{await br.close();fs.rmSync(dir,{recursive:true,force:true})}
}
(async()=>{
 console.log(header);
 const inputs=new Map();
 if(!process.env.PREPARE_ONLY)while(fs.existsSync(path.join(__dirname,"../.browser-active")))await new Promise(resolve=>setTimeout(resolve,1000));
 const folder=process.env.SYNTHETIC_DIR;
 // Prepare the encrypted synthetic workload once before the timed runs.
 // A repeat can then use exactly the same random IDs and bytes.
 for(const size of [500,100]){
  const f=folder&&path.join(folder,'synthetic-'+size+'.json');
  if(f&&fs.existsSync(f))inputs.set(size,new Map(JSON.parse(fs.readFileSync(f,'utf8'))));
  else{
   const data=size===500?mixed(await fixture(15)):await fixture(100);
   inputs.set(size,data);
   if(f)fs.writeFileSync(f,JSON.stringify([...data]),{flag:'wx',mode:0o600});
  }
  assert.equal(inputs.get(size).size,size+1);
 }
 if(process.env.PREPARE_ONLY==='1')return;
 let failures=0;
 if(process.env.REPEAT_ROUND&&!['1','2'].includes(process.env.REPEAT_ROUND))throw Error('Invalid round');
 for(const round of process.env.REPEAT_ROUND?[process.env.REPEAT_ROUND]:['1','2']){
  process.env.ROUND=round;
  for(const size of [500,100]){

   const data=inputs.get(size);
   for(const lang of ['tr','en']){
    const order=(lang==='tr')===(round==='1')?[299,300]:[300,299];
    let expected;
    for(const version of order){
     try{
      const result=await measure(version,lang,data);
      if(expected!==undefined)assert.equal(result,expected);
      expected=result;
     }catch(error){
      console.error(JSON.stringify({round,size,lang,version}),error);
      failures++;
     }
    }
   }
  }
 }
 if(failures)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1});
