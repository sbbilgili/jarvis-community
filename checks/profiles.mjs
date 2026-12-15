// All profiles, tasks and saved packs belong to a fresh, disposable browser context.
import assert from 'node:assert/strict';
import {audit} from './keyboard.mjs';

export async function checkProfiles(browser,origin,pack){
  for(const [width,lang] of [[360,'tr'],[1280,'en']]){
    const ctx=await browser.newContext({viewport:{width,height:870},reducedMotion:'reduce'});
    const errors=[];
    ctx.setDefaultTimeout(8500);
    ctx.on('page',page=>page.on('pageerror',e=>errors.push(e.message)));
    ctx.on('request',req=>{
      if(req.method()!=='GET'||new URL(req.url()).origin!==origin)errors.push('unexpected request');
    });
    const page=await ctx.newPage();
    const tr=lang==='tr';
    const text=(turkish,english)=>tr?turkish:english;
    const saved=()=>page.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort()));
    const fits=async()=>{
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      assert.ok(await page.evaluate(()=>{
        const box=document.querySelector('dialog');
        return !box.open||box.scrollWidth<=box.clientWidth+1;
      }));
    };
    const send=async value=>{await page.fill('#text',value);await page.click('#send')};
    const task=async label=>{
      await send(text('Görev ekle ','Add task ')+label);
      await page.click('#confirm');
      // Verify approval has finished in the UI before checking persistence.
      await page.locator('#tasks .row .name').filter({hasText:label}).waitFor();
    };
    const change=async(id,mode)=>{
      await page.click('#profiles');
      await page.click('.profile-'+id);
      await page.click('.profile-'+mode);
      await Promise.all([page.waitForEvent('load'),page.click('.profile-apply')]);
      assert.equal(await page.textContent('#profileName'),id==='work'?text('İş','Work'):text('Kişisel','Personal'));
      assert.equal(await page.textContent('#profileMode'),mode==='viewer'?text('Salt okunur','Read only'):text('Düzenleme','Edit'));
      await fits();
    };
    try{
      await page.goto(origin+'/');
      if(!tr)await page.click('#en');
      await task('Sunum');
      await page.click('#extensions');
      await page.setInputFiles('.pack-file',{name:'workload.json',mimeType:'application/json',buffer:Buffer.from(pack)});
      await page.check('.pack-save');await page.click('.pack-apply');
      await page.locator('#dialog').waitFor({state:'hidden'});
      const initial=await saved();
      await send(text('Görev ekle Eskiz','Add task Sketch'));
      await page.click('#profiles');
      assert.ok(await page.isHidden('#dialog'));assert.ok(await page.isVisible('#draft'));
      await page.click('#cancel');
      await page.click('#profiles');
      assert.ok(await page.isDisabled('.profile-apply'));
      assert.ok(await page.evaluate(()=>document.activeElement.matches('.profile-cancel')));
      await fits();await audit(page,'profile picker '+width);
      await page.click('.profile-work');await page.keyboard.press('Escape');
      assert.equal(await saved(),initial);
      assert.equal(await page.textContent('#profileName'),text('Kişisel','Personal'));
      await change('work','editor');
      assert.equal(await page.locator('#tasks .row').count(),0);
      assert.equal(await page.getAttribute('#extensions','data-enabled'),'false');
      await task('Teklif');await page.reload();
      assert.match(await page.textContent('#tasks'),/Teklif/);
      assert.doesNotMatch(await page.textContent('#tasks'),/Sunum/);
      const other=await ctx.newPage();await other.goto(origin+'/');
      assert.match(await other.textContent('#tasks'),/Sunum/);
      assert.doesNotMatch(await other.textContent('#tasks'),/Teklif/);
      assert.equal(await other.getAttribute('#extensions','data-enabled'),'true');
      await other.close();
      console.log('PASS Chrome · profiles · '+width+'px · '+lang+' · isolated tabs, tasks, extensions, draft, cancellation, axe');

      const both=await saved();
      await change('work','viewer');await page.reload();
      assert.equal(await page.textContent('#profileMode'),text('Salt okunur','Read only'));
      for(const id of ['backups','ask','addReminder','extensions','addTask','task-1-remove','task-1-toggle','task-1-rename']){
        assert.ok(await page.isDisabled('#'+id),id);
      }
      await send(text('Görev 1 sil','Delete task 1'));
      assert.ok(await page.isHidden('#draft'));
      assert.match(await page.textContent('#info'),/Salt okunur|Read-only/);
      await send(text('Görev özeti','Task summary'));
      assert.equal(await page.textContent('#headline'),text('0 / 1 tamamlandı','0 of 1 complete'));
      await page.focus('#send');
      for(const expected of ['tasks','reminders']){
        await page.keyboard.press('Tab');
        assert.equal(await page.evaluate(()=>document.activeElement.id),expected);
      }
      await audit(page,'viewer '+width);assert.equal(await saved(),both);
      await change('personal','viewer');
      assert.match(await page.textContent('#tasks'),/Sunum/);
      await send(text('İş yüküm','My workload'));
      assert.equal(await page.textContent('#headline'),text('1 açık görev','Open tasks · 1'));
      await change('personal','editor');assert.equal(await saved(),both);
      assert.ok(await page.isEnabled('#addTask'));assert.deepEqual(errors,[]);
      console.log('PASS Chrome · profiles · '+width+'px · '+lang+' · read-only reload, queries, blocked edits, return to editing, axe');
    }finally{await ctx.close()}
  }
}
