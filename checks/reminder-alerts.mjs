// Real DOM and shared browser storage. Time, visibility, focus and speech are synthetic.
import assert from 'node:assert/strict';
// Load the accessibility tooling only when a scenario requests an audit.
async function audit(...args){return (await import('./keyboard.mjs')).audit(...args)}
export async function measureWakeDelivery(browser,origin){
  for(const [lang,width] of [['tr',360],['en',1280]]){
    for(const withLocks of [true,false]){
      const ctx=await browser.newContext({viewport:{width,height:840},reducedMotion:'reduce'});
      try{
        ctx.setDefaultTimeout(120000);
        await ctx.addInitScript(simulatedPanel);
        await ctx.addInitScript(lang=>localStorage.setItem('jarvis.community.lang',lang),lang);
        await checkDeliveredClose(ctx,origin,'jarvis.community.v1.tasks',lang,withLocks);
        if(!withLocks)await beforePublishClose(ctx,origin,lang);
      }finally{await ctx.close()}
    }
  }
}

export function simulatedPanel(){
  window.sample={time:1000,hidden:false,focus:false,spoken:[],delay:false};
  Date.now=()=>sample.time;
  const interval=window.setInterval;
  window.setInterval=(fn,ms,...rest)=>{
    if(ms!==1000)return interval(fn,ms,...rest);
    sample.tick=fn;
    return 1;
  };
  Object.defineProperty(document,'hidden',{get:()=>sample.hidden});
  document.hasFocus=()=>sample.focus;
  window.addEventListener('storage',e=>{if(sample.delay)e.stopImmediatePropagation()});
  Object.defineProperty(window,'speechSynthesis',{value:Object.assign(new EventTarget(),{
    getVoices:()=>['tr-TR','en-US'].map(lang=>({lang,localService:true})),
    cancel(){sample.last?.onerror?.()},
    speak(utterance){
      if(sample.fail)throw Error('test output unavailable');
      sample.last=utterance;sample.spoken.push(utterance.text);utterance.onstart?.();
    }
  })});
  window.SpeechSynthesisUtterance=class{constructor(text){this.text=text}};
}
const readyAlerts=(...tabs)=>Promise.all(tabs.map(tab=>tab.waitForFunction(()=>{
  const list=document.querySelector('#reminders');
  return list&&list.getAttribute('aria-busy')!=='true';
})));
export async function checkReminderAlerts(browser,origin){
  for(const [width,lang] of [[360,'tr'],[1280,'en']]){
    const name='reminder return · '+width+'px · '+lang,errors=[];
    const ctx=await browser.newContext({viewport:{width,height:840},reducedMotion:'reduce'});
    ctx.setDefaultTimeout(6000);
    ctx.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));
    ctx.on('request',r=>{if(r.method()!=='GET'||new URL(r.url()).origin!==origin)errors.push('unexpected request')});
    await ctx.addInitScript(simulatedPanel);
    const key='jarvis.community.v1.tasks',title='<b>Alpha</b>';
    const initial={revision:1,nextId:6,tasks:[],reminders:[
      {id:2,title:'Beta',at:2100},{id:1,title,at:2000},{id:3,title:'Move',at:3000}]};
    try{
      const p=await ctx.newPage(),q=await ctx.newPage();
      await p.goto(origin+'/');
      await p.evaluate(({key,initial,lang})=>{
        localStorage.setItem(key,JSON.stringify(initial));
        localStorage.setItem('jarvis.community.lang',lang);
      },{key,initial,lang});
      await p.reload();await q.goto(origin+'/');await readyAlerts(p,q);
      for(const tab of [p,q]){
        await tab.click('#sound');
        await tab.evaluate(focused=>{
          sample.focus=focused;sample.spoken=[];sample.time=2500;sample.tick();sample.tick();
        },tab===p);
        await readyAlerts(tab);
        if(tab===p){
          assert.equal(await tab.textContent('#headline'),lang==='en'?'2 reminders due':'2 hatırlatıcının zamanı geldi');
          assert.equal(await tab.textContent('#info'),title+' · Beta');
        }else assert.doesNotMatch(await tab.textContent('#info'),/Alpha|Beta/);
        assert.equal(await tab.locator('#info b').count(),0);
        assert.equal(await tab.locator('#reminders .due').count(),2);
        const words=await tab.evaluate(()=>sample.spoken);
        assert.equal(words.length,tab===p?1:0);
        if(words.length)assert.ok(words[0].endsWith(title+' · Beta'));
      }
      await audit(p,name);
      // Changing focus after both tabs observed the same batch must not replay it.
      for(const foreground of [q,p]){
        for(const tab of [p,q])await tab.evaluate(focused=>{
          sample.focus=focused;
          if(focused)window.dispatchEvent(new Event('focus'));
          sample.tick();
        },tab===foreground);
      }
      const spoken=await Promise.all([p,q].map(tab=>tab.evaluate(()=>sample.spoken.length)));
      assert.deepEqual(spoken,[1,0]);
      console.log('PASS Chrome · '+name+' · two focus transfers without replay');
      await ctx.setOffline(true);
      await p.evaluate(()=>{
        sample.hidden=true;sample.delay=true;
        document.dispatchEvent(new Event('visibilitychange'));
      });
      const changed={...initial,revision:2,reminders:[{id:3,title:'Move',at:20000},{id:4,title:'New',at:5000}]};
      await q.evaluate(({key,changed})=>localStorage.setItem(key,JSON.stringify(changed)),{key,changed});
      await p.evaluate(()=>{sample.time=12000;sample.tick()});
      assert.equal(await p.textContent('#info'),title+' · Beta');
      await p.evaluate(()=>{
        sample.hidden=false;document.dispatchEvent(new Event('visibilitychange'));
        window.dispatchEvent(new Event('focus'));sample.tick();
      });
      await p.waitForFunction(()=>document.getElementById('info').textContent==='New');
      assert.equal(await p.textContent('#info'),'New');
      assert.equal(await p.locator('#reminders .due').count(),1);
      assert.equal(await p.evaluate(()=>sample.spoken.length),1);
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      assert.deepEqual(await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key),changed);
      await ctx.setOffline(false);
      await checkStaggered(p,q,key,lang,width);
      await checkPanelSound(p,key,lang,width);
      await checkWakePair(p,q,key,lang);
      await checkOwnerClose(p,q,key,lang);
      await p.close();
      // Independent storage for each run. A receipt from the first run
      // must not suppress an identical synthetic occurrence in the second.
      for(const enabled of [true,false]){
        const separate=await browser.newContext({viewport:{width,height:840},reducedMotion:'reduce'});
        try{
          separate.on('page',page=>page.on('pageerror',e=>errors.push(e.message)));
          separate.on('request',r=>{if(r.method()!=='GET'||new URL(r.url()).origin!==origin)errors.push('unexpected request')});
          await separate.addInitScript(simulatedPanel);
          await separate.addInitScript(([url,l])=>{if(location.origin===url)localStorage.setItem('jarvis.community.lang',l)},[origin,lang]);
          await checkDeliveredClose(separate,origin,key,lang,enabled);
        }finally{await separate.close()}
      }
      assert.deepEqual(errors,[]);
      console.log('PASS Chrome · '+name);
    }finally{await ctx.close()}
  }
}

