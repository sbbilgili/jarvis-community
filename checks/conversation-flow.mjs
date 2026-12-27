// Real chat panel and loopback HTTP. Only synthetic voice and provider events.
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {createRequire} from 'node:module';
import {makeServer} from '../server.mjs';
import {simulateConversation} from './talk.mjs';
const {chromium}=createRequire(import.meta.url)('playwright-core');
if(!process.env.CHROME_PATH)throw Error('Set CHROME_PATH');
const origin='http://127.0.0.1:48321';
const gate=()=>{let open;const wait=new Promise(r=>open=r);return {open,wait}};
async function until(event){
  let timer;
  try{await Promise.race([event.wait,new Promise((_,reject)=>{
    timer=setTimeout(()=>reject(Error('missing provider event')),6000);
  })])}finally{clearTimeout(timer)}
}
async function run(browser,lang,width){
  const tr=lang==='tr',calls=[],posts=[],errors=[];
  const question=tr?'Güneş panelleri nasıl çalışır?':'How do solar panels work?';
  const follow=tr?'Bunu bir çocuk için özetle.':'Summarize it for a child.';
  const answer=(tr?'Hücreler ışığı elektriğe dönüştürür. ':'Cells convert light into electricity. ').repeat(12).trim();
  const short=tr?'Güneşten elektrik alırız.':'We get electricity from sunlight.';
  const entered=gate(),late=gate(),aborted=gate(),work=gate(),finish=gate();
  let clock=10000;
  const server=makeServer({key:'test',now:()=>clock,request:async(_,options)=>{
    const id=calls.push(JSON.parse(options.body).input);
    if(id===3){
      options.signal.addEventListener('abort',()=>aborted.open(),{once:true});
      entered.open();await late.wait;
    }
    if(id===4){work.open();await finish.wait}
    const text=[answer,short,'OLD PRIVATE','WORK','PERSONAL'][id-1];
    return Response.json({output:[{type:'message',content:[{type:'output_text',text}]}]});
  }});
  server.listen(48321,'127.0.0.1');await once(server,'listening');
  const ctx=await browser.newContext({viewport:{width,height:850},serviceWorkers:'block'});
  try{
    await ctx.route('**/*',route=>{
      const req=route.request();
      if(new URL(req.url()).origin!==origin){errors.push('external');return route.abort()}
      if(req.method()==='POST')posts.push(req.postDataJSON());
      return route.continue();
    });
    const p=await ctx.newPage();p.setDefaultTimeout(6000);
    p.on('pageerror',e=>errors.push(e.message));
    await p.addInitScript(simulateConversation);
    await p.goto(origin+'/');if(!tr)await p.click('#en');
    const click=name=>p.click('.chat-'+name);
    const counts=()=>p.evaluate(()=>[inputs.length,outputs.length]);
    const send=async()=>{clock+=5000;await click('send')};
    const input=p.locator('.chat-input'),history=p.locator('.chat-toggle');
    const switchTo=async id=>{
      await p.click('#close');await p.click('#profiles');
      await p.click('.profile-'+id);await p.click('.profile-editor');
      await Promise.all([p.waitForEvent('load'),p.click('.profile-apply')]);
      assert.equal(await p.evaluate(()=>sessionStorage.getItem('jarvis.community.v1.context')),id+':editor');
      await p.click('#ask');
      assert.equal(await p.locator('.chat-message').count(),0);
      assert.equal(await input.inputValue(),'');assert.ok(!await history.isChecked());
      assert.deepEqual(await counts(),[0,0]);
    };
    await p.click('#ask');await p.check('.chat-auto');
    await click('mic');await click('allow');
    await p.evaluate(q=>sayToChat(q),question);
    assert.equal(posts.length,0);await send();
    await p.waitForFunction(()=>outputs.length===1);
    assert.ok(await p.evaluate(()=>outputs[0].text.length<document.querySelector('.chat-answer div').textContent.length));
    await click('mic');
    await p.evaluate(()=>{outputs[0].onend();outputs[0].onerror()});
    assert.deepEqual(await counts(),[2,1]);
    await p.focus('.chat-mic');
    await p.keyboard.down('Enter');await p.keyboard.down('Enter');await p.keyboard.up('Enter');
    assert.deepEqual(await counts(),[2,1],'held stop must not restart capture');
    await click('mic');
    await p.evaluate(()=>sayToChat('OLD INPUT',1));
    assert.equal(await input.inputValue(),'');
    await p.evaluate(q=>sayToChat(q),follow);
    assert.equal(await input.inputValue(),follow);assert.equal(posts.length,1);
    await history.check();await send();await p.waitForFunction(()=>outputs.length===2);
    assert.deepEqual(calls,[question,[{role:'user',content:question},{role:'assistant',content:answer},{role:'user',content:follow}]]);
    assert.ok(!await history.isChecked());
    await p.focus('.chat-play');
    await p.keyboard.down('Enter');await p.keyboard.down('Enter');await p.keyboard.up('Enter');
    await p.evaluate(()=>outputs[1].onend());
    assert.deepEqual(await counts(),[3,2],'held stop must not replay');
    await input.fill('PRIVATE');await send();await until(entered);
    await switchTo('work');await until(aborted);
    await click('mic');assert.deepEqual(await counts(),[0,0]);await click('allow');
    await p.evaluate(()=>sayToChat('WORK ONLY'));await send();await until(work);
    late.open();await new Promise(r=>setImmediate(r));
    assert.ok(await input.isDisabled());assert.equal(await p.locator('.chat-answer').count(),0);
    finish.open();await p.waitForSelector('.chat-answer');
    assert.equal(await p.textContent('.chat-answer div'),'WORK');
    assert.deepEqual(await counts(),[1,0]);
    await switchTo('personal');await input.fill('NEW');await send();
    await p.waitForSelector('.chat-answer');
    assert.equal(await p.textContent('.chat-answer div'),'PERSONAL');
    assert.deepEqual(calls.slice(2),['PRIVATE','WORK ONLY','NEW']);
    assert.deepEqual(posts.slice(2),calls.slice(2).map(question=>({question,language:lang})));
    assert.equal(posts.length,5);
    assert.deepEqual(await counts(),[0,0]);assert.ok(await p.isHidden('#draft'));
    assert.equal(await p.evaluate(()=>Object.keys(localStorage).filter(k=>k.endsWith('.tasks')).length),0);
    assert.deepEqual(errors,[]);
    console.log('PASS',lang,'follow-up=1 late text/audio=0 automatic restart=0 old history=0 external=0');
  }finally{late.open();finish.open();await ctx.close();server.close();server.closeAllConnections()}
}
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--disable-gpu']});
try{
  console.log(process.version,browser.version());
  for(const [lang,width] of [['tr',360],['en',1280]])await run(browser,lang,width);
}finally{await browser.close()}
