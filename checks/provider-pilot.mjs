// Standalone test. Bind only the expected launch address, never an existing server.
import {createRequire} from 'node:module';
import {once} from 'node:events';
import assert from 'node:assert/strict';
import {makeServer} from '../server.mjs';
const {chromium}=createRequire(import.meta.url)('playwright-core');
if(!process.env.CHROME_PATH)throw Error('Set CHROME_PATH to Chromium');
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--disable-gpu']});
const origin='http://127.0.0.1:48321';
console.log(process.version,browser.version());
try{
  for(const lang of ['tr','en'])for(const mode of ['local','cancel','timeout']){
    const local=mode==='local',errors=[];
    let calls=0,posts=0,time=10000,release,signal;
    const gate=new Promise(r=>release=r);
    const reply=text=>Response.json({output:[{type:'message',content:[{type:'output_text',text}]}]});
    const srv=makeServer({key:local?'':'fake',now:()=>time,providerTimeoutMs:mode==='timeout'?300:5000,
      request:async(_,options)=>{
        if(++calls>1)return reply('Fresh');
        signal=options.signal;
        await gate;
        return reply(lang==='tr'?'Görev ekle Gecikmiş':'Add task Late');
      }});
    srv.listen(48321,'127.0.0.1');
    await once(srv,'listening');
    const ctx=await browser.newContext({serviceWorkers:'block'});
    ctx.setDefaultTimeout(6500);
    try{
      await ctx.route('**/*',route=>{
        const req=route.request(),url=new URL(req.url());
        if(url.origin!==origin){errors.push('external');return route.abort()}
        if(req.method()==='POST')posts++;
        return route.continue();
      });
      const p=await ctx.newPage();
      p.on('pageerror',e=>errors.push(e.message));
      p.on('websocket',()=>errors.push('socket'));
      await p.goto(origin+'/');
      if(lang==='en')await p.click('#en');
      await p.evaluate(()=>{
        window.effects=[];
        const draft=document.querySelector('#draft');
        new MutationObserver(()=>effects.push('draft')).observe(draft,{attributes:true,attributeFilter:['hidden']});
        for(const method of ['setItem','clear','removeItem']){
          const original=Storage.prototype[method];
          Storage.prototype[method]=function(...args){effects.push(method);return original.apply(this,args)};
        }
      });
      await p.click('#ask');
      assert.equal(await p.textContent('.chat-mode'),local?(lang==='tr'?'Yerel örnek':'Local example'):'OpenAI API');
      const send=async text=>{await p.fill('.chat-input',text);await p.click('.chat-send')};
      await send('Pilot');
      if(!local){
        if(mode==='cancel'){
          await p.waitForSelector('.chat-input:disabled');
          for(let i=0;i<200&&!signal;i++)await new Promise(r=>setTimeout(r,10));
          assert.ok(signal);
          await p.click('.chat-reset');
        }
        await p.waitForSelector('.chat-input:enabled');
        assert.equal(await p.locator('.chat-answer').count(),0);
        assert.equal(calls,1);
        if(!signal.aborted)await once(signal,'abort',{signal:AbortSignal.timeout(2000)});
        time+=5000;
        await send('Next');
        await p.waitForSelector('.chat-answer');
        release();
        await new Promise(r=>setImmediate(r));
      }
      await p.waitForSelector('.chat-answer');
      assert.equal(await p.locator('.chat-answer').count(),1);
      if(!local)assert.equal(await p.textContent('.chat-answer'),'JarvisFresh');
      await p.click('#close');
      assert.ok(await p.isHidden('#draft'));
      assert.equal(await p.locator('#tasks .row,#reminders .row').count(),0);
      assert.deepEqual(await p.evaluate(()=>effects),[]);
      assert.equal(calls,local?0:2);assert.equal(posts,calls);assert.deepEqual(errors,[]);
      console.log('PASS',lang,mode,'fake='+calls,'posts='+posts,'external=0 writes=0 previews=0');
    }finally{
      release();await ctx.close();srv.close();srv.closeAllConnections();
    }
  }
}finally{await browser.close()}
