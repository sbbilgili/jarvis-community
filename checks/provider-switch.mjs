// Test-only routing. Production chat has no live provider selector.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {once} from 'node:events';
import {mkdtemp,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {makeServer} from '../server.mjs';
import {buildConsent} from './build-pilot.mjs';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const origin='http://127.0.0.1:48321';
const gate=()=>{let open;const wait=new Promise(r=>open=r);return {open,wait}};
async function until(event){
  let timer;
  try{
    await Promise.race([event.wait,new Promise((_,reject)=>{
      timer=setTimeout(()=>reject(Error('missing provider event')),6000);
    })]);
  }finally{clearTimeout(timer)}
}
const reply=text=>Response.json({status:'completed',output:[{type:'message',content:[{type:'output_text',text}]}]});

async function consent(p,file){
  await p.goto(file);
  const review=async()=>{await p.click('#wake');await p.click('#review')};
  const counts=async(a,b)=>assert.deepEqual(await p.evaluate(()=>['countA','countB'].map(id=>
    Number(document.getElementById(id).textContent))),[a,b]);
  await review();
  await p.evaluate(()=>window.oldApproval=document.querySelector('#approve').onclick);
  await p.selectOption('#provider','B');await review();
  await p.evaluate(()=>oldApproval());await counts(0,0);
  assert.ok(await p.isEnabled('#approve'));
  await p.click('#approve');await counts(0,1);
  await p.selectOption('#provider','A');await p.selectOption('#mode','silent');
  await review();await p.click('#approve');await counts(1,1);
  await p.selectOption('#provider','B');await p.selectOption('#mode','fast');
  await review();await p.evaluate(()=>oldApproval());await counts(1,1);
  assert.ok(await p.isEnabled('#approve'));
  await p.click('#approve');await counts(1,2);
  console.log('PASS TekOnay: old approval=0 calls, silent A retired, B=2 explicit approvals');
}

async function chat(p,lang){
  let target='A',clock=10000;
  const entered=gate(),late=gate(),waiting=gate(),fresh=gate(),stopped=gate();
  const a=[],b=[],posts=[];
  const A=async(input,signal)=>{
    a.push(input);
    if(a.length===2){
      signal.addEventListener('abort',()=>stopped.open(),{once:true});
      entered.open();await late.wait;
      return reply('A-LATE-DELETE');
    }
    return reply('A-private-answer');
  };
  const B=async input=>{
    b.push(input);
    if(b.length===1){waiting.open();await fresh.wait}
    return reply('B-answer-'+b.length);
  };
  const server=makeServer({key:'fixture',now:()=>clock,request:(_,options)=>{
    const body=JSON.parse(options.body);
    return target==='A'?A(body.input,options.signal):B(body.input);
  }});
  server.listen(48321,'127.0.0.1');await once(server,'listening');
  const record=r=>{if(r.method()==='POST')posts.push(r.postDataJSON())};
  p.on('request',record);
  const send=async(q,history=false)=>{
    clock+=5000;
    await p.fill('.chat-input',q);
    if(history)await p.check('.chat-toggle');
    else assert.ok(!await p.isChecked('.chat-toggle'));
    await p.click('.chat-send');
  };
  const answer=async text=>p.locator('.chat-answer div').filter({hasText:text}).waitFor();
  const switchTo=async id=>{
    await p.click('#close');target=id;await p.click('#ask');
    assert.equal(await p.locator('.chat-message').count(),0);
    assert.equal(await p.inputValue('.chat-input'),'');
    assert.ok(!await p.isChecked('.chat-toggle'));
  };
  try{
    await p.goto(origin+'/');
    await p.click('#'+lang);
    const stored=()=>p.evaluate(()=>JSON.stringify({...localStorage}));
    const before=await stored();
    await p.click('#ask');
    await send('A-private');await answer('A-private-answer');
    await p.evaluate(()=>{
      const form=document.querySelector('.chat-form'),input=document.querySelector('.chat-input');
      window.replay=()=>{input.value='A-retired';return form.onsubmit(new Event('submit'))};
    });
    await send('A-pending',true);await until(entered);
    await switchTo('B');await until(stopped);
    await p.evaluate(()=>replay());
    assert.equal(posts.length,2);assert.equal(b.length,0);
    assert.deepEqual(a,['A-private',[{role:'user',content:'A-private'},
      {role:'assistant',content:'A-private-answer'},{role:'user',content:'A-pending'}]]);
    await send('B-first');await until(waiting);
    assert.deepEqual(b,['B-first']);
    late.open();await new Promise(r=>setImmediate(r));
    assert.ok(await p.isDisabled('.chat-input'));
    assert.equal(await p.locator('.chat-answer').count(),0);
    fresh.open();await answer('B-answer-1');
    await send('B-second');await answer('B-answer-2');
    await send('B-third',true);await answer('B-answer-3');
    assert.deepEqual(b,['B-first','B-second',[{role:'user',content:'B-second'},
      {role:'assistant',content:'B-answer-2'},{role:'user',content:'B-third'}]]);
    assert.deepEqual(posts.slice(2),[{question:'B-first',language:lang},{question:'B-second',language:lang},
      {question:'B-third',language:lang,history:[{question:'B-second',answer:'B-answer-2'}]}]);
    assert.doesNotMatch(await p.textContent('.chat-log'),/A-|B-first/);
    await switchTo('A');assert.equal(a.length,2);
    await send('A-return');await answer('A-private-answer');
    assert.equal(a.length,3);assert.equal(a[2],'A-return');
    assert.deepEqual(posts[5],{question:'A-return',language:lang});
    assert.equal(posts.length,6);
    await p.click('#close');assert.equal(await stored(),before);
    assert.ok(await p.isHidden('#draft'));
    console.log('PASS',lang,'A>B>A: old posts=0, B before send=0, late A ignored, B history off=0 on=1 B-only, A return history=0');
  }finally{
    late.open();fresh.open();p.off('request',record);
    server.close();server.closeAllConnections();
  }
}

if(!process.env.CHROME_PATH)throw Error('Set CHROME_PATH');
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--disable-gpu']});
const dir=await mkdtemp(join(tmpdir(),'jarvis-switch-'));
const file=join(dir,'consent.html'),url=pathToFileURL(file).href;
const errors=[];
try{
  console.log(process.version,browser.version());
  await writeFile(file,await buildConsent());
  for(const lang of ['tr','en']){
    const ctx=await browser.newContext({serviceWorkers:'block'});
    try{
      await ctx.route('**/*',route=>{
        const path=route.request().url();
        if(path===url||new URL(path).origin===origin)return route.continue();
        errors.push('external');return route.abort();
      });
      const p=await ctx.newPage();p.setDefaultTimeout(6000);
      p.on('pageerror',e=>errors.push(e.message));p.on('websocket',()=>errors.push('socket'));
      if(lang==='tr')await consent(p,url);
      await chat(p,lang);
      assert.deepEqual(errors,[]);
    }finally{await ctx.close()}
  }
  console.log('PASS external requests=0');
}finally{await browser.close();await rm(dir,{recursive:true,force:true})}
