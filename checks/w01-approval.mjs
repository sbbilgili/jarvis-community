// W01. Count actual task writes, including duplicate writes of identical JSON.
import assert from 'node:assert/strict';

export async function checkW01(browser,origin){
  const key='jarvis.community.v1.work.tasks',personal='jarvis.community.v1.tasks';
  for(const [lang,width] of [['tr',360],['en',1280]])for(const locks of [true,false]){
    const ctx=await browser.newContext({viewport:{width,height:840}});
    ctx.setDefaultTimeout(120000);
    const errors=[],writes=[];
    ctx.on('page',page=>page.on('pageerror',e=>errors.push(e.message)));
    ctx.on('request',r=>{if(r.method()!=='GET'||new URL(r.url()).origin!==origin)errors.push('unexpected request')});
    try{
      const p=await ctx.newPage(),peer=await ctx.newPage();
      await peer.goto(origin+'/');
      await p.addInitScript(({lang,locks,key,personal})=>{
        sessionStorage.setItem('jarvis.community.v1.context','work:editor');
        localStorage.setItem('jarvis.community.lang',lang);
        if(!locks)Object.defineProperty(navigator,'locks',{value:undefined});
        window.taskWrites=[];
        const set=Storage.prototype.setItem;
        Storage.prototype.setItem=function(k,v){
          const result=set.call(this,k,v);
          if(this===localStorage&&(k===key||k===personal))taskWrites.push([k,v]);
          return result;
        };
      },{lang,locks,key,personal});
      // Navigation resolves before the asynchronous receipt check renders rows.
      const ready=()=>p.waitForSelector('#reminders[aria-busy="false"]',{state:'attached'});
      await p.goto(origin+'/');
      await ready();
      assert.equal(await p.getAttribute('html','lang'),lang);
      assert.equal(await p.evaluate(()=>!!navigator.locks?.request),locks);
      const send=async text=>{await p.fill('#text',text);await p.press('#text','Enter')};
      const preview=()=>send((lang==='tr'?'Görev ekle ':'Add task ')+'Pilot');
      const hold=()=>peer.evaluate(k=>new Promise(ready=>{
        navigator.locks.request(k,()=>new Promise(done=>{window.releaseTask=done;ready()}));
      }),key);
      const pending=n=>peer.waitForFunction(async ([k,n])=>
        (await navigator.locks.query()).pending.filter(l=>l.name===k).length===n,[key,n]);
      const release=()=>peer.evaluate(async k=>{
        window.releaseTask();
        await navigator.locks.request(k,()=>{});
      },key);
      const snapshot=()=>peer.evaluate(keys=>keys.map(k=>localStorage.getItem(k)),[key,personal]);
      const empty=async()=>{
        assert.deepEqual(await snapshot(),[null,null]);
        assert.deepEqual(await p.evaluate(()=>taskWrites),[]);
      };
      await preview();
      await p.evaluate(()=>{
        window.oldYes=document.querySelector('#confirm').onclick;
        window.oldNo=document.querySelector('#cancel').onclick;
      });
      if(locks){
        await hold();
        await p.click('#confirm');await send(lang==='tr'?'Onayla':'Confirm');
        await pending(2);await empty();
      }
      await p.keyboard.press('Escape');
      assert.ok(await p.isHidden('#draft'));
      await preview();
      await p.evaluate(()=>{oldYes();oldNo()});
      if(locks){await pending(0);await release()}
      await empty();
      assert.ok(await p.isVisible('#draft'));
      assert.match(await p.textContent('#info'),/Pilot/);
      if(locks)await hold();
      await p.evaluate(()=>{
        const button=document.querySelector('#confirm');
        window.freshYes=button.onclick;button.click();button.click();
      });
      if(locks){await pending(2);await empty();await release()}
      await p.waitForSelector('#draft',{state:'hidden'});
      await p.evaluate(()=>{oldYes();freshYes();freshYes()});
      if(locks)await peer.evaluate(k=>navigator.locks.request(k,()=>{}),key);
      const [raw,privateRaw]=await snapshot();
      assert.equal(privateRaw,null);
      writes.push(...await p.evaluate(()=>taskWrites));
      assert.deepEqual(writes,[[key,raw]]);
      const data=JSON.parse(raw);
      assert.equal(data.revision,1);
      assert.deepEqual(data.tasks.map(t=>t.title),['Pilot']);
      await p.reload();await ready();
      assert.equal(await p.locator('#tasks .row').count(),1);
      assert.ok(await p.isHidden('#draft'));
      assert.deepEqual(await snapshot(),[raw,null]);
      assert.deepEqual(await p.evaluate(()=>taskWrites),[]);
      assert.deepEqual(errors,[]);
      console.log('PASS W01',lang,'locks='+locks,'stale=0 cancelled=0 writes=1 revision=1 tasksAfterReload=1 personal=0');
    }finally{await ctx.close()}
  }
}
