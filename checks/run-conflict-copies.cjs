'use strict';
const {chromium}=require('playwright-core'),a=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{join}=require('node:path');
const F=require('../web/conflict-lab.js');
const url=pathToFileURL(join(__dirname,'../dist/Jarvis-Community-v'+require('../package.json').version+'-Cakisma.html')).href;
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH});
 const errors=[];
 async function open(){
   const ctx=await browser.newContext({offline:true,serviceWorkers:'block'});
   const p=await ctx.newPage();
   p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(r.url()!==url)errors.push(r.url())});
   await p.goto(url);
   a.equal(await p.evaluate(()=>navigator.onLine),false);
   return p;
 }
 try{
   const [one,two]=await Promise.all([open(),open()]);
   for(const reverse of [false,true]){
     const {base}=F.fixture(),key=base.tasks[1].id;
     const [left,right]=await Promise.all([one,two].map((p,i)=>p.evaluate(({base,key,remove})=>{
       const L=JarvisIdentity;
       if(remove)return L.remove(base,key);
       const t=base.tasks.find(t=>t.id===key);
       t.note.text='Bağımsız kopya';t.reminder.at=Date.UTC(2026,11,31,18);t.done=false;
       base.tasks.reverse();base.revision++;
       return L.read(L.encode(base),base.profile).state;
     },{base,key,remove:i===(reverse?0:1)})));
     const data={base,left,right,result:null};
     for(const choice of ['edit','delete']){
       const saved=await one.evaluate(({data,choice})=>{
         const s=JarvisConflict.session(),plan=s.preview(data,choice);
         if(data.result!==null)throw Error('premature change');
         return JSON.stringify(s.commit(data,plan.ticket,true));
       },{data,choice});
       const fresh=await open();
       const result=await fresh.evaluate(raw=>JarvisConflict.read(raw),saved);
       await fresh.context().close();
       a.deepEqual(result.left,left);a.deepEqual(result.right,right);
       const c=F.compare(data),state=result.result.state;
       a.deepEqual(state.tasks,choice==='edit'?[...c.del.tasks,c.after]:c.del.tasks);
       a.deepEqual(state.history.slice(0,c.del.history.length),c.del.history);
       a.equal(state.history.length,c.del.history.length+Number(choice==='edit'));
       a.equal(F.session().preview(result,choice),null);
       console.log(JSON.stringify({editor:c.editor,choice,active:state.tasks.length,
         offline:true,sourceCopiesIntact:true,history:state.history.map(e=>e.action)}));
     }
   }
   a.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
