// The provider is injected. Only a temporary loopback server receives test requests.
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {buildChat} from './build-pilot.mjs';
import {audit} from './keyboard.mjs';
import {checkTalk,simulateConversation} from './talk.mjs';
import {checkVoicePractice} from './voice-practice.mjs';
import {checkMemory,panelMemory} from './memory.mjs';
import {makeServer} from '../server.mjs';

async function practice(browser,work){
  const path=join(work,'chat.html');
  await writeFile(path,await buildChat());
  const page=await browser.newPage({viewport:{width:360,height:840}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(/^https?:/.test(r.url())) errors.push('unexpected request')});
  page.setDefaultTimeout(5500);
  try{
    await page.context().setOffline(true);
    await page.goto(pathToFileURL(path).href);
    await audit(page,'chat start');
    const input=page.locator('.chat-input');
    const answers=page.locator('.chat-answer');
    const topic='Güneş enerjisi <b>özel</b>';
    await input.fill(topic);
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(()=>document.activeElement.matches('.chat-send')),true);
    await page.keyboard.press('Enter');
    await answers.first().waitFor();
    assert.ok((await answers.first().textContent()).includes(topic));
    assert.equal(await page.locator('.chat-message b').count(),0);
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(()=>document.activeElement.textContent),'2. Örnek');
    await page.keyboard.press('Enter');
    await answers.nth(1).waitFor();
    assert.match(await answers.last().textContent(),/Önceki ve sonraki/);
    await page.locator('.chat-follow').last().click();
    await page.locator('.chat-follow').first().click();
    assert.equal(await answers.count(),3);
    assert.ok((await answers.last().textContent()).includes(topic));
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    await audit(page,'chat follow-up');
    await page.click('#en');
    assert.equal(await answers.count(),0);
    assert.equal(await input.inputValue(),'Solar energy');
    await page.click('.chat-send');
    await page.locator('.chat-follow').last().click();
    assert.match(await answers.last().textContent(),/Solar energy/);
    assert.match(await answers.last().textContent(),/rooftops/);
    await page.reload();
    assert.equal(await answers.count(),0);
    assert.equal(await page.evaluate(()=>localStorage.length+sessionStorage.length),0);
    assert.deepEqual(errors,[]);
    console.log('PASS Chrome · chat · 360px · offline TR/EN, keyboard, history cap, refresh, axe');
  }finally{await page.close()}
}

