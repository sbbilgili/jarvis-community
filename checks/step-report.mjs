// Only disposable, synthetic records. Never read an existing user profile.
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {buildReport} from './build-pilot.mjs';
import {audit} from './keyboard.mjs';

export async function checkStepReport(browser,origin,folder){
  const file=join(folder,'step-report.html');
  await writeFile(file,await buildReport());
  for(const [width,lang] of [[360,'tr'],[1280,'en']]){
    const name='step report · '+width+'px · '+lang,tr=lang==='tr',errors=[];
    const ctx=await browser.newContext({viewport:{width,height:840},reducedMotion:'reduce'});
    ctx.setDefaultTimeout(8500);
    ctx.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));
    ctx.on('request',r=>{
      if(r.method()!=='GET'||(!r.url().startsWith('file:')&&new URL(r.url()).origin!==origin))errors.push('unexpected request');
    });
    const p=await ctx.newPage(),click=s=>p.click(s);
    const base='jarvis.community.v1.',key=base+'work.tasks',id='cb376a7c-94b1-45b8-91e9-af5f021c501f';
    const otherKey=base+'space.'+id+'.Studio.tasks';
    const work={project:'North',due:'',started:false};
    const source={revision:5,nextId:7,reminders:[],tasks:[
      {id:4,title:'Hidden parent',done:true,work},{id:5,title:'Complete list',done:false,work},
      {id:6,title:'No list',done:false}
    ],workChecklists:[
      {id:4,items:[{title:'Hidden first',done:true},{title:'Hidden second',done:false}]},
      {id:5,items:[{title:'Hidden third',done:true}]}
    ]};
    const peerData={revision:1,nextId:5,reminders:[],tasks:[{id:4,title:'Other area',done:false,work}],
      workChecklists:[{id:4,items:[{title:'Other step',done:false}]}]};
    const fits=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&
      [...document.querySelectorAll('dialog[open],.project-card,.step-overview')].every(d=>d.scrollWidth<=d.clientWidth+1)),name+' overflow');
    const saved=()=>p.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort()));
    const download=async()=>{
      const [file]=await Promise.all([p.waitForEvent('download'),click('#reportConfirm')]);
      return readFile(await file.path(),'utf8');
    };
    const stepRate=()=>p.textContent('.step-overview .step-rate');
    try{
      await p.goto(origin+'/');
      await p.evaluate(({key,otherKey,source,peerData,lang,base})=>{
        localStorage.setItem(key,JSON.stringify(source));
        localStorage.setItem(otherKey,JSON.stringify(peerData));
        localStorage.setItem('jarvis.community.lang',lang);
        sessionStorage.setItem(base+'context','work:editor');
      },{key,otherKey,source,peerData,lang,base});
      await p.goto(origin+'/work.html#report');
      const before=await saved();
      assert.equal(await stepRate(),tr?'%66,7':'66.7%');
      assert.equal(await p.textContent('#overallProgress'),tr?'%33,3':'33.3%');
      assert.equal(await p.locator('.project-steps .no-steps').count(),1);
      assert.equal(await p.locator('.step-caution').count(),2);
      assert.doesNotMatch(await p.textContent('#projectReport'),/Hidden|Other area|Other step/);
      await fits();await audit(p,name+' overview');
      await click('#reportCsv');await p.check('#includeStepCounts');await fits();await audit(p,name+' export');
      await p.keyboard.press('Escape');await click('#reportCsv');
      assert.equal(await p.isChecked('#includeStepCounts'),false);
      const plain=await download();
      assert.doesNotMatch(plain,/Toplam adım|Total steps/);
      await click('#reportCsv');await p.check('#includeStepCounts');
      const full=await download();
      assert.ok(full.includes(tr?'Toplam adım':'Total steps'));
      assert.ok(full.includes(tr?'"66,6667"':'"66.6667"'));
      assert.doesNotMatch(plain+full,/Hidden|Other area|Other step|Complete list/);
      assert.equal(await saved(),before);
      await click('.project-card [data-jump=remaining]');
      await p.waitForSelector('.done [data-id="4"]');
      assert.equal(await p.inputValue('#filterProject'),':north');
      assert.equal(await p.getAttribute('#filterRemaining','aria-pressed'),'true');
      assert.equal(await p.locator('article').count(),1);
      await fits();await audit(p,name+' filtered');
      await click('.checklist-link');await p.locator('.step-check').last().check();
      await click('#stepsPreview');await click('#stepsConfirm');
      await p.waitForSelector('#checklistDialog',{state:'detached'});
      assert.equal(await p.locator('article').count(),0);
      assert.equal(await p.getAttribute(':focus','id'),'filterRemaining');
      await click('#filterRemaining');assert.equal(await p.locator('article').count(),2);
      await click('#openReport');await p.waitForSelector('.step-overview');
      assert.equal(await stepRate(),tr?'%100':'100%');
      assert.equal(await p.textContent('#overallProgress'),tr?'%33,3':'33.3%');
      await click('#reportCsv');await p.check('#includeStepCounts');
      const peer=await ctx.newPage();await peer.goto(origin+'/work.html');
      await peer.evaluate(([k,s])=>localStorage.setItem(k,JSON.stringify({...s,revision:7})),[key,source]);
      await p.waitForSelector('#reportExport',{state:'hidden'});
      await peer.close();await p.bringToFront();
      assert.equal(await stepRate(),tr?'%66,7':'66.7%');
      await p.evaluate(v=>sessionStorage.setItem('jarvis.community.v1.context',v),'work:viewer:'+id);
      await p.reload();assert.equal(await stepRate(),tr?'%0':'0%');
      assert.equal(await p.locator('#reportCsv').count(),0);
      const viewer=await saved();
      await click('.step-overview [data-jump=remaining]');await p.waitForSelector('article');
      assert.equal(await p.textContent('article h3'),'Other area');
      assert.equal(await p.locator('.change').count(),0);assert.equal(await saved(),viewer);
      await ctx.setOffline(true);
      await p.goto(pathToFileURL(file).href+(tr?'':'#en-report'));
      assert.equal(await stepRate(),tr?'%57,1':'57.1%');
      await click('.step-overview [data-jump=remaining]');await p.waitForSelector('.done article');
      assert.equal(await p.locator('article').count(),2);
      await click('#openReport');await p.waitForSelector('.step-overview');await p.reload();
      assert.equal(await stepRate(),tr?'%57,1':'57.1%');
      assert.deepEqual(errors,[]);
      console.log('PASS Chrome · '+name+' · pending filter, focus, CSV opt-in, stale review, workspace, viewer, offline');
    }finally{await ctx.close()}
  }
}
