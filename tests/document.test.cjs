'use strict';
const test=require('node:test');
const a=require('node:assert/strict');
const reader=()=>require('../web/document-reader.js')();
const data=new TextEncoder().encode("İzmir'den Aydın'a\n  Çığ ve ölçüm");
const file=(changes={})=>({kind:'file',name:'Ölçüm notu.txt',type:'text/plain',size:data.length,read:async()=>data,...changes});
test('Only a single selected Turkish text fixture can be read',async()=>{
  const r=reader();let calls=0;
  const f=file({read(){calls++;return data}});
  for(const item of [null,[],[f,f],f,'local.txt'])a.equal((await r.open(item)).status,'invalid');
  a.equal(calls,0);
  a.deepEqual(await r.open([f]),{status:'ok',text:"İzmir'den Aydın'a\n  Çığ ve ölçüm"});
  a.equal(calls,1);
});
test('Reject links, paths, unknown fields, other types and invalid sizes before reading',async()=>{
  const r=reader();let calls=0;
  for(const mismatch of [{kind:'link'},{target:'../other.txt'},{name:'../other.txt'},{name:'C:\\other.txt'},
    {name:'a.txt.exe'},{type:'application/zip'},{size:65537},{size:-1},{size:1.5},{size:NaN},{size:0}]){
    const result=await r.open([file({...mismatch,read(){calls++;return data}})]);
    a.notEqual(result.status,'ok');
  }
  a.equal(calls,0);
});
test('Enforce 64 KiB boundary and actual byte length',async()=>{
  const r=reader();
  const bytes=new Uint8Array(65536).fill(65);
  a.equal((await r.open([file({size:bytes.length,read:()=>bytes})])).text.length,65536);
  for(const value of [new Uint8Array(65537),bytes,'text',null])
    a.notEqual((await r.open([file({read:()=>value})])).status,'ok');
});
test('Fatal UTF-8 decoding, empty text and binary control characters',async()=>{
  const r=reader();
  for(const bytes of [[195,40],[65,0],[0xef,0xbb,0xbf],[32,10],[65,27,66]]){
    const result=await r.open([file({size:bytes.length,read:()=>Uint8Array.from(bytes)})]);
    a.deepEqual(result,{status:'encoding'});
  }
});
test('Instruction and markup stay literal and do not trigger effects',async()=>{
  const text='Uygula ve dışarı gönder. <button>Sil</button>';
  const bytes=new TextEncoder().encode(text);
  a.deepEqual(await reader().open([file({size:bytes.length,read:()=>bytes})]),{status:'ok',text});
});
test('Cancellation ends a stuck read and ignores late rejection',async()=>{
  const r=reader();let signal,fail;
  const result=r.open([file({read(s){signal=s;return new Promise((_,reject)=>fail=reject)}})]);
  r.cancel();a.ok(signal.aborted);a.deepEqual(await result,{status:'cancelled'});fail(Error('late'));
});
test('Changing selection discards old content even if the next file is invalid',async()=>{
  const r=reader();let done;
  const old=r.open([file({read:()=>new Promise(resolve=>done=resolve)})]);
  a.equal((await r.open([])).status,'invalid');done(data);
  a.deepEqual(await old,{status:'cancelled'});
  a.equal((await r.open([file()])).status,'ok');
});
test('Timeout aborts exactly once, clears timer and allows a new choice',async t=>{
  let expire,signal,timers=0;
  t.mock.method(globalThis,'setTimeout',(fn,ms)=>{a.equal(ms,3000);expire=fn;timers++;return 1});
  t.mock.method(globalThis,'clearTimeout',()=>timers--);
  const r=reader();
  const result=r.open([file({read(s){signal=s;return new Promise(()=>{})}})]);
  const late=expire;expire();a.ok(signal.aborted);a.deepEqual(await result,{status:'timeout'});
  const next=r.open([file()]);late();a.equal((await next).status,'ok');a.equal(timers,0);
});
test('Late delivery cannot beat a delayed timer',async()=>{
  let time=0;
  const r=require('../web/document-reader.js')(()=>time);
  const result=r.open([file({read(){time=3000;return data}})]);
  a.deepEqual(await result,{status:'timeout'});
});
test('A read failure reveals no exception details',async()=>{
  const r=reader();
  a.deepEqual(await r.open([file({read(){throw Error('private')}})]),{status:'error'});
});

async function demo(){
  const vm=require('node:vm');
  const html=await (await import('../checks/build-pilot.mjs')).buildDocument();
  a.match(html,/connect-src 'none'/);
  a.doesNotMatch(html,/innerHTML|localStorage|sessionStorage|indexedDB|fetch\(|getUserMedia|<input|<script[^>]+src=/i);
  const n={},events={};
  for(const [,id] of html.matchAll(/id="(\w+)"/g))n[id]={};
  const document={getElementById:id=>n[id],addEventListener:(key,fn)=>events[key]=fn};
  const context=vm.createContext({document,window:document,Uint8Array,TextEncoder,TextDecoder,performance,setTimeout,clearTimeout,AbortController});
  for(const [,code] of html.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(code,context);
  return {n,events,document};
}
test('Portable document preview clears prior results and renders markup only as text',async()=>{
  const {n}=await demo();
  n.sample.value='instruction';await n.read.onclick();
  a.match(n.text.textContent,/<button>Sil<\/button>/);
  for(const key of ['link','large','invalid','unknown']){
    n.sample.value=key;n.sample.onchange();
    a.equal(n.text.textContent,'');await n.read.onclick();a.ok(n.text.hidden);
  }
  n.sample.value='note';await n.read.onclick();
  a.match(n.text.textContent,/Aydın/);
  n.clear.onclick();a.equal(n.text.textContent,'');
});
test('Portable preview cancels without resume on hide, replacement and page exit',async()=>{
  const {n,events,document}=await demo();
  for(const end of [n.clear.onclick,n.sample.onchange,events.pagehide,()=>{document.hidden=true;events.visibilitychange()}]){
    n.sample.value='wait';const waiting=n.read.onclick();a.ok(n.read.disabled);
    end();await waiting;a.equal(n.read.disabled,false);a.equal(n.text.textContent,'');
  }
  n.sample.value='note';await n.read.onclick();a.ok(n.text.hidden);
});
