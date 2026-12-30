'use strict';
const {chromium}=require('playwright-core'),a=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{join}=require('node:path');
const F=require('../web/field-merge.js');
const url=pathToFileURL(join(__dirname,'../dist/Jarvis-Community-v'+require('../package.json').version+'-Birlesim.html')).href;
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
   for(const reverse of [false,true])for(const conflict of [false,true]){
     const {base,key}=F.fixture();
     const [A,B]=await Promise.all([one,two].map((page,index)=>page.evaluate(({base,key,note,conflict})=>{
       const t=base.tasks.find(t=>t.id===key);
       if(note||conflict)t.note.text=note?'Doğu':'Batı';
       if(!note||conflict)t.reminder.at=Date.UTC(2026,11,31,note?13:16);
       base.revision++;if(note)base.tasks.reverse();
       return JarvisIdentity.read(JarvisIdentity.encode(base),base.profile).state;
     },{base,key,note:reverse?index===1:index===0,conflict})));
     const data={base,key,A,B,result:null};
     const pairs=conflict?[{note:'A',reminder:'B'},{note:'B',reminder:'A'}]:[{}];
     for(const picks of pairs){
       const raw=await one.evaluate(({data,picks,conflict})=>{
         const s=JarvisFields.session();
         if(conflict&&s.preview(data))throw Error('implicit choice');
         const plan=s.preview(data,picks),result=s.commit(data,plan.ticket,true);
         if(s.commit(result,plan.ticket,true))throw Error('duplicate');
         return JSON.stringify(result);
       },{data,picks,conflict});
       const fresh=await open();
       const merged=await fresh.evaluate(raw=>JarvisFields.read(raw),raw);
       await fresh.context().close();
       a.deepEqual(merged.A,A);a.deepEqual(merged.B,B);
       const state=merged.result.state;
       const t=state.tasks.find(t=>t.id===key);
       const target=x=>data[x].tasks.find(t=>t.id===key);
       a.deepEqual(t.note,target(picks.note||(reverse?'B':'A')).note);
       a.deepEqual(t.reminder,target(picks.reminder||(reverse?'A':'B')).reminder);
       a.deepEqual(state.history,base.history);a.deepEqual(state.tasks[0],base.tasks[0]);
       a.equal(state.tasks.length,2);a.equal(F.session().preview(merged,picks),null);
       console.log(JSON.stringify({reverse,conflict,picks,offline:true,originalsPreserved:true,duplicates:0}));
     }
   }
   a.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