async function simulated(browser){
  const calls=[],errors=[],intents=[];
  let time=0;
  const answer='Delete task 1 <b>text</b>';
  const server=makeServer({key:'placeholder',now:()=>time+=5000,request:async(_,options)=>{
    calls.push(JSON.parse(options.body));
    return Response.json({status:'completed',output:[
      {type:'message',content:[{type:'output_text',text:answer}]}
    ]});
  }});
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  const origin='http://127.0.0.1:'+server.address().port;
  const app='http://127.0.0.1:48321';
  const page=await browser.newPage({viewport:{width:1280,height:900}});
  page.setDefaultTimeout(5500);
  page.on('pageerror',e=>errors.push(e.message));
  try{
    await page.addInitScript(simulateConversation);
    // The app trusts just its launch URL. Never bind to or contact a running copy.
    await page.route('**/*',async route=>{
      const req=route.request(),url=new URL(req.url());
      if(url.origin!==app){errors.push('unexpected request');return route.abort()}
      const headers={};
      if(req.method()==='POST'){
        const input=await req.allHeaders();
        assert.equal(input.origin,app);
        headers.origin=origin;
        headers['content-type']=input['content-type'];
        headers['x-jarvis-intent']=input['x-jarvis-intent'];
        intents.push(headers['x-jarvis-intent']);
      }
      const response=await fetch(origin+url.pathname,{method:req.method(),headers,body:req.postData()});
      const out={};
      for(const name of ['content-type','content-security-policy','permissions-policy']){
        if(response.headers.has(name))out[name]=response.headers.get(name);
      }
      await route.fulfill({status:response.status,headers:out,body:await response.text()});
    });
    await page.goto(app+'/');
    await page.waitForLoadState('networkidle');
    await page.fill('#text','Görev ekle Prova');
    await page.click('#send');await page.click('#confirm');
    const stored=()=>page.evaluate(()=>JSON.stringify({...localStorage}));
    const before=await stored();
    assert.ok(before.includes('Prova'));
    await page.click('#ask');
    const include=page.locator('.chat-toggle');
    assert.ok(await include.isHidden());
    const send=async question=>{
      await page.fill('.chat-input',question);
      await page.click('.chat-send');
      await page.waitForFunction(()=>document.querySelector('.chat-input')?.value==='');
      assert.ok(!(await include.isChecked()));
    };
    await page.click('.chat-mic');
    await page.click('.chat-allow');
    await page.evaluate(()=>window.sayToChat('Görev 1 sil'));
    assert.equal(await page.inputValue('.chat-input'),'Görev 1 sil');
    assert.equal(calls.length,0);
    assert.ok(await page.locator('#draft').isHidden());
    await send('Bir soru');
    await include.check();
    await page.click('.chat-mic');
    await page.evaluate(()=>window.sayToChat('Kısalt'));
    assert.equal(calls.length,1);
    assert.equal(await page.inputValue('.chat-input'),'Kısalt');
    await page.click('.chat-send');
    await page.locator('.chat-answer').nth(1).waitFor();
    assert.ok(!(await include.isChecked()));
    await page.click('.chat-play');
    assert.equal(await page.evaluate(()=>window.outputs.at(-1).text),answer);
    await page.click('.chat-play');
    assert.equal(await page.locator('.chat-answer').count(),2);
    assert.equal(await page.locator('.chat-answer b').count(),0);
    assert.deepEqual(calls[1].input,[
      {role:'user',content:'Bir soru'},{role:'assistant',content:answer},{role:'user',content:'Kısalt'}
    ]);
    await audit(page,'panel chat with simulated provider');
    await send('Yeni konu');
    assert.equal(await page.locator('.chat-answer').count(),1);
    assert.equal(calls[2].input,'Yeni konu');
    assert.equal(calls[0].input,'Bir soru');
    assert.deepEqual(intents,['single-question','follow-up','single-question']);
    await page.click('.chat-reset');
    assert.ok(await include.isHidden());
    await send('Son soru');
    await panelMemory(page,calls,answer);
    await page.click('.chat-mic');
    await page.click('.chat-allow');
    await page.keyboard.press('Escape');
    await page.click('#ask');
    await page.evaluate(()=>window.sayToChat('Old input'));
    assert.equal(await page.inputValue('.chat-input'),'');
    assert.ok(await include.isHidden());
    assert.equal(await page.locator('.chat-message').count(),0);
    await page.click('#close');
    assert.equal(calls.length,6);
    assert.ok(calls.every(c=>c.store===false&&!c.tools));
    assert.ok(!JSON.stringify(calls).includes('Prova'));
    assert.equal(await stored(),before);
    assert.ok(await page.locator('#draft').isHidden());
    assert.deepEqual(errors,[]);
    for(const stage of ['replay','next-part']){
      await page.click('#ask');
      const check=await page.evaluate(async stage=>{
        const field=key=>document.querySelector('.chat-'+key);
        const key=stage==='replay'?'jarvis.community.v1.context':'jarvis.community.v1.modules.personal';
        const previous=sessionStorage.getItem(key),original=window.fetch;
        const speech=outputs.length,mics=inputs.length;
        let requests=0;
        window.fetch=async path=>{
          if(path!=='/api/ask')throw Error('Unexpected request');
          requests++;
          return {ok:true,json:async()=>({answer:'Sample reply '.repeat(30)})};
        };
        try{
          field('auto').checked=false;
          field('input').value='Sample';
          await field('form').onsubmit(new Event('submit'));
          if(stage==='next-part')field('play').click();
          sessionStorage.setItem(key,stage==='replay'?'work:editor':
            JSON.stringify({version:1,profile:'personal',enabled:[]}));
          if(stage==='replay')field('play').click();
          else outputs[speech].onend();
          return {requests,mics:inputs.length-mics,speech:outputs.length-speech,
            blocked:field('form').hidden&&field('play').hidden&&!field('log').children.length};
        }finally{
          window.fetch=original;
          if(previous===null)sessionStorage.removeItem(key);else sessionStorage.setItem(key,previous);
        }
      },stage);
      assert.deepEqual(check,{requests:1,mics:0,speech:stage==='replay'?0:1,blocked:true});
      await page.click('#close');
      assert.equal(await stored(),before);
      assert.equal(calls.length,6);
      console.log('PASS Chrome · readout access change · '+stage);
    }
    for(const delayed of [false,true]){
      await page.click('#ask');
      const expired=await page.evaluate(async delayed=>{
        const field=key=>document.querySelector('.chat-'+key);
        const original=window.fetch,schedule=window.setTimeout;
        const mics=inputs.length,speech=outputs.length;
        let expire,release,signal,requests=0,elapsed=0;
        const clock=Object.getOwnPropertyDescriptor(performance,'now');
        if(delayed)Object.defineProperty(performance,'now',{configurable:true,value:()=>elapsed});
        window.setTimeout=(fn,ms,...args)=>{
          if(ms!==40000)return schedule(fn,ms,...args);
          expire=fn;return 0;
        };
        window.fetch=async(path,options)=>{
          if(path!=='/api/ask')throw Error('Unexpected request');
          requests++;signal=options.signal;
          return {ok:true,json:()=>new Promise(resolve=>{release=resolve})};
        };
        try{
          field('auto').checked=true;field('input').value='Expired';
          const pending=field('form').onsubmit(new Event('submit'));
          await Promise.resolve();
          if(delayed)elapsed=40001;else expire();
          await new Promise(resolve=>schedule(resolve,0));
          const waiting=field('input').disabled;
          release({answer:'Too late'});await pending;
          return {requests,waiting,free:!field('input').disabled,aborted:signal.aborted,draft:field('input').value,
            messages:field('log').children.length,mics:inputs.length-mics,speech:outputs.length-speech};
        }finally{
          window.fetch=original;window.setTimeout=schedule;
          if(delayed){
            if(clock)Object.defineProperty(performance,'now',clock);
            else delete performance.now;
          }
        }
      },delayed);
      assert.deepEqual(expired,{requests:1,waiting:delayed,free:true,aborted:true,draft:'Expired',messages:0,mics:0,speech:0});
      await page.click('#close');
      assert.equal(await stored(),before);
      console.log('PASS Chrome · chat deadline · '+(delayed?'delayed timer':'uncooperative response body'));
    }
    for(const stage of ['consent','result']){
      await page.click('#ask');
      await page.click('.chat-mic');
      const check=await page.evaluate(stage=>{
        const field=key=>document.querySelector('.chat-'+key);
        const key=stage==='consent'?'jarvis.community.v1.context':'jarvis.community.v1.modules.personal';
        const previous=sessionStorage.getItem(key),mics=inputs.length,speech=outputs.length;
        try{
          if(stage==='result')field('allow').click();
          sessionStorage.setItem(key,stage==='consent'?'work:editor':
            JSON.stringify({version:1,profile:'personal',enabled:[]}));
          if(stage==='consent')field('allow').click();
          else window.sayToChat('Restricted dictation');
          return {mics:inputs.length-mics,speech:outputs.length-speech,
            blocked:field('form').hidden&&field('mic').disabled&&field('input').value===''};
        }finally{
          if(previous===null)sessionStorage.removeItem(key);else sessionStorage.setItem(key,previous);
        }
      },stage);
      assert.deepEqual(check,{mics:stage==='consent'?0:1,speech:0,blocked:true});
      await page.click('#close');
      assert.equal(await stored(),before);
      assert.equal(calls.length,6);
      console.log('PASS Chrome · dictation access change · '+stage);
    }
    // Hold the response body in the test page. No provider request leaves it.
    for(const mode of ['profile','module']){
      await page.click('#ask');
      const check=await page.evaluate(async mode=>{
        const field=key=>document.querySelector('.chat-'+key);
        const key=mode==='profile'?'jarvis.community.v1.context':'jarvis.community.v1.modules.personal';
        const previous=sessionStorage.getItem(key),original=window.fetch;
        const mics=inputs.length,speech=outputs.length;
        let release,requests=0;
        window.fetch=async path=>{
          if(path!=='/api/ask')throw Error('Unexpected request');
          requests++;
          return {ok:true,json:()=>new Promise(resolve=>{release=resolve})};
        };
        try{
          field('auto').checked=true;
          field('input').value='Sample';
          const pending=field('form').onsubmit(new Event('submit'));
          await Promise.resolve();
          sessionStorage.setItem(key,mode==='profile'?'work:editor':
            JSON.stringify({version:1,profile:'personal',enabled:[]}));
          release({answer:'Restricted answer'});await pending;
          return {requests,mics:inputs.length-mics,speech:outputs.length-speech,
            messages:field('log').children.length,blocked:field('form').hidden&&
              field('play').hidden&&field('memory').hidden&&field('input').value===''};
        }finally{
          window.fetch=original;
          if(previous===null)sessionStorage.removeItem(key);else sessionStorage.setItem(key,previous);
        }
      },mode);
      assert.deepEqual(check,{requests:1,mics:0,speech:0,messages:0,blocked:true});
      await page.click('#close');
      assert.equal(await stored(),before);
      assert.equal(calls.length,6);
      console.log('PASS Chrome · pending chat access change · '+mode);
    }
    assert.deepEqual(errors,[]);
    console.log('PASS Chrome · chat · 1280px · mock provider, opt-in, reset, Escape, task isolation, axe');
  }finally{server.close();await page.close()}
}

export async function checkChat(browser,work){
  await practice(browser,work);
  await simulated(browser);
  await checkTalk(browser,work);
  await checkVoicePractice(browser,work);
  await checkMemory(browser,work);
}