// Time thresholds vary by runner. Gate on stable controls and accurate visibility,
// and record elapsed times separately for performance comparisons.
async function checkGuide(p,ctx,key,lang,width){
  const name='show reminder filter · '+width+'px · '+lang;
  await p.evaluate(({key,lang})=>{
    localStorage.setItem('jarvis.community.lang',lang);
    localStorage.setItem(key,JSON.stringify({revision:1,nextId:3,tasks:[],reminders:[
      {id:1,at:900,title:'Alpha'},{id:2,at:3000,title:'Beta'}
    ]}));
  },{key,lang});
  await p.reload();await readyAlerts(p);
  await ctx.setOffline(true);
  const before=await p.evaluate(()=>{
    const bar=document.getElementById('alarmFilters');
    sample.clicks=[];sample.marks=[];sample.stopped=false;
    bar.addEventListener('click',e=>sample.clicks.push({id:e.target.id,stopped:sample.stopped}));
    new MutationObserver(changes=>{
      for(const {target,oldValue} of changes){
        if(oldValue===null)sample.marks.push({id:target.id,stopped:sample.stopped});
      }
    }).observe(bar,{subtree:true,attributes:true,attributeOldValue:true,attributeFilter:['data-guide']});
    // Keep a reference to invoke even after cancellation.
    const schedule=window.setTimeout;
    window.setTimeout=(fn,ms,...args)=>{
      if(ms===12000)sample.expire=fn;
      return schedule(fn,ms,...args);
    };
    return JSON.stringify(localStorage);
  });
  const command=lang==='tr'?'Yaklaşan hatırlatıcıların düğmesini göster':'Show the upcoming reminders button';
  const send=async()=>{await p.fill('#text',command);await p.press('#text','Enter')};
  const unchanged=async()=>{
    assert.equal(await p.evaluate(()=>document.activeElement.id),'text');
    assert.equal(await p.getAttribute('#alarmAll','aria-pressed'),'true');
    assert.equal(await p.getAttribute('#alarmUpcoming','aria-pressed'),'false');
    assert.equal(await p.locator('#reminders .row:not([hidden])').count(),2);
    assert.equal(await p.textContent('#info'),'Alpha');
    assert.equal(await p.evaluate(()=>JSON.stringify(localStorage)),before);
    assert.deepEqual(await p.evaluate(()=>sample.spoken),[]);
  };
  await send();await unchanged();
  assert.match(await p.textContent('#alarmGuide'),lang==='tr'?/Yaklaşan.*Esc/:/Upcoming.*Esc/);
  const mark=p.locator('[data-guide]');
  assert.equal(await mark.count(),1);assert.equal(await mark.getAttribute('id'),'alarmUpcoming');
  assert.ok(await mark.isVisible());
  assert.equal(await mark.evaluate(el=>getComputedStyle(el,'::after').pointerEvents),'none');
  assert.equal(await mark.evaluate(el=>getComputedStyle(el,'::after').borderTopStyle),'dashed');
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await audit(p,name);
  await p.keyboard.press('Escape');
  assert.equal(await mark.count(),0);
  const counts=await p.evaluate(async()=>{
    sample.stopped=true;sample.expire();sample.tick();
    await new Promise(resolve=>requestAnimationFrame(()=>resolve()));
    const actions=[...sample.marks,...sample.clicks];
    return {
      wrongTarget:actions.filter(e=>e.id!=='alarmUpcoming').length,
      afterStop:actions.filter(e=>e.stopped).length,
      duplicates:actions.length-new Set(actions.map(e=>e.id)).size,
      clicks:sample.clicks.length,marks:sample.marks.length
    };
  });
  console.log('Guide counters · '+lang+' · '+JSON.stringify(counts));
  assert.deepEqual(counts,{wrongTarget:0,afterStop:0,duplicates:0,clicks:0,marks:1});
  await unchanged();assert.equal(await p.textContent('#alarmGuide'),'');
  await send();await p.click('#alarmUpcoming');
  assert.equal(await mark.count(),0);
  assert.equal(await p.getAttribute('#alarmUpcoming','aria-pressed'),'true');
  assert.equal(await p.evaluate(()=>sample.clicks.length),1);
  assert.equal(await p.evaluate(()=>JSON.stringify(localStorage)),before);
  console.log('PASS Chrome · '+name);
  await checkApply(p,lang,width,send,unchanged,before);
  const after=await p.evaluate(()=>JSON.stringify(localStorage));
  const expected=JSON.parse(before);
  expected['jarvis.community.v1.reminder.receipts']=JSON.stringify([[1,900],[2,3000]]);
  assert.deepEqual(JSON.parse(after),expected);
  await checkCorrection(p,lang,width,send,after);
  await checkTour(p,lang,width,after);
  await ctx.setOffline(false);
}

async function checkApply(p,lang,width,show,unchanged,before){
  const name='apply shown reminder filter · '+width+'px · '+lang;
  const apply=async()=>{
    await p.fill('#text',lang==='tr'?'Şimdi uygula':'Apply now');
    await p.press('#text','Enter');
  };
  await p.click('#alarmAll');
  await p.evaluate(()=>{
    const bar=document.getElementById('alarmFilters');
    sample.clicks=[];sample.applied=[];sample.stopped=true;
    new MutationObserver(records=>{
      for(const {target,oldValue} of records){
        if(oldValue==='false'&&target.getAttribute('aria-pressed')==='true')
          sample.applied.push({id:target.id,stopped:sample.stopped});
      }
    }).observe(bar,{subtree:true,attributes:true,attributeOldValue:true,attributeFilter:['aria-pressed']});
  });
  await show();await p.keyboard.press('Escape');await apply();await unchanged();
  for(const mode of ['removed','replaced','hidden','ambiguous','expired','profile']){
    await show();
    await p.evaluate(mode=>{
      const b=document.getElementById('alarmUpcoming'),bar=b.parentElement;
      let restore;
      if(mode==='removed'){b.remove();restore=()=>bar.append(b)}
      if(mode==='replaced'){
        const copy=b.cloneNode(true);
        b.replaceWith(copy);restore=()=>copy.replaceWith(b);
      }
      if(mode==='hidden'){b.style.visibility='hidden';restore=()=>b.style.removeProperty('visibility')}
      if(mode==='ambiguous'){
        const copy=b.cloneNode(true);
        bar.append(copy);restore=()=>copy.remove();
      }
      if(mode==='expired'){sample.expire();restore=()=>{}}
      if(mode==='profile'){
        const key='jarvis.community.v1.context',old=sessionStorage.getItem(key);
        sessionStorage.setItem(key,'work:viewer');
        restore=()=>old===null?sessionStorage.removeItem(key):sessionStorage.setItem(key,old);
      }
      sample.restore=restore;
    },mode);
    await apply();
    assert.match(await p.textContent('#alarmGuide'),lang==='tr'?/değişmedi/:/No change/);
    assert.equal(await p.locator('[data-guide]').count(),0);
    await p.evaluate(()=>sample.restore());await unchanged();
    await apply();await unchanged();
    assert.equal(await p.locator('[data-guide]').count(),0);
  }
  await show();await p.evaluate(()=>{sample.stopped=false});await apply();
  assert.equal(await p.evaluate(()=>document.activeElement.id),'text');
  assert.equal(await p.getAttribute('#alarmUpcoming','aria-pressed'),'true');
  assert.equal(await p.getAttribute('#alarmAll','aria-pressed'),'false');
  assert.equal(await p.locator('#reminders .row:not([hidden])').count(),1);
  assert.ok(await p.isVisible('#reminder-2-dismiss'));
  assert.equal(await p.textContent('#alarmGuide'),lang==='tr'?'Seçili · Yaklaşan (1)':'Selected · Upcoming (1)');
  assert.equal(await p.locator('[data-guide]').count(),0);
  await audit(p,name);
  await apply();
  assert.match(await p.textContent('#alarmGuide'),lang==='tr'?/değişmedi/:/No change/);
  const counts=await p.evaluate(async()=>{
    sample.stopped=true;sample.expire();sample.tick();
    await new Promise(resolve=>requestAnimationFrame(()=>resolve()));
    const a=sample.applied;
    return {
      wrongTarget:a.filter(e=>e.id!=='alarmUpcoming').length,afterStop:a.filter(e=>e.stopped).length,
      duplicates:a.length-new Set(a.map(e=>e.id)).size,clicks:sample.clicks.length,selections:a.length
    };
  });
  console.log('Apply counters · '+lang+' · '+JSON.stringify(counts));
  assert.deepEqual(counts,{wrongTarget:0,afterStop:0,duplicates:0,clicks:0,selections:1});
  assert.equal(await p.textContent('#info'),'Alpha');
  assert.equal(await p.evaluate(()=>JSON.stringify(localStorage)),before);
  assert.deepEqual(await p.evaluate(()=>sample.spoken),[]);
  await p.evaluate(()=>{sample.time=3000;sample.tick()});await readyAlerts(p);
  assert.equal(await p.textContent('#info'),'Beta');
  assert.ok(await p.isVisible('#alarmEmpty'));
  console.log('PASS Chrome · '+name);
}

