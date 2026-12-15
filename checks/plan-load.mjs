// Exercise the real Work writer and then the isolated, in-memory example.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {buildCapacity} from './build-pilot.mjs';
import {audit} from './keyboard.mjs';

export async function checkPlanLoad(browser,origin,folder){
  const file=join(folder,'capacity.html');
  await writeFile(file,await buildCapacity());
  for(const [width,lang] of [[360,'tr'],[1280,'en']]){
    const name='plan load · '+width+'px · '+lang,errors=[];
    const ctx=await browser.newContext({viewport:{width,height:840},timezoneId:'Europe/Istanbul',reducedMotion:'reduce'});
    ctx.setDefaultTimeout(8500);
    ctx.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));
    ctx.on('request',r=>{
      if(r.method()!=='GET'||(!r.url().startsWith('file:')&&new URL(r.url()).origin!==origin))errors.push('unexpected request');
    });
    const p=await ctx.newPage(),click=s=>p.click(s);
    const base='jarvis.community.v1.',id='cb376a7c-94b1-45b8-91e9-af5f021c501f';
    const key=base+'space.'+id+'.Studio.tasks',main=base+'work.tasks';
    const blank={revision:2,nextId:1,tasks:[],reminders:[],workHistory:[]};
    const initial={...blank,nextId:6,workCalendar:{week:[1,2,3,4,5,6,7],closed:['2028-02-01']},
      tasks:[1,2,3].map(id=>({id,title:'Job '+id,done:id===3,work:{started:false,due:'2028-01-31',project:'Lab '+id}})),
      reminders:[4,5].map(id=>({id,title:'Call '+id,at:Date.parse('2028-01-31T07:00:00Z')+id*1000}))};
    const saved=(k=key)=>p.evaluate(x=>JSON.parse(localStorage.getItem(x)),k);
    const phrase=lang==='tr'?'Her gün saat 10:00 Proje kontrolü. Kapalı günleri atla.':
      'Every day at 10:00 Project check. Skip closed days.';
    const detached=()=>p.waitForSelector('#repeatDialog',{state:'detached'});
    const fits=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&
      [...document.querySelectorAll('dialog[open]')].every(d=>d.scrollWidth<=d.clientWidth+1)),name+' overflow');
    const review=async()=>{
      await click('#repeatPreview');await p.waitForSelector('#repeatImpact');
      assert.equal(await p.getAttribute(':focus','id'),'repeatSummary');
    };
    const metrics=async(limit,over,conflicts)=>{
      assert.equal(await p.inputValue('#repeatLimit'),String(limit));
      assert.equal(await p.textContent('#repeatOver'),String(over));
      assert.equal(await p.textContent('#repeatCollisions'),String(conflicts));
      assert.equal(await p.isVisible('.impact-jump'),!!(over||conflicts));
    };
    const jump=async due=>{
      await p.focus('.impact-jump');await p.keyboard.press('Enter');
      assert.equal(await p.getAttribute(':focus','data-due'),due);
    };
    try{
      await p.clock.setFixedTime(new Date('2028-01-31T06:00:00Z'));
      await p.goto(origin+'/');
      await p.evaluate(({base,id,key,main,blank,initial,lang})=>{
        localStorage.setItem(main,JSON.stringify(blank));localStorage.setItem(key,JSON.stringify(initial));
        localStorage.setItem('jarvis.community.lang',lang);sessionStorage.setItem(base+'context','work:editor:'+id);
      },{base,id,key,main,blank,initial,lang});
      await p.goto(origin+'/work.html');
      await click('#openWorkload');await p.selectOption('#loadLimit','2');await click('#loadBack');
      await p.fill('#scheduleText',phrase);await click('#scheduleDraft');await review();
      await metrics(2,1,1);await fits();await audit(p,name+' warnings');
      assert.equal(await p.locator('#repeatPlanned li').count(),6);
      assert.equal(await p.getAttribute('#repeatExcluded li','data-due'),'2028-02-01');
      assert.equal(await p.textContent('#repeatPlanned li:first-child .impact-count'),'2 → 3');
      assert.match(await p.textContent('.impact-alarm'),/· 2$/);
      await jump('2028-01-31');await p.selectOption('#repeatLimit','3');await metrics(3,0,1);
      await p.locator('#repeatDialog .actions:visible button').nth(1).click();
      await p.fill('#repeatTime','11:00');await review();await metrics(3,0,0);
      await click('#repeatCancel');await detached();assert.deepEqual(await saved(),initial);
      await click('#scheduleDraft');await review();await metrics(2,1,1);
      const other=await ctx.newPage();await other.goto(origin+'/');await p.bringToFront();
      const changed={...initial,revision:3,reminders:initial.reminders.map(r=>({...r,at:r.at+60000}))};
      await other.evaluate(([k,s])=>localStorage.setItem(k,JSON.stringify(s)),[key,changed]);
      await click('#repeatApprove');await p.waitForSelector('#repeatError:not(:empty)');
      assert.deepEqual(await saved(),changed);
      await review();await metrics(2,1,0);await click('#repeatApprove');await detached();
      await other.close();await p.reload();
      const result=await saved();
      assert.equal(result.tasks.length,9);assert.equal(result.reminders.length,8);
      assert.equal(result.tasks.filter(t=>!t.done&&t.work.due==='2028-01-31').length,3);
      assert.ok(!result.tasks.some(t=>t.work.due==='2028-02-01'));
      assert.equal(result.workHistory.length,6);assert.deepEqual(await saved(main),blank);
      await p.evaluate(v=>sessionStorage.setItem('jarvis.community.v1.context',v),'work:viewer:'+id);
      await p.reload();assert.ok(await p.isHidden('#openRepeat'));assert.ok(await p.isHidden('#scheduleBox'));
      assert.deepEqual(await saved(),result);
      await ctx.setOffline(true);
      await p.goto(pathToFileURL(file).href+(lang==='en'?'#en-capacity':''));
      await click('#scheduleDraft');await review();await metrics(3,1,1);await fits();
      assert.equal(await p.locator('#repeatPlanned li').count(),7);
      assert.equal(await p.textContent('[data-due="2028-02-01"] .impact-count'),'3 → 4');
      assert.equal(await p.textContent('[data-due="2028-02-02"] .impact-count'),'2 → 3');
      await jump('2028-02-01');await p.selectOption('#repeatLimit','4');await metrics(4,0,1);
      await jump('2028-02-02');await click('#repeatApprove');await detached();
      assert.equal(await p.locator('article').count(),16);
      await p.reload();await p.waitForSelector('#scheduleText');assert.equal(await p.locator('article').count(),9);
      assert.deepEqual(errors,[]);
      console.log('PASS Chrome · '+name+' · threshold, conflict, keyboard, edit, cancel, stale, save, viewer, scope, offline');
    }finally{await ctx.close()}
  }
}
