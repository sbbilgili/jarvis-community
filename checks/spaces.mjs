/* Verify isolation and recovery on fresh tabs and synthetic data only. */
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {readFile,writeFile} from 'node:fs/promises';
import {audit} from './keyboard.mjs';
import {buildSpaces} from './build-pilot.mjs';

export async function checkSpaces(browser,origin,folder){
  const file=join(folder,'spaces.html');
  await writeFile(file,await buildSpaces());
  for(const [width,lang] of [[360,'tr'],[1280,'en']]){
    const name='spaces · '+width+'px · '+lang,errors=[];
    const settings={viewport:{width,height:820},reducedMotion:'reduce'};
    function listen(ctx){
      ctx.setDefaultTimeout(8000);
      ctx.on('page',page=>page.on('pageerror',e=>errors.push(e.message)));
      ctx.on('request',r=>{
        if(r.method()!=='GET'||(!r.url().startsWith('file:')&&new URL(r.url()).origin!==origin))errors.push('unexpected request');
      });
    }
    const ctx=await browser.newContext(settings),other=await browser.newContext(settings);
    listen(ctx);listen(other);
    async function home(context){
      const p=await context.newPage();
      await p.goto(origin+'/');
      await p.evaluate(l=>{
        sessionStorage.setItem('jarvis.community.v1.context','work:editor');
        localStorage.setItem('jarvis.community.lang',l);
      },lang);
      await p.reload();await p.waitForSelector('#spaces');
      return p;
    }
    const fits=async page=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&
      [...document.querySelectorAll('dialog[open]')].every(d=>d.scrollWidth<=d.clientWidth+1)),name+' overflow');
    const change=async(p,id)=>{await Promise.all([p.waitForEvent('load'),p.click(id)])};
    const preview=async(p,text)=>{
      await p.click('#spaces');await p.fill('#spaceTitle',text);await p.click('#spacePreview');
      await p.waitForSelector('#spaceConfirm');
    };
    try{
      const p=await home(ctx);
      await preview(p,'Stüdyo');
      await fits(p);await audit(p,name+' preview');
      await p.keyboard.press('Escape');
      assert.ok(await p.evaluate(()=>!Object.keys(localStorage).some(k=>k.includes('.space.'))));
      await preview(p,'Stüdyo');await change(p,'#spaceConfirm');
      assert.equal(await p.textContent('#spaceName'),'Stüdyo');assert.ok(await p.isDisabled('#ask'));
      await p.click('#workBoard');await p.waitForSelector('#newTask');
      assert.match(await p.textContent('.space-tag'),/Stüdyo/);
      await p.click('#newTask');await p.fill('#taskName','Studio task');
      await p.fill('#projectName','March');await p.fill('#deadline','2028-02-29');
      await p.click('#preview');await p.click('#approve');await p.waitForSelector('article');
      await p.click('#openReport');await p.waitForSelector('#overallProgress');
      assert.equal(await p.locator('#reportCsv').count(),0);
      assert.match(await p.textContent('#projectReport'),/March/);
      await p.click('header a');await p.waitForSelector('#task-1-toggle');
      await p.click('#backups');
      const [download]=await Promise.all([p.waitForEvent('download'),p.click('.backup-download')]);
      const buffer=await readFile(await download.path()),backup=JSON.parse(buffer);
      assert.equal(backup.version,4);assert.equal(backup.tasks[0].work.due,'2028-02-29');
      const input={buffer,name:'example.json',mimeType:'application/json'};
      await p.keyboard.press('Escape');
      const sibling=await home(ctx);
      await preview(sibling,'Ofis');await change(sibling,'#spaceConfirm');
      assert.equal(await sibling.textContent('#spaceName'),'Ofis');
      await sibling.fill('#text',lang==='tr'?'Görev ekle Test B':'Add task Test B');
      await sibling.click('#send');await sibling.click('#confirm');await sibling.waitForSelector('#task-1-toggle');
      await sibling.click('#backups');await sibling.setInputFiles('.backup-file',input);
      await sibling.waitForFunction(()=>/çalışma alanına|another workspace/.test(document.querySelector('.backup-notice').textContent));
      assert.ok(await sibling.isDisabled('.backup-merge'));
      await sibling.keyboard.press('Escape');await sibling.reload();await p.reload();
      assert.match(await p.textContent('#tasks'),/Studio task/);assert.doesNotMatch(await p.textContent('#tasks'),/Test B/);
      assert.match(await sibling.textContent('#tasks'),/Test B/);assert.doesNotMatch(await sibling.textContent('#tasks'),/Studio task/);
      await sibling.click('#spaces');await sibling.selectOption('#spacePick',backup.space.id);
      await fits(sibling);await audit(sibling,name+' picker');await change(sibling,'#spaceOpen');
      assert.match(await sibling.textContent('#tasks'),/Studio task/);
      assert.deepEqual(errors,[]);
      console.log('PASS Chrome · '+name+' · cancel, create, work board, v4 export, two tabs, wrong target, switch, axe');

      // Two pending recoveries see the same empty disk. The second must not replace the first.
      const x=await home(other),y=await home(other);
      for(const peer of [x,y]){
        await peer.click('#spaces');await peer.setInputFiles('#spaceFile',input);await peer.waitForSelector('#spaceConfirm');
      }
      await change(x,'#spaceConfirm');assert.match(await x.textContent('#tasks'),/Studio task/);
      await x.click('#task-1-toggle');await x.click('#confirm');await x.waitForSelector('#tasks .row.done');
      await y.click('#spaceConfirm');await y.waitForSelector('.space-note:not(:empty)');
      assert.match(await y.textContent('.space-note'),/zaten var|already exist/);
      await x.reload();assert.ok(await x.isVisible('#tasks .row.done'));
      await x.click('#profiles');await x.click('.profile-viewer');await change(x,'.profile-apply');
      assert.equal(await x.textContent('#spaceName'),'Stüdyo');
      await x.click('#spaces');assert.equal(await x.locator('#spaceTitle,#spaceFile').count(),0);
      assert.deepEqual(errors,[]);
      console.log('PASS Chrome · '+name+' · recover on clean storage, concurrent restore refused, viewer kept');

      await ctx.setOffline(true);
      await p.goto(pathToFileURL(file).href+(lang==='en'?'#en':''));
      const studio=await p.textContent('#active');
      assert.equal(await p.locator('#items li').count(),2);
      await p.click('#sampleAdd');await p.click('#sampleConfirm');
      assert.equal(await p.locator('#items li').count(),3);
      const studioId=await p.inputValue('#spacePick');
      const office=await p.locator('#spacePick option').evaluateAll((items,id)=>items.find(o=>o.value&&o.value!==id).value,studioId);
      await p.selectOption('#spacePick',office);await p.click('#spaceOpen');
      assert.equal(await p.locator('#items li').count(),1);
      await p.selectOption('#spacePick',studioId);await p.click('#spaceOpen');
      assert.equal(await p.textContent('#active'),studio);assert.equal(await p.locator('#items li').count(),3);
      await fits(p);await audit(p,name+' offline');
      await p.reload();assert.equal(await p.locator('#items li').count(),2);
      assert.deepEqual(errors,[]);
      console.log('PASS Chrome · '+name+' · portable offline example, switching, reset and axe');
    }finally{await ctx.close();await other.close()}
  }
}