async function checkCorrection(p,lang,width,show,before){
  const name='correct reminder guide · '+width+'px · '+lang;
  const send=async text=>{await p.fill('#text',text);await p.press('#text','Enter')};
  const correction=lang==='tr'?'Vazgeç, sadece Zamanı gelen düğmesini göster':
    'Cancel, just show the due reminders button';
  const apply=lang==='tr'?'Şimdi uygula':'Apply now';
  const mark=p.locator('[data-guide]');
  await p.click('#alarmAll');
  const info=await p.textContent('#info');
  await show();
  assert.equal(await mark.getAttribute('id'),'alarmUpcoming');
  await p.evaluate(()=>{
    sample.previous=sample.expire;
    sample.marks=[];sample.applied=[];sample.clicks=[];sample.stopped=false;
  });
  await send(correction);
  const unchanged=async()=>{
    assert.equal(await p.getAttribute('#alarmAll','aria-pressed'),'true');
    assert.equal(await p.locator('#reminders .row:not([hidden])').count(),2);
    assert.equal(await p.evaluate(()=>document.activeElement.id),'text');
    assert.equal(await p.textContent('#info'),info);
    assert.equal(await p.evaluate(()=>JSON.stringify(localStorage)),before);
    assert.deepEqual(await p.evaluate(()=>sample.spoken),[]);
  };
  const check=async()=>{
    await unchanged();
    assert.equal(await mark.count(),1);
    assert.equal(await mark.getAttribute('id'),'alarmDue');
    assert.match(await p.textContent('#alarmGuide'),lang==='tr'?/Zamanı gelen.*Yalnızca/:/Due.*Guide only/);
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  };
  await check();await audit(p,name);
  await p.evaluate(()=>sample.previous());
  await send(correction);await send(apply);await check();
  await p.keyboard.press('Escape');
  assert.equal(await mark.count(),0);
  await p.evaluate(()=>{sample.stopped=true;sample.previous();sample.expire();sample.tick()});
  await send(apply);await unchanged();
  const counts=await p.evaluate(()=>{
    const marks=sample.marks,actions=[...marks,...sample.applied,...sample.clicks];
    return {
      wrongTarget:actions.filter(e=>e.id!=='alarmDue').length,afterStop:actions.filter(e=>e.stopped).length,
      duplicates:marks.length-new Set(marks.map(e=>e.id)).size,clicks:sample.clicks.length,
      selections:sample.applied.length,marks:marks.length
    };
  });
  console.log('Correction counters · '+lang+' · '+JSON.stringify(counts));
  assert.deepEqual(counts,{wrongTarget:0,afterStop:0,duplicates:0,clicks:0,selections:0,marks:1});
  await show();
  await p.evaluate(()=>{document.getElementById('alarmDue').style.display='none'});
  await send(correction);await unchanged();assert.equal(await mark.count(),0);
  await p.evaluate(()=>document.getElementById('alarmDue').style.removeProperty('display'));
  await send(apply);await unchanged();
  await show();await send(correction);await p.click('#alarmDue');
  assert.equal(await mark.count(),0);assert.equal(await p.getAttribute('#alarmDue','aria-pressed'),'true');
  assert.equal(await p.evaluate(()=>sample.clicks.length),1);
  assert.equal(await p.evaluate(()=>JSON.stringify(localStorage)),before);
  console.log('PASS Chrome · '+name);
}

export async function checkReminderLists(browser,origin){
  for(const [width,lang] of [[360,'tr'],[1280,'en']]){
    const name='reminder list · '+width+'px · '+lang,errors=[];
    const ctx=await browser.newContext({viewport:{width,height:840},reducedMotion:'reduce'});
    ctx.setDefaultTimeout(7000);
    ctx.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));
    ctx.on('request',r=>{if(r.method()!=='GET'||new URL(r.url()).origin!==origin)errors.push('unexpected request')});
    await ctx.addInitScript(simulatedPanel);
    try{
      const p=await ctx.newPage(),key='jarvis.community.v1.tasks';
      await p.goto(origin+'/');
      await checkGuide(p,ctx,key,lang,width);
      const raw=await p.evaluate(({key,lang})=>{
        // Reserve IDs 1 and 2 for the guide. Its second receipt is also due at 3000.
        const reminders=Array.from({length:1000},(_,i)=>({id:i+101,at:2000+i*1000,title:'Sample '+i}));
        localStorage.setItem(key,JSON.stringify({revision:8,nextId:1101,tasks:[],reminders}));
        localStorage.setItem('jarvis.community.lang',lang);
        return localStorage.getItem(key);
      },{key,lang});
      await p.reload();await readyAlerts(p);await ctx.setOffline(true);
      const result=await p.evaluate(()=>{
        const rows=Array.from(document.querySelectorAll('#reminders .row'));
        const controls=rows.map(row=>row.querySelector('button[id$="-dismiss"]'));
        controls[1].focus();
        const start=performance.now();
        for(let i=0;i<500;i++)sample.tick();
        const idle=performance.now();
        sample.time=2000;sample.tick();
        const done=performance.now();
        const updated=document.querySelectorAll('#reminders .row');
        return {
          load:performance.getEntriesByType('navigation')[0].duration,
          idle:idle-start,update:done-idle,total:updated.length,
          kept:rows.filter((r,i)=>r===updated[i]&&r.querySelector('button[id$="-dismiss"]')===controls[i]).length,
          focus:document.activeElement.id,due:document.querySelectorAll('#reminders .due').length
        };
      });
      await readyAlerts(p);
      assert.equal(result.total,1000);assert.equal(result.kept,1000);assert.equal(result.due,1);
      assert.equal(result.focus,'reminder-102-dismiss');
      await p.focus('#alarmUpcoming');await p.keyboard.press('Enter');
      assert.equal(await p.getAttribute('#alarmUpcoming','aria-pressed'),'true');
      assert.equal(await p.locator('#reminders .row:not([hidden])').count(),999);
      assert.ok(await p.evaluate(()=>document.getElementById('reminders').clientHeight>=100));
      await p.click('#reminder-102-dismiss');
      assert.ok(await p.isVisible('#cancel'));
      await p.keyboard.press('Escape');
      assert.equal(await p.evaluate(()=>document.activeElement.id),'reminder-102-dismiss');
      await p.evaluate(()=>{sample.time=3000;sample.tick()});await readyAlerts(p);
      assert.equal(await p.evaluate(()=>document.activeElement.id),'alarmUpcoming');
      assert.equal(await p.textContent('#info'),'Sample 1');
      await p.focus('#alarmDue');await p.keyboard.press('Space');
      assert.equal(await p.textContent('#alarmDue'),lang==='tr'?'Zamanı gelen (2)':'Due (2)');
      assert.equal(await p.locator('#reminders .row:not([hidden])').count(),2);
      await p.evaluate(()=>{sample.time=1500;sample.tick()});await readyAlerts(p);
      assert.ok(await p.isVisible('#alarmEmpty'));
      assert.equal(await p.locator('#reminders .row:not([hidden])').count(),0);
      await p.click('#clock');
      await p.evaluate(()=>{sample.time=3000;sample.tick()});await readyAlerts(p);
      assert.ok(!(await p.textContent('#info')).includes('Sample'));
      assert.ok(await p.isHidden('#alarmEmpty'));
      assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),raw);
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      assert.deepEqual(errors,[]);
      console.log('Reminder metrics · '+lang+' · '+JSON.stringify(result));
      console.log('PASS Chrome · '+name);
    }finally{await ctx.close()}
  }
}

