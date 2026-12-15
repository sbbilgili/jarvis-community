// Synthetic fixtures in disposable browser profiles. No external files or services.
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {writeFile} from 'node:fs/promises';
import B from '../web/backup.js';
import {buildComparison} from './build-pilot.mjs';
import {audit} from './keyboard.mjs';

export async function checkComparison(browser,origin,folder){
  const file=join(folder,'comparison.html');
  await writeFile(file,await buildComparison());
  const base='jarvis.community.v1.',key=base+'work.tasks';
  const initial={revision:1,nextId:7,tasks:[{id:4,title:'Draft',done:false}],reminders:[]};
  const incoming={revision:0,nextId:30,tasks:[{id:1,title:'Draft',done:true},{id:2,title:'<i>Proof</i>',done:false},
    ...Array.from({length:21},(_,i)=>({id:3+i,title:'New '+i,done:false}))],
    workNotes:[{id:2,requires:1,text:'Private fixture',priority:'high'},{id:3,requires:4,text:'Internal',priority:'normal'}],
    reminders:[{id:25,title:'Call',at:1900000000000}]};
  const buffer=Buffer.from(B.encode(incoming,1800000000000,'work'));
  for(const [width,lang] of [[360,'tr'],[1280,'en']]){
    const ctx=await browser.newContext({viewport:{width,height:860},reducedMotion:'reduce'});
    const name='backup comparison · '+width+'px · '+lang,errors=[];
    ctx.setDefaultTimeout(8500);
    ctx.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));
    ctx.on('request',r=>{
      if(r.method()!=='GET'||(!r.url().startsWith('file:')&&new URL(r.url()).origin!==origin))errors.push('unexpected request');
    });
    const p=await ctx.newPage(),click=s=>p.click(s);
    const saved=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
    const fits=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&
      [...document.querySelectorAll('dialog[open],.backup-rows,.backup-diff')].every(d=>d.scrollWidth<=d.clientWidth+1)),name+' overflow');
    const select=async()=>{
      await click('#backups');
      await p.setInputFiles('.backup-file',{name:'review.json',mimeType:'application/json',buffer});
      await p.waitForSelector('.backup-inspect');
    };
    try{
      await p.goto(origin+'/');
      await p.evaluate(({base,key,initial,lang})=>{
        localStorage.setItem(key,JSON.stringify(initial));localStorage.setItem('jarvis.community.lang',lang);
        sessionStorage.setItem(base+'context','work:editor');
      },{base,key,initial,lang});
      await p.reload();await select();await fits();await audit(p,name+' conflict');
      assert.equal(await p.locator('.diff-row[data-result="conflict"]').count(),2);
      assert.equal(await p.locator('.diff-pair').count(),1);
      assert.equal(await p.locator('.backup-rows i').count(),0);
      assert.doesNotMatch(await p.textContent('.backup-diff'),/Private fixture|Internal/);
      assert.ok(await p.isDisabled('.backup-merge'));
      await click('[data-filter="add"]');
      assert.equal(await p.locator('.diff-row').count(),20);
      await click('.diff-pager button:last-child');
      assert.equal(await p.locator('.diff-row').count(),1);
      assert.match(await p.textContent('.backup-rows'),/New 20/);
      await click('.backup-inspect');await fits();await audit(p,name+' preview');
      assert.ok(await p.evaluate(()=>document.activeElement.matches('.backup-actions .secondary')));
      assert.deepEqual(await saved(),initial);
      await p.keyboard.press('Escape');await p.waitForSelector('#dialog',{state:'hidden'});
      assert.deepEqual(await saved(),initial);
      await select();await click('.backup-inspect');await click('.backup-merge');
      await p.waitForSelector('#dialog',{state:'hidden'});
      await p.reload();
      const out=await saved();
      assert.equal(out.tasks.length,22);assert.equal(out.reminders.length,0);
      assert.deepEqual(out.tasks[0],initial.tasks[0]);
      assert.deepEqual(out.workNotes,[{id:7,requires:8,text:'Internal',priority:'normal'}]);
      assert.equal(await p.evaluate(k=>localStorage.getItem(k),base+'tasks'),null);
      await p.goto(pathToFileURL(file).href+(lang==='en'?'#en':''));
      await p.waitForSelector('#demoReview');await fits();await audit(p,name+' demo');
      assert.equal(await p.textContent('#localCount'),'3');
      await click('#demoReview');await click('#demoReset');
      assert.equal(await p.textContent('#localCount'),'3');
      await click('#demoReview');await click('#demoConfirm');
      assert.equal(await p.textContent('#localCount'),'5');
      await p.reload();assert.equal(await p.textContent('#localCount'),'3');
      assert.deepEqual(errors,[]);
      console.log('PASS Chrome · '+name+' · conflict, paging, privacy, cancel, independent restore, reload, offline');
    }finally{await ctx.close()}
  }
}
