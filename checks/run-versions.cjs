'use strict';
const a=require('node:assert/strict'),{chromium}=require('playwright-core'),path=require('node:path');
const url=require('node:url').pathToFileURL(path.join(__dirname,'../dist/Jarvis-rc300-A03.html')).href;
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--disable-gpu','--no-zygote','--disable-background-networking','--disable-dev-shm-usage','--js-flags=--jitless']});
 try{
 for(const [lang,width] of [['tr',360],['en',1200]]){
  const ctx=await b.newContext({offline:true,serviceWorkers:'block',viewport:{width,height:910}});
  const p=await ctx.newPage(),errors=[],pw='only-example-300';
  p.setDefaultTimeout(120000);
  p.on('request',r=>{if(r.url()!==url)errors.push('request')});p.on('pageerror',e=>errors.push(e.message));
  const key=id=>p.locator('#'+id).press('Enter');
  const wait=async code=>{
   await p.waitForFunction(()=>['ready','error','done','review','blocked','cancel'].includes(document.querySelector('#status').dataset.code));
   a.equal(await p.locator('#status').getAttribute('data-code'),code,await p.locator('#status').innerText());
  };
  async function start(){
   await p.goto(url);await wait('ready');if(lang==='en')await key('language');await key('caption');
  }
  async function preview(n,expected='review',pass=pw){
   await p.selectOption('#target',String(n));
   for(const k of ['personal','work'])if(await p.isVisible('#'+k))await p.fill('#'+k,pass);
   await key('review');await wait(expected);
  }
  async function apply(n){
   await key('apply');await p.waitForFunction(()=>['done','error'].includes(document.querySelector('#status').dataset.code));
   await wait('done');a.ok((await p.innerText('#current')).endsWith(String(n)));
  }
  const change=async n=>{await preview(n);await apply(n)};
  const raw=()=>p.evaluate(()=>JarvisVersions.profiles.map(k=>[localStorage.getItem(JarvisVersions.key(k)),localStorage.getItem(JarvisVersions.key(k)+'.seen')]));
  const frame=async()=>await p.locator('iframe:not([hidden])').elementHandle().then(h=>h.contentFrame());
  await start();await change(269);await change(270);await change(271);await change(273);await change(272);
  await (await frame()).evaluate(async pw=>{
   const make=(profile,local)=>JarvisCollection.create({profile,local,locks:navigator.locks,crypto,fresh:()=>true,clock:()=>1000});
   const item=(task,at=null)=>({task,note:'old note',reminder:at?'alarm':'',at});
   const store=async(s,d)=>s.confirm(s.preview('save',d),true,pw);
   const m=new Map(),src=make('personal',{getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)});
   await store(src,item('imported'));
   // Stage the fixture with the actual rc.272 codec before publishing both profiles.
   const data=new Map(),local={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
   const personal=make('personal',local),work=make('work',local);
   await store(personal,item('original'));await store(work,item('work only',5000));
   const f=await src.backup(pw,pw);await personal.confirm(await personal.restore(f,pw),true,pw);
   for(const [k,v] of data)localStorage.setItem(k,v);
  },pw);
  await p.waitForSelector('#stage [data-locked]');
  const old=await raw();a.ok(old[0][0].startsWith('m3.'));
  await preview(300,'error',pw+'bad');a.deepEqual(await raw(),old);
  await preview(300);await key('cancel');await wait('cancel');a.deepEqual(await raw(),old);
  await preview(300);await p.evaluate(()=>document.querySelector('#apply').click());await wait('review');await apply(300);
  a.deepEqual(await raw(),old);
  await preview(271,'blocked');a.deepEqual(await raw(),old);
  await preview(272);await p.evaluate(()=>document.querySelector('iframe[hidden]').remove());await key('apply');
  await p.waitForFunction(()=>document.querySelector('#status').dataset.code==='error');a.deepEqual(await raw(),old);
  await change(272);a.deepEqual(await raw(),old);
  const verify=async edit=>(await frame()).evaluate(async({pw,edit})=>{
   const make=profile=>JarvisCollection.create({profile,local:localStorage,locks:navigator.locks,crypto,fresh:()=>true,clock:()=>6000});
   const s=make('personal'),w=make('work');await s.recall(pw);await w.recall(pw);
   const alarm=await w.due();
   if(edit){s.select(-1);await s.confirm(s.preview('save',{task:'new after rollback',note:'',reminder:'',at:null}),true,pw)}
   else await s.confirm(s.undo(),true,pw);
   return [s.state().items.map(r=>r.task),w.state().items[0].task,alarm,s.state().canUndo];
  },{pw,edit});
  a.deepEqual(await verify(true),[['original','imported','new after rollback'],'work only','alarm',true]);
  await p.waitForSelector('#stage [data-locked]');
  const updated=await raw();await change(300);a.deepEqual(await raw(),updated);
  await start();a.deepEqual(await verify(false),[['original','new after rollback'],'work only',null,false]);
  a.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  a.deepEqual(errors,[]);console.log('PASS',lang,width,'269 270 271 273 272 300 blocked=271 password cancel interrupted rollback=272 upgrade=300 edits=kept profiles=2 undo=1 alarm=1 replay=0 external=0');
  await ctx.close();
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