async function checkTour(p,lang,width,before){
  const name='pause reminder tour · '+width+'px · '+lang;
  // checkApply advanced the shared clock and delivered the second reminder.
  const info=await p.textContent('#info');
  assert.equal(info,'Beta');
  const [start,resume,stop]=lang==='tr'?['Filtreleri tanıt','Devam et','Durdur']:['Tour filters','Continue','Stop'];
  const send=async command=>{await p.fill('#text',command);await p.press('#text','Enter')};
  const check=async (id,mode)=>{
    assert.deepEqual(await p.locator('[data-guide]').evaluateAll(nodes=>nodes.map(n=>n.id)),id?[id]:[]);
    assert.equal(await p.getAttribute('#alarmGuide','data-tour'),mode);
    assert.equal(await p.getAttribute('#alarmAll','aria-pressed'),'true');
    assert.equal(await p.locator('#reminders .row:not([hidden])').count(),2);
    assert.equal(await p.evaluate(()=>document.activeElement.id),'text');
    assert.equal(await p.textContent('#info'),info);
    assert.equal(await p.evaluate(()=>JSON.stringify(localStorage)),before);
    assert.deepEqual(await p.evaluate(()=>sample.spoken),[]);
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  };
  await p.click('#alarmAll');
  await p.evaluate(()=>{
    sample.clicks=[];sample.applied=[];sample.marks=[];sample.stopped=false;
    const schedule=window.setTimeout;
    window.setTimeout=(fn,ms,...args)=>{
      if(ms===6000)sample.step=fn;
      if(ms===60000)sample.limit=fn;
      return schedule(fn,ms,...args);
    };
  });
  await send(start);await check('alarmAll','running');
  await p.evaluate(()=>{sample.oldStep=sample.step});
  await p.mouse.move(12,18);await check('alarmAll','paused');
  await p.evaluate(()=>{sample.oldStep();sample.tick();sample.oldLimit=sample.limit});
  await check('alarmAll','paused');await audit(p,name);
  await send(resume);await check('alarmAll','running');
  await p.evaluate(()=>{sample.oldStep();sample.oldLimit();sample.step()});
  await check('alarmDue','running');
  await p.keyboard.press('ArrowLeft');await check('alarmDue','paused');
  await send(stop);await check(null,null);
  assert.match(await p.textContent('#alarmGuide'),/2\/3/);
  await p.evaluate(()=>{sample.stopped=true;sample.oldStep();sample.step();sample.limit();sample.tick()});
  await send(resume);await check(null,null);
  const counts=await p.evaluate(()=>{
    const marks=sample.marks,actions=[...marks,...sample.applied,...sample.clicks];
    return {
      wrongTarget:actions.filter((e,i)=>e.id!==['alarmAll','alarmDue'][i]).length,
      afterStop:actions.filter(e=>e.stopped).length,duplicates:marks.length-new Set(marks.map(e=>e.id)).size,
      clicks:sample.clicks.length,selections:sample.applied.length,marks:marks.length
    };
  });
  console.log('Tour counters · '+lang+' · '+JSON.stringify(counts));
  assert.deepEqual(counts,{wrongTarget:0,afterStop:0,duplicates:0,clicks:0,selections:0,marks:2});
  await send(start);await p.keyboard.press('ArrowLeft');
  await p.evaluate(()=>{document.getElementById('alarmUpcoming').disabled=true});
  await send(resume);await check(null,null);
  await p.evaluate(()=>{document.getElementById('alarmUpcoming').disabled=false});
  await send(start);await p.evaluate(()=>sample.step());await check('alarmDue','running');
  await p.evaluate(()=>sample.step());await check('alarmUpcoming','running');
  await p.evaluate(()=>sample.step());await check(null,null);
  assert.match(await p.textContent('#alarmGuide'),/3\/3/);
  console.log('PASS Chrome · '+name);
}

// Two live pages share storage. Hold storage notifications until after the timer
// to exercise the reread path, then replay the event against the latest state.
async function checkStaggered(p,q,key,lang,width){
  const name='staggered reminder alerts · '+width+'px · '+lang;
  const postponed={id:1,title:'Moved',at:8300},fresh={id:3,title:'New',at:3200};
  const delayed={id:5,title:'Earlier',at:1300},removed={id:4,title:'Removed later',at:6000};
  const state=(revision,reminders)=>({revision,nextId:6,tasks:[],reminders});
  const save=(tab,items)=>tab.evaluate(({key,items})=>localStorage.setItem(key,JSON.stringify(items)),{key,items});
  const tick=async(tab,time)=>{await tab.evaluate(t=>{sample.time=t;sample.tick();sample.tick()},time);await readyAlerts(tab)};
  const deliver=tab=>tab.evaluate(key=>{
    sample.delay=false;
    window.dispatchEvent(new StorageEvent('storage',{key}));
    sample.delay=true;
  },key);
  const speech=tab=>tab.evaluate(()=>sample.spoken);
  const label=lang==='en'?'Reminder due. ':'Hatırlatma zamanı. ';
  await save(p,state(1,[{...postponed,title:'Original',at:3000},{id:2,title:'Removed',at:3500},fresh,removed]));
  await p.reload();await q.reload();await readyAlerts(p,q);
  for(const tab of [p,q]){
    await tab.click('#sound');
    await tab.evaluate(focus=>{
      sample.focus=focus;sample.delay=true;sample.spoken=[];sample.time=2000;sample.tick();
    },tab===p);
  }
  await q.evaluate(()=>{sample.hidden=true;document.dispatchEvent(new Event('visibilitychange'))});
  // The test holds storage events, but the new value must already be
  // readable in the other renderer before we advance its synthetic clock.
  const publish=async items=>{
    await save(q,items);
    await p.waitForFunction(({key,value})=>sample.delay&&localStorage.getItem(key)===value,
      {key,value:JSON.stringify(items)});
  };
  await publish(state(2,[fresh,postponed,removed,delayed]));
  await tick(p,3600);await deliver(p);
  await p.waitForFunction(()=>document.getElementById('info').textContent==='Earlier · New');
  assert.equal(await p.textContent('#info'),'Earlier · New');
  assert.deepEqual(await speech(p),[label+'New']);
  assert.equal(await p.locator('#reminders .due').count(),2);
  assert.equal(await p.locator('#reminder-2-dismiss').count(),0);
  await audit(p,name);
  await tick(p,5500);
  const latest=state(3,[fresh,postponed,delayed]);
  await publish(latest);
  await tick(p,6300);await tick(q,6500);
  assert.equal(await p.locator('#reminder-4-dismiss').count(),0);
  await p.evaluate(()=>{sample.focus=false});
  await q.evaluate(()=>{
    sample.time=7400;sample.hidden=false;sample.focus=true;
    document.dispatchEvent(new Event('visibilitychange'));
    window.dispatchEvent(new Event('focus'));
  });
  await deliver(q);
  await readyAlerts(q);
  assert.doesNotMatch(await q.textContent('#info'),/Earlier|New/);
  assert.deepEqual(await speech(q),[]);
  await tick(q,8400);await tick(p,9100);
  await q.evaluate(()=>{sample.focus=false});
  await p.evaluate(()=>{sample.focus=true;window.dispatchEvent(new Event('focus'))});
  for(const tab of [p,q]){
    await deliver(tab);await tick(tab,9500);
    if(tab===q)assert.equal(await tab.textContent('#info'),'Moved');else assert.doesNotMatch(await tab.textContent('#info'),/Moved|Removed|Original/);
    assert.equal(await tab.locator('#reminders .due').count(),3);
    assert.deepEqual(await tab.evaluate(k=>JSON.parse(localStorage.getItem(k)),key),latest);
  }
  const first=await speech(p),second=await speech(q);
  assert.deepEqual(first,[label+'New']);assert.deepEqual(second,[label+'Moved']);
  const heard=[...first,...second];
  const counts={
    spoken:heard.length,duplicates:heard.length-new Set(heard).size,
    stale:heard.filter(s=>/Original|Removed|Earlier/.test(s)).length
  };
  console.log('Staggered counters · '+lang+' · '+JSON.stringify(counts));
  console.log('PASS Chrome · '+name);
}

