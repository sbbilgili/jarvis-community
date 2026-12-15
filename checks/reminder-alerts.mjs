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
  Object.defineProperty(window,'speechSynthesis',{value:{
    getVoices:()=>['tr-TR','en-US'].map(lang=>({lang,localService:true})),
    cancel(){},speak(utterance){sample.spoken.push(utterance.text)}
  }});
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
      assert.equal(await p.textContent('#info'),'New');
      assert.equal(await p.locator('#reminders .due').count(),1);
      assert.equal(await p.evaluate(()=>sample.spoken.length),1);
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      assert.deepEqual(await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key),changed);
      assert.deepEqual(errors,[]);
      console.log('PASS Chrome · '+name);
    }finally{await ctx.close()}
  }
}

// Time thresholds vary by runner. Gate on stable controls and accurate visibility,
// and record elapsed times separately for performance comparisons.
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
