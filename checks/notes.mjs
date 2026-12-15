// Disposable workspaces only. Exercise the real page, backup file and standalone example.
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {readFile,writeFile} from 'node:fs/promises';
import {buildNotes} from './build-pilot.mjs';
import {audit} from './keyboard.mjs';

export async function checkNotes(browser,origin,folder){
  const file=join(folder,'notes.html');
  await writeFile(file,await buildNotes());
  for(const [width,lang] of [[360,'tr'],[1280,'en']]){
    const ctx=await browser.newContext({viewport:{width,height:860},reducedMotion:'reduce'});
    ctx.setDefaultTimeout(8500);
    const errors=[],name='notes · '+width+'px · '+lang;
    ctx.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));
    ctx.on('request',r=>{
      if(r.method()!=='GET'||(!r.url().startsWith('file:')&&new URL(r.url()).origin!==origin))errors.push('unexpected request');
    });
    const p=await ctx.newPage(),click=s=>p.click(s);
    const base='jarvis.community.v1.',id='cb376a7c-94b1-45b8-91e9-af5f021c501f';
    const key=base+'space.'+id+'.Studio.tasks';
    const initial={revision:0,nextId:9,tasks:[{id:4,title:'Draft',done:false},{id:8,title:'Final',done:false}],reminders:[]};
    const text='Görüşme <em>test</em>\n'+'x'.repeat(110);
    const saved=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
    const fits=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&
      [...document.querySelectorAll('dialog[open]')].every(d=>d.scrollWidth<=d.clientWidth+1)),name+' overflow');
    const closed=()=>p.waitForSelector('#notesDialog',{state:'detached'});
    const escape=async()=>{await p.keyboard.press('Escape');await closed()};
    const draft=async()=>{
      await click('#openNotes');await click('[data-task="8"]');await p.fill('#noteText',text);
      await p.selectOption('#notePriority','high');await p.selectOption('#noteRequires','4');await click('#notePreview');
    };
    try{
      await p.goto(origin+'/');
      await p.evaluate(({base,key,id,lang,initial})=>{
        localStorage.setItem(key,JSON.stringify(initial));
        localStorage.setItem('jarvis.community.lang',lang);
        sessionStorage.setItem(base+'context','work:editor:'+id);
      },{base,key,id,lang,initial});
      await p.goto(origin+'/work.html');
      await draft();await fits();await audit(p,name+' review');
      assert.equal(await p.getAttribute(':focus','id'),'noteCancel');
      assert.equal(await p.locator('#notesDialog em').count(),0);
      await escape();assert.deepEqual(await saved(),initial);
      const other=await ctx.newPage();await other.goto(origin+'/work.html');await p.bringToFront();
      await draft();
      const newer={...initial,revision:1};
      await other.evaluate(([k,v])=>localStorage.setItem(k,JSON.stringify(v)),[key,newer]);
      await click('#noteConfirm');await p.waitForSelector('#noteError:not(:empty)');
      await escape();assert.deepEqual(await saved(),newer);
      await p.reload();
      await other.evaluate(k=>new Promise(ready=>{
        navigator.locks.request(k,()=>new Promise(release=>{window.release=release;ready()}));
      }),key);
      await draft();await click('#noteConfirm');await click('#noteCancel');await closed();
      await other.evaluate(()=>window.release());
      await p.evaluate(k=>navigator.locks.request(k,()=>{}),key);
      await other.close();
      assert.deepEqual(await saved(),newer);
      await draft();await click('#noteConfirm');await closed();
      const next=await saved();
      assert.deepEqual(next.workNotes,[{id:8,text,priority:'high',requires:4}]);
      assert.ok(await p.evaluate(b=>!localStorage.getItem(b+'tasks')&&!localStorage.getItem(b+'work.tasks'),base));
      await p.reload();await p.waitForSelector('.notes-chip');
      assert.match(await p.textContent('.notes-chip'),/#4/);
      await click('#openNotes');await p.fill('#noteQuery','gorusme');await p.selectOption('#noteFilter','high');
      assert.equal(await p.locator('.notes-row').count(),1);await fits();await audit(p,name+' search');
      assert.equal(await p.locator('#notesDialog em').count(),0);
      await p.focus('#noteQuery');
      assert.equal(await p.inputValue('#noteQuery'),'gorusme');
      await escape();await click('#openNotes');await click('[data-task="4"]');
      await p.selectOption('#noteRequires','8');await click('#notePreview');
      await p.waitForSelector('#noteError:not(:empty)');await escape();
      await click('[data-id="4"] .change');await click('#deleteTask');
      await p.waitForSelector('#taskEditor .warning:not(:empty)');await p.keyboard.press('Escape');
      assert.deepEqual(await saved(),next);
      await click('header a');await click('#backups');
      const [download]=await Promise.all([p.waitForEvent('download'),click('.backup-download')]);
      const bytes=await readFile(await download.path());
      const copy=JSON.parse(bytes);
      assert.equal(copy.space.id,id);assert.equal(copy.version,5);
      assert.deepEqual(copy.notes,[{id:2,text,priority:'high',requires:1}]);
      await p.goto(origin+'/work.html');await click('.notes-chip');await click('#noteRemove');
      await p.evaluate(()=>{Storage.prototype.setItem=()=>{throw Error('quota')}});
      await click('#noteConfirm');await p.waitForSelector('#noteError:not(:empty)');
      assert.deepEqual(await saved(),next);
      await p.reload();await p.evaluate(v=>sessionStorage.setItem('jarvis.community.v1.context',v),'work:viewer:'+id);
      await p.reload();await click('.notes-chip');
      assert.ok(await p.evaluate(()=>document.querySelector('#noteText').readOnly));
      assert.equal(await p.locator('#notePreview,#noteRemove').count(),0);
      assert.equal(await p.inputValue('#noteText'),text);await fits();await audit(p,name+' viewer');
      await escape();assert.deepEqual(await saved(),next);
      await p.goto(pathToFileURL(file).href+(lang==='en'?'#en':''));
      await p.waitForSelector('#notesDialog');await fits();
      assert.equal(await p.locator('.notes-row').count(),6);
      await click('[data-task="1"]');await click('#noteRemove');await click('#noteConfirm');await closed();
      assert.equal(await p.locator('.notes-chip').count(),2);
      await p.reload();await p.waitForSelector('#notesDialog');
      assert.equal(await p.locator('.notes-chip').count(),3);
      assert.deepEqual(errors,[]);
      console.log('PASS Chrome · '+name+' · review, cycle, protected deletion, lock, v5, quota, isolation, viewer, offline');
    }finally{await ctx.close()}
  }
}