async function checkPanelSound(p,key,lang,width){
  const name='local voice recovery · '+width+'px · '+lang;
  const press=()=>p.locator('#sound').press('Enter');
  const enabled=()=>p.getAttribute('#sound','aria-pressed');
  const reply=()=>p.textContent('#answer');
  const announce=()=>p.evaluate(()=>speechSynthesis.dispatchEvent(new Event('voiceschanged')));
  const spoken=()=>p.evaluate(()=>sample.spoken);
  const confirmation=lang==='tr'?'Sesli yanıt açık':'Spoken replies on';
  const saved=await p.evaluate(key=>{
    const state=JSON.stringify({revision:1,nextId:3,tasks:[],
      reminders:[{id:1,title:'Earlier',at:2000},{id:2,title:'New',at:3500}]});
    localStorage.setItem(key,state);return state;
  },key);
  await p.reload();await readyAlerts(p);
  await p.evaluate(()=>{
    sample.focus=true;sample.time=2500;sample.tick();
    sample.voices=speechSynthesis.getVoices;
    speechSynthesis.getVoices=()=>[{localService:false,lang:document.documentElement.lang}];
  });
  await readyAlerts(p);
  assert.equal(await p.textContent('#info'),'Earlier');
  const before=await reply();
  await press();
  assert.equal(await enabled(),'false');
  assert.equal(await reply(),before);
  assert.match(await p.textContent('#soundStatus'),lang==='tr'?/yerel ses/i:/local voice/i);
  await p.evaluate(()=>{speechSynthesis.getVoices=sample.voices});
  await announce();await announce();
  assert.equal(await enabled(),'false');
  assert.equal(await reply(),before);
  assert.match(await p.textContent('#soundStatus'),lang==='tr'?/hazır/i:/ready/i);
  assert.deepEqual(await spoken(),[]);
  await press();assert.deepEqual(await spoken(),[confirmation]);
  await p.evaluate(()=>{sample.fail=true;sample.time=4000;sample.tick();sample.tick()});await readyAlerts(p);
  assert.equal(await enabled(),'false');
  assert.equal(await p.textContent('#info'),'New');
  assert.match(await p.textContent('#soundStatus'),lang==='tr'?/okuma/i:/stopped/i);
  await audit(p,name);
  await p.evaluate(()=>{sample.fail=false;sample.tick()});
  await announce();assert.deepEqual(await spoken(),[confirmation]);
  await press();assert.equal(await enabled(),'true');
  await p.evaluate(()=>{
    const stale=sample.last;
    document.getElementById('sound').click();
    stale.onerror();stale.onend();sample.tick();
  });
  assert.equal(await enabled(),'false');
  assert.equal(await p.textContent('#info'),'New');
  const lines=await spoken();
  assert.deepEqual(lines,[confirmation,confirmation]);
  assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),saved);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  console.log('Readout counters · '+lang+' · '+JSON.stringify({
    confirmations:lines.length,replayed:lines.filter(t=>/Earlier|New/.test(t)).length
  }));
  console.log('PASS Chrome · '+name);
}

// Real same-origin Web Locks, simulated clock and visibility. Wait behind both
// selection requests rather than using a fixed sleep to infer delivery.
async function checkWakePair(p,q,key,lang){
  const tabs=[p,q];
  const save=async(revision,title,at)=>{
    const raw=JSON.stringify({revision,nextId:12,tasks:[],reminders:[{id:10,title,at}]});
    await p.evaluate(([key,raw])=>localStorage.setItem(key,raw),[key,raw]);
    return raw;
  };
  const first=await save(1,'Wake A',2000);
  await Promise.all(tabs.map(tab=>tab.reload()));await readyAlerts(...tabs);
  async function resume(time,title,raw){
    await Promise.all(tabs.map(tab=>tab.evaluate(t=>{
      sample.delay=true;sample.hidden=true;sample.time=t;
      sample.tick();sample.hidden=false;
      document.dispatchEvent(new Event('visibilitychange'));
      window.dispatchEvent(new Event('focus'));sample.tick();
    },time)));
    await Promise.all(tabs.map(tab=>tab.evaluate(()=>navigator.locks.request('jarvis.reminders.personal.main',()=>{}))));
    const summaries=await Promise.all(tabs.map(tab=>tab.textContent('#info')));
    assert.equal(summaries.filter(s=>s===title).length,1);
    for(const tab of tabs){
      assert.equal(await tab.locator('#reminders .due').count(),1);
      assert.equal(await tab.evaluate(k=>localStorage.getItem(k),key),raw);
      assert.deepEqual(await tab.evaluate(()=>sample.spoken),[]);
    }
  }
  await resume(12000,'Wake A',first);
  await resume(24000,'Wake B',await save(2,'Wake B',20000));
  console.log('PASS Chrome · two-tab wake, one summary and rescheduled occurrence · '+lang);

  // Keep visibility unchanged and dispatch pagehide in the same task as
  // focus. Unlike the actual close below, the old callbacks can still run.
  const raw=await save(3,'Handoff',26000);
  await p.evaluate(async()=>{
    sample.time=32000;
    window.dispatchEvent(new Event('focus'));
    window.dispatchEvent(new Event('pagehide'));
    await navigator.locks.request('jarvis.reminders.personal.main',()=>{});
  });
  await q.evaluate(async()=>{
    sample.time=32000;
    window.dispatchEvent(new Event('focus'));
    await navigator.locks.request('jarvis.reminders.personal.main',()=>{});
  });
  assert.notEqual(await p.textContent('#info'),'Handoff');
  assert.equal(await q.textContent('#info'),'Handoff');
  await p.evaluate(async()=>{
    window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}));
    await navigator.locks.request('jarvis.reminders.personal.main',()=>{});
  });
  assert.notEqual(await p.textContent('#info'),'Handoff');
  assert.equal(await q.textContent('#info'),'Handoff');
  for(const tab of tabs){
    assert.equal(await tab.evaluate(k=>localStorage.getItem(k),key),raw);
    assert.deepEqual(await tab.evaluate(()=>sample.spoken),[]);
  }
  console.log('PASS Chrome · pagehide before visibility, silent handoff and restore · '+lang);
}

