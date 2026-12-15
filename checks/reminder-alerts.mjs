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
