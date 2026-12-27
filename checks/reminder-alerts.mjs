// Real DOM and shared browser storage. Time, visibility, focus and speech are synthetic.
import assert from 'node:assert/strict';
import {audit} from './keyboard.mjs';

function simulatedPanel(){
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
      await p.reload();await q.goto(origin+'/');
      for(const tab of [p,q]){
        await tab.click('#sound');
        await tab.evaluate(focused=>{
          sample.focus=focused;sample.spoken=[];sample.time=2500;sample.tick();sample.tick();
        },tab===p);
        assert.equal(await tab.textContent('#headline'),lang==='en'?'2 reminders due':'2 hatırlatıcının zamanı geldi');
        assert.equal(await tab.textContent('#info'),title+' · Beta');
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
      for(const enabled of [true,false])await checkDeliveredClose(ctx,origin,key,lang,enabled);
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
  await p.reload();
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
  await checkCorrection(p,lang,width,send,before);
  await checkTour(p,lang,width,before);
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
  await p.evaluate(()=>{sample.time=3000;sample.tick()});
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
        const reminders=Array.from({length:1000},(_,i)=>({id:i+1,at:2000+i*1000,title:'Sample '+i}));
        localStorage.setItem(key,JSON.stringify({revision:8,nextId:1001,tasks:[],reminders}));
        localStorage.setItem('jarvis.community.lang',lang);
        return localStorage.getItem(key);
      },{key,lang});
      await p.reload();await ctx.setOffline(true);
      const result=await p.evaluate(()=>{
        const rows=Array.from(document.querySelectorAll('#reminders .row'));
        const controls=rows.map(row=>row.querySelector('button'));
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
          kept:rows.filter((r,i)=>r===updated[i]&&r.querySelector('button')===controls[i]).length,
          focus:document.activeElement.id,due:document.querySelectorAll('#reminders .due').length
        };
      });
      assert.equal(result.total,1000);assert.equal(result.kept,1000);assert.equal(result.due,1);
      assert.equal(result.focus,'reminder-2-dismiss');
      await p.focus('#alarmUpcoming');await p.keyboard.press('Enter');
      assert.equal(await p.getAttribute('#alarmUpcoming','aria-pressed'),'true');
      assert.equal(await p.locator('#reminders .row:not([hidden])').count(),999);
      assert.ok(await p.evaluate(()=>document.getElementById('reminders').clientHeight>=100));
      await p.click('#reminder-2-dismiss');
      assert.ok(await p.isVisible('#cancel'));
      await p.keyboard.press('Escape');
      assert.equal(await p.evaluate(()=>document.activeElement.id),'reminder-2-dismiss');
      await p.evaluate(()=>{sample.time=3000;sample.tick()});
      assert.equal(await p.evaluate(()=>document.activeElement.id),'alarmUpcoming');
      assert.equal(await p.textContent('#info'),'Sample 1');
      await p.focus('#alarmDue');await p.keyboard.press('Space');
      assert.equal(await p.textContent('#alarmDue'),lang==='tr'?'Zamanı gelen (2)':'Due (2)');
      assert.equal(await p.locator('#reminders .row:not([hidden])').count(),2);
      await p.evaluate(()=>{sample.time=1500;sample.tick()});
      assert.ok(await p.isVisible('#alarmEmpty'));
      assert.equal(await p.locator('#reminders .row:not([hidden])').count(),0);
      await p.click('#clock');
      await p.evaluate(()=>{sample.time=3000;sample.tick()});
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
  const tick=(tab,time)=>tab.evaluate(t=>{sample.time=t;sample.tick();sample.tick()},time);
  const deliver=tab=>tab.evaluate(key=>{
    sample.delay=false;
    window.dispatchEvent(new StorageEvent('storage',{key}));
    sample.delay=true;
  },key);
  const speech=tab=>tab.evaluate(()=>sample.spoken);
  const label=lang==='en'?'Reminder due. ':'Hatırlatma zamanı. ';
  await save(p,state(1,[{...postponed,title:'Original',at:3000},{id:2,title:'Removed',at:3500},fresh,removed]));
  await p.reload();await q.reload();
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
  await q.waitForFunction(()=>document.getElementById('info').textContent==='Earlier · New');
  assert.equal(await q.textContent('#info'),'Earlier · New');
  assert.deepEqual(await speech(q),[]);
  await tick(q,8400);await tick(p,9100);
  await q.evaluate(()=>{sample.focus=false});
  await p.evaluate(()=>{sample.focus=true;window.dispatchEvent(new Event('focus'))});
  for(const tab of [p,q]){
    await deliver(tab);await tick(tab,9500);
    assert.equal(await tab.textContent('#info'),'Moved');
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
  await p.reload();
  await p.evaluate(()=>{
    sample.focus=true;sample.time=2500;sample.tick();
    sample.voices=speechSynthesis.getVoices;
    speechSynthesis.getVoices=()=>[{localService:false,lang:document.documentElement.lang}];
  });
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
  await p.evaluate(()=>{sample.fail=true;sample.time=4000;sample.tick();sample.tick()});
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
  await Promise.all(tabs.map(tab=>tab.reload()));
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
  await Promise.all([owner.reload(),survivor.reload()]);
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
  const wake=(page,time)=>page.evaluate(async t=>{
    sample.hidden=true;sample.time=t;sample.tick();
    sample.hidden=false;
    document.dispatchEvent(new Event('visibilitychange'));
    window.dispatchEvent(new Event('focus'));
    sample.tick();
    if(navigator.locks)await navigator.locks.request('jarvis.reminders.personal.main',()=>{});
  },time);
  try{
    await p.goto(origin+'/');
    await save(p,initial);
    for(const tab of tabs){
      if(!withLocks)await tab.addInitScript(()=>Object.defineProperty(navigator,'locks',{value:undefined}));
      if(tab===p)await tab.reload();else await tab.goto(origin+'/');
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
    assert.deepEqual(seen.flat(),withLocks?[first.title]:[first.title,first.title]);
    if(!withLocks)assert.deepEqual(seen,[[first.title],[first.title]]);
    for(const tab of tabs){
      assert.equal(await tab.locator('#reminders .due').count(),1);
      assert.deepEqual(await tab.evaluate(()=>sample.spoken),[]);
      assert.equal(await tab.evaluate(k=>localStorage.getItem(k),key),initial);
    }
    const [owner,other]=seen[0].length?[p,q]:[q,p];
    await save(owner,updated);
    await owner.close();
    await wake(other,13000);
    await wake(other,24000);
    await wake(other,24001);
    assert.deepEqual(await history(other),withLocks?[next.title]:[first.title,next.title]);
    assert.equal(await other.locator('#reminders .due').count(),2);
    assert.equal(await other.locator('#reminder-22-dismiss').count(),0);
    assert.deepEqual(await other.evaluate(()=>sample.spoken),[]);
    assert.equal(await other.evaluate(k=>localStorage.getItem(k),key),updated);
    console.log('PASS Chrome · '+lang+' · locks='+withLocks+' · first='+seen.flat().length+' cancelled=0 next=1 spoken=0');
  }finally{for(const tab of tabs)if(!tab.isClosed())await tab.close()}
}