// Close a real owner after the browser has granted its occurrence lock,
// before the application can publish a summary. No timer or storage event
// is delivered to rescue the survivor. Only the queued request can do it.
async function checkOwnerClose(survivor,owner,key,lang){
  const group='jarvis.reminders.personal.main';
  const live={id:11,title:'Survivor',at:2000};
  const removed={id:12,title:'Cancelled',at:2200};
  const state={revision:3,nextId:13,tasks:[],reminders:[live,removed]};
  await owner.evaluate(([k,v])=>localStorage.setItem(k,v),[key,JSON.stringify(state)]);
  await Promise.all([owner.reload(),survivor.reload()]);await readyAlerts(owner,survivor);
  await owner.evaluate(group=>{
    const request=navigator.locks.request.bind(navigator.locks);
    navigator.locks.request=(name,...args)=>{
      if(name===group+'.11.2000'){
        return request(name,args[0],()=>new Promise(()=>{}));
      }
      return request(name,...args);
    };
    sample.time=14000;sample.tick();
  },group);
  await survivor.waitForFunction(async group=>{
    const {held}=await navigator.locks.query();
    return [group,group+'.11.2000',group+'.12.2200'].every(name=>held.some(l=>l.name===name));
  },group);
  assert.doesNotMatch(await owner.textContent('#info'),/Survivor|Cancelled/);
  await survivor.evaluate(()=>{
    sample.delay=true;
    // Ignore automatic focus notifications on close to isolate the lock handoff.
    window.addEventListener('focus',e=>e.stopImmediatePropagation(),true);
    sample.time=14000;sample.tick();
  });
  await survivor.waitForFunction(async group=>
    (await navigator.locks.query()).pending.some(l=>l.name===group),group);
  const updated=JSON.stringify({...state,revision:4,reminders:[live]});
  await owner.evaluate(([k,v])=>localStorage.setItem(k,v),[key,updated]);
  await owner.close();
  await survivor.waitForFunction(()=>document.getElementById('info').textContent==='Survivor');
  assert.equal(await survivor.locator('#reminders .due').count(),1);
  assert.equal(await survivor.locator('#reminder-12-dismiss').count(),0);
  assert.equal(await survivor.evaluate(k=>localStorage.getItem(k),key),updated);
  assert.deepEqual(await survivor.evaluate(()=>sample.spoken),[]);
  console.log('PASS Chrome · owner closed while selecting, only live reminder delivered · '+lang);
}

// Count every DOM publication, including repeated writes of identical text.
// The lock owner is discovered at runtime so either tab can win the race.
function observeGate(){
  Object.defineProperty(navigator,'locks',{value:undefined});
  const original=IDBFactory.prototype.open;
  sample.busy=0;
  sample.gates=0;
  IDBFactory.prototype.open=function(name,...args){
    const req=original.call(this,name,...args);
    if(name!=='jarvis.reminders.selection')return req;
    sample.busy++;
    sample.gates++;
    req.addEventListener('success',()=>{
      const db=req.result,transaction=db.transaction.bind(db);
      db.transaction=(...args)=>{
        const tx=transaction(...args);
        tx.addEventListener('complete',()=>sample.busy--);
        tx.addEventListener('abort',()=>sample.abort=true);
        if(sample.pause){
          // Queue reads until the owner closes, before the app's success callback.
          const store=tx.objectStore('gate'),get=store.get.bind(store);
          store.get=key=>{
            const hold=()=>{sample.held=true;get(key).onsuccess=hold};
            const request=get(key);
            request.addEventListener('success',e=>{e.stopImmediatePropagation();hold()});
            return request;
          };
        }
        return tx;
      };
    });
    return req;
  };
}
async function beforePublishClose(ctx,origin,lang){
  const owner=await ctx.newPage(),other=await ctx.newPage(),key='jarvis.community.v1.tasks';
  const live={id:31,at:2100,title:'Live wake'},cancel={id:32,at:2200,title:'Cancelled wake'};
  const state={revision:5,nextId:33,tasks:[],reminders:[live,cancel]};
  try{
    for(const tab of [owner,other]){
      await tab.addInitScript(observeGate);
      await tab.goto(origin+'/');
      if(tab===owner){
        await owner.evaluate(([k,s])=>localStorage.setItem(k,JSON.stringify(s)),[key,state]);
        await owner.reload();
      }
      await readyAlerts(tab);
      await tab.evaluate(()=>{
        sample.delay=true;sample.alerts=[];
        new MutationObserver(rows=>{
          for(const r of rows)for(const n of r.addedNodes)if(/wake/.test(n.textContent))sample.alerts.push(n.textContent);
        }).observe(document.getElementById('info'),{childList:true});
      });
    }
    await owner.evaluate(()=>{sample.pause=true;sample.time=14000;sample.tick()});
    await owner.waitForFunction(()=>sample.held);
    await other.evaluate(()=>{sample.time=14000;sample.tick()});
    await other.waitForFunction(()=>sample.busy===1);
    const updated=JSON.stringify({...state,revision:6,reminders:[live]});
    await owner.evaluate(([k,s])=>localStorage.setItem(k,s),[key,updated]);
    for(const tab of [owner,other])assert.deepEqual(await tab.evaluate(()=>sample.alerts),[]);
    await owner.close();
    await other.waitForFunction(()=>sample.alerts.length&&!sample.busy);
    await other.evaluate(()=>{sample.tick();window.dispatchEvent(new Event('focus'))});
    await other.waitForFunction(()=>!sample.busy);
    assert.deepEqual(await other.evaluate(()=>sample.alerts),[live.title]);
    assert.equal(await other.evaluate(k=>localStorage.getItem(k),key),updated);
    assert.equal(await other.locator('#reminder-32-dismiss').count(),0);
    assert.deepEqual(await other.evaluate(()=>sample.spoken),[]);
    console.log('PASS '+lang+' locks=false closed before publication, survivor=1 cancelled=0');
  }finally{for(const tab of [owner,other])if(!tab.isClosed())await tab.close()}
}
async function checkDeliveredClose(ctx,origin,key,lang,withLocks){
  const tabs=await Promise.all([ctx.newPage(),ctx.newPage()]);
  const [p,q]=tabs;
  const first={id:21,title:'First wake',at:2000};
  const cancel={id:22,title:'Cancelled wake',at:16000};
  const next={id:23,title:'Next wake',at:18000};
  const raw=(revision,reminders)=>JSON.stringify({revision,nextId:24,tasks:[],reminders});
  const initial=raw(1,[first,cancel,next]),updated=raw(2,[first,next]);
  const save=(page,data)=>page.evaluate(([k,v])=>localStorage.setItem(k,v),[key,data]);
  const history=page=>page.evaluate(()=>sample.alerts);
  const wake=async(page,time)=>{await page.evaluate(async t=>{
    sample.hidden=true;sample.time=t;sample.tick();
    sample.hidden=false;
    document.dispatchEvent(new Event('visibilitychange'));
    window.dispatchEvent(new Event('focus'));
    sample.tick();
    if(navigator.locks)await navigator.locks.request('jarvis.reminders.personal.main',()=>{});
  },time);
    await readyAlerts(page);
    if(!withLocks)await page.waitForFunction(()=>!sample.busy&&!sample.abort);
  };
  try{
    await p.goto(origin+'/');
    await p.evaluate(()=>localStorage.removeItem('jarvis.community.v1.reminder.receipts'));
    await save(p,initial);
    for(const tab of tabs){
      if(!withLocks)await tab.addInitScript(observeGate);
      // Wait for startup reconciliation before injecting a wake.
      if(tab===p)await tab.reload();else await tab.goto(origin+'/');
      await readyAlerts(tab);
      assert.equal(await tab.evaluate(()=>!!navigator.locks?.request),withLocks);
      if(await tab.getAttribute('#sound','aria-pressed')!=='true')await tab.click('#sound');
      assert.equal(await tab.getAttribute('#sound','aria-pressed'),'true');
      await tab.evaluate(()=>{
        sample.focus=true;sample.spoken=[];sample.alerts=[];sample.delay=true;
        new MutationObserver(records=>{
          for(const record of records)for(const node of record.addedNodes)
            if(/wake/.test(node.textContent))sample.alerts.push(node.textContent);
        }).observe(document.getElementById('info'),{childList:true});
      });
    }
    await Promise.all(tabs.map(tab=>wake(tab,12000)));
    await Promise.all(tabs.map(tab=>wake(tab,12001)));
    const seen=await Promise.all(tabs.map(history));
    assert.deepEqual(seen.flat(),[first.title]);
    if(!withLocks)for(const tab of tabs)assert.ok(await tab.evaluate(()=>sample.gates>0));
    for(const tab of tabs){
      assert.equal(await tab.locator('#reminders .due').count(),1);
      assert.deepEqual(await tab.evaluate(()=>sample.spoken),[]);
      assert.equal(await tab.evaluate(k=>localStorage.getItem(k),key),initial);
    }
    const [owner,other]=seen[0].length?[p,q]:[q,p];
    await save(owner,updated);
    await other.waitForFunction(([k,v])=>localStorage.getItem(k)===v,[key,updated]);
    await owner.close();
    await wake(other,13000);
    await wake(other,24000);
    await wake(other,24001);
    assert.deepEqual(await history(other),[next.title]);
    assert.equal(await other.locator('#reminders .due').count(),2);
    assert.equal(await other.locator('#reminder-22-dismiss').count(),0);
    assert.deepEqual(await other.evaluate(()=>sample.spoken),[]);
    assert.equal(await other.evaluate(k=>localStorage.getItem(k),key),updated);
    // The same reminder ID at a different instant is a new occurrence.
    const moved=raw(3,[{...first,at:30000},next]);
    await save(other,moved);
    await wake(other,36000);
    await wake(other,36001);
    assert.deepEqual(await history(other),[next.title,first.title]);
    assert.deepEqual(await other.evaluate(()=>sample.spoken),[]);
    assert.equal(await other.evaluate(k=>localStorage.getItem(k),key),moved);
    if(!withLocks){
      const rows=await other.evaluate(()=>JSON.parse(localStorage.getItem('jarvis.community.v1.reminder.receipts')));
      assert.deepEqual(rows,[[21,30000],[23,18000]]);
    }
    console.log('PASS Chrome · '+lang+' · locks='+withLocks+' · first='+seen.flat().length+' cancelled=0 next=1 rescheduled=1 spoken=0');
  }finally{for(const tab of tabs)if(!tab.isClosed())await tab.close()}
}

// Artificial quota affects only localStorage. Reopen both tabs to drop all
// in-memory claims, then damage the primary while a new occurrence matures.
export async function checkHistory(browser,origin){
  for(const lang of ['tr','en'])for(const locks of [false,true]){
    const ctx=await browser.newContext({viewport:{width:lang==='tr'?360:1280,height:820},reducedMotion:'reduce'});
    const errors=[],key='jarvis.community.v1.tasks',receipt='jarvis.community.v1.reminder.receipts';
    ctx.setDefaultTimeout(120000);
    ctx.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));
    await ctx.addInitScript(simulatedPanel);
    await ctx.addInitScript(({lang,locks})=>{
      if(location.protocol!=="http:")return;
      if(!locks)Object.defineProperty(navigator,'locks',{value:undefined});
      localStorage.setItem('jarvis.community.lang',lang);
      const write=Storage.prototype.setItem;
      Storage.prototype.setItem=function(k,v){
        if(this===localStorage&&sample.full)throw new DOMException('Quota','QuotaExceededError');
        return write.call(this,k,v);
      };
      sample.delay=true;
      sample.alerts=[];
      new MutationObserver(records=>{
        for(const r of records)if(r.target.id==='info')for(const node of r.addedNodes)
          if(/TEST/.test(node.textContent))sample.alerts.push(node.textContent);
      }).observe(document,{childList:true,subtree:true});
    },{lang,locks});
    const items=['OLD','CANCEL','NEW','NEXT'].map((s,i)=>({id:i+1,title:'TEST '+s,at:2000+i*10000}));
    const raw=revision=>JSON.stringify({revision,nextId:5,tasks:[],reminders:items});
    const ready=p=>p.waitForFunction(()=>document.querySelector('#reminders')?.getAttribute('aria-busy')!=='true');
    const tabs=await Promise.all([ctx.newPage(),ctx.newPage()]);
    const both=fn=>Promise.all(tabs.map(fn));
    const events=async()=> (await both(p=>p.evaluate(()=>sample.alerts))).flat().sort();
    async function tick(time,full){
      await both(p=>p.evaluate(([time,full])=>{
        sample.time=time;sample.full=full;window.dispatchEvent(new Event('focus'));sample.tick();
      },[time,full]));
      await both(ready);
    }
    async function warning(){
      const notes=await both(async p=>{
        const n=p.locator('[data-t="remNote"]');
        return await n.isVisible()?await n.textContent():'';
      });
      assert.ok(notes.some(s=>s.includes(lang==='tr'?'belirsiz':'uncertain')),notes.join(' / '));
    }
    try{
      const [p,q]=tabs;
      await p.goto(origin);
      await p.evaluate(([k,v])=>localStorage.setItem(k,v),[key,raw(1)]);
      await Promise.all([p.reload(),q.goto(origin)]);
      await tick(9000,true);
      await warning();
      assert.deepEqual(await events(),['TEST OLD']);
      items.splice(1,1);
      await p.evaluate(([k,v])=>{sample.full=false;localStorage.setItem(k,v)},[key,raw(2)]);
      await tick(14000,true);
      assert.deepEqual(await events(),['TEST OLD']);
      await both(page=>page.reload());
      await tick(15000,false);
      assert.deepEqual(await events(),[]);
      await p.evaluate(k=>localStorage.setItem(k,'['),receipt);
      await both(page=>page.reload());
      await tick(23000,false);
      await warning();
      await tick(24000,false);
      assert.deepEqual(await events(),['TEST NEW']);
      await both(page=>page.reload());
      await tick(33000,false);
      await tick(34000,false);
      assert.deepEqual(await events(),['TEST NEXT']);
      for(const page of tabs){
        assert.equal(await page.locator('#reminders .due').count(),3);
        assert.equal(await page.locator('#reminder-2-dismiss').count(),0);
        assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),raw(2));
        assert.equal(await page.evaluate(k=>localStorage.getItem(k),receipt),'[[1,2000],[3,22000],[4,32000]]');
        assert.deepEqual(await page.evaluate(()=>sample.spoken),[]);
      }
      assert.deepEqual(errors,[]);
      console.log('PASS history',lang,'locks='+locks,'quota=1 repeat=0 cancelled=0 corrupt-new=1 next=1 uncertainty=visible');
    }finally{await ctx.close()}
  }
}

// Close both tabs, including all Web Locks and in-memory state. The test
// context retains only the two real browser stores and the synthetic workspace.
export async function checkBothFull(browser,origin,staged=false,only=null){
 for(const first of (staged?['local','idb']:[null]))
 for(const lang of ['tr','en'])for(const locks of [false,true]){
  if(only&&only!==[first,lang,locks].join('-'))continue;
  const ctx=await browser.newContext({viewport:{width:lang==='tr'?360:1280,height:860},reducedMotion:'reduce'});
  const key='jarvis.community.v1.tasks',receipt='jarvis.community.v1.reminder.receipts';
  const raw=JSON.stringify({revision:1,nextId:5,tasks:[],reminders:
    ['OLD','WAIT','NEW','NEXT'].map((title,i)=>({id:i+1,title:'TEST '+title,at:2000+i*10000}))});
  const errors=[];
  ctx.on('page',page=>page.on('pageerror',e=>errors.push(e.message)));
  ctx.setDefaultTimeout(90000);
  await ctx.addInitScript(simulatedPanel);
  await ctx.addInitScript(({lang,locks,key,raw})=>{
    if(location.protocol!=='http:')return;
    if(!locks)Object.defineProperty(navigator,'locks',{value:undefined});
    localStorage.setItem('jarvis.community.lang',lang);
    if(!localStorage.getItem(key))localStorage.setItem(key,raw);
    sample.time=Number(new URLSearchParams(location.search).get('at'));
    sample.full=sample.time===15000;
    sample.events=[];sample.local=0;sample.idb=0;sample.delay=true;
    const set=Storage.prototype.setItem,put=IDBObjectStore.prototype.put;
    Storage.prototype.setItem=function(k,v){
      if(sample.full&&sample.first!=='local'&&this===localStorage&&k==='jarvis.community.v1.reminder.receipts'){sample.local++;throw new DOMException('full','QuotaExceededError')}
      return set.call(this,k,v);
    };
    IDBObjectStore.prototype.put=function(...args){
      const request=put.apply(this,args);
      if(sample.full&&sample.first!=='idb'&&this.name==='gate'){
        sample.idb++;
        request.addEventListener('success',()=>this.transaction.abort(),{once:true});
      }
      return request;
    };
    new MutationObserver(changes=>{
      for(const r of changes)if(r.target.id==='info')for(const n of r.addedNodes)
        if(/TEST/.test(n.textContent))sample.events.push(n.textContent);
    }).observe(document,{childList:true,subtree:true});
  },{lang,locks,key,raw});
  let tabs;
  const both=f=>Promise.all(tabs.map(f));
  const settle=()=>both(p=>p.waitForFunction(()=>document.querySelector('#reminders')?.getAttribute('aria-busy')!=='true'));
  const open=async at=>{
    tabs=await Promise.all([ctx.newPage(),ctx.newPage()]);
    await both(p=>p.goto(origin+'/?at='+at,{waitUntil:'domcontentloaded'}));await settle();
  };
  const tick=async(time,full)=>{
    await both(p=>p.evaluate(([t,f])=>{sample.time=t;sample.full=f;sample.tick()},[time,full]));
    await settle();
  };
  const events=async()=> (await both(p=>p.evaluate(()=>sample.events))).flat().sort();
  const verify=async count=>{
    for(const p of tabs){
      const note=p.locator('[data-t="remNote"]');
      assert.ok(await note.isVisible());
      assert.match(await note.textContent(),lang==='tr'?/belirsiz/:/uncertain/);
      assert.equal(await p.locator('#reminders .due:visible').count(),count);
      assert.equal(await p.evaluate(k=>localStorage.getItem(k),receipt),'[[1,2000]]');
      assert.ok(await p.evaluate(()=>sample.local>0&&sample.idb>0));
    }
  };
  try{
    await open(1000);await tick(3000,false);
    assert.deepEqual(await events(),['TEST OLD']);
    await tick(13000,true);await verify(2);
    assert.deepEqual(await events(),['TEST OLD']);
    if(first){
      console.log('CHECK',first,lang,locks,'both blocked');
      const [closing,survivor]=tabs;
      await survivor.evaluate(()=>document.getElementById('reminder-2-dismiss').click());
      assert.equal(await survivor.locator('#confirm').isVisible(),true);
      await Promise.all([closing.close(),survivor.evaluate(()=>document.getElementById('confirm').click())]);
      tabs=[survivor];
      await survivor.waitForFunction(k=>!JSON.parse(localStorage.getItem(k)).reminders.some(r=>r.id===2),key);
      console.log("CHECK cancelled");
      const saved=await survivor.evaluate(k=>localStorage.getItem(k),key);
      assert.deepEqual(JSON.parse(saved).reminders,JSON.parse(raw).reminders.filter(r=>r.id!==2));
      assert.equal(await survivor.locator('#reminder-2-dismiss').count(),0);
      const receipts=async()=>survivor.evaluate(k=>new Promise((resolve,reject)=>{
        const req=indexedDB.open('jarvis.reminders.selection',1);
        req.onerror=()=>reject(req.error);
        req.onsuccess=()=>{
          const db=req.result;
          const read=db.transaction('gate').objectStore('gate').get('personal.main');
          read.onsuccess=()=>resolve({local:JSON.parse(localStorage.getItem(k)),idb:read.result});
          read.onerror=()=>reject(read.error);
          db.close();
        };
      }),receipt);
      const old=[[1,2000]],current=[...old,[3,22000]];
      assert.deepEqual(await receipts(),{local:old,idb:old});
      await survivor.evaluate(which=>{sample.events=[];sample.first=which},first);
      await tick(15000,true);
      await tick(21999,true);
      assert.deepEqual(await events(),[]);
      await tick(22000,true);await tick(23000,true);
      assert.deepEqual(await events(),['TEST NEW']);
      console.log("CHECK one store");
      assert.deepEqual(await receipts(),first==='local'?{local:current,idb:old}:{local:old,idb:current});
      await survivor.evaluate(()=>{
        sample.full=false;sample.time=24000;window.dispatchEvent(new Event('focus'));
      });
      await settle();
      assert.deepEqual(await receipts(),{local:current,idb:current},'second store should catch up on focus');
      await tick(25000,false);
      assert.deepEqual(await events(),['TEST NEW']);
      await survivor.close();
      console.log("CHECK reopen");
      await open(26000);
      assert.deepEqual(await events(),[]);
      await tick(33000,false);await tick(34000,false);
      assert.deepEqual(await events(),['TEST NEXT']);
      for(const p of tabs){
        assert.equal(await p.locator('#reminder-2-dismiss').count(),0);
        assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),saved);
        assert.deepEqual(await p.evaluate(()=>sample.spoken),[]);
      }
      assert.deepEqual(errors,[]);
      console.log('PASS staged',lang,'locks='+locks,'first='+first,'cancelled=0 new=1 synced=2 reopened=0 next=1');
      continue;
    }
    await both(p=>p.close());
    assert.equal(ctx.pages().length,0);
    await open(15000);await verify(2);
    await tick(23000,true);await verify(3);
    for(const p of tabs)assert.match(await p.locator('#reminders').innerText(),/TEST NEW/);
    assert.deepEqual(await events(),[]);
    await tick(24000,false);await tick(25000,false);
    assert.deepEqual(await events(),['TEST NEW']);
    await tick(33000,false);await tick(34000,false);
    assert.deepEqual(await events(),['TEST NEW','TEST NEXT']);
    await both(p=>p.close());await open(35000);
    assert.deepEqual(await events(),[]);
    for(const p of tabs){
      assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),raw);
      assert.equal(await p.evaluate(k=>localStorage.getItem(k),receipt),'[[1,2000],[2,12000],[3,22000],[4,32000]]');
      assert.deepEqual(await p.evaluate(()=>sample.spoken),[]);
    }
    assert.deepEqual(errors,[]);
    console.log('PASS both-full',lang,'locks='+locks,'tabs=2 closed=2 uncertain=2 new-visible=2 old-replay=0 new=1 next=1 reopen=0');
  }finally{await ctx.close()}
 }
}
