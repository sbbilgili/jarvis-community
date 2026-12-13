// Download from the offline builder and take those very bytes through the panel.
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {audit} from './keyboard.mjs';
import {buildBuilder} from './build-pilot.mjs';
import registry from '../web/extensions.js';

async function download(page,work,name){
  const [result]=await Promise.all([page.waitForEvent('download'),page.click('#export')]);
  assert.equal(result.suggestedFilename(),name);
  const path=join(work,name);
  await result.saveAs(path);
  return readFile(path,'utf8');
}

export async function checkPacks(browser,work,panel,workload){
  const portable=join(work,'builder.html');
  await writeFile(portable,await buildBuilder());
  const reference=JSON.parse(await readFile(new URL('../examples/day-review.json',import.meta.url),'utf8'));
  for(const width of [360,1280]){
    const page=await browser.newPage({viewport:{width,height:860},acceptDownloads:true});
    const errors=[];
    page.setDefaultTimeout(6500);
    page.on('pageerror',e=>errors.push(e.message));
    page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('unexpected request')});
    const fits=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    const enable=async()=>{await page.click('.pack-apply');await page.locator('#dialog').waitFor({state:'hidden'})};
    const upload=async raw=>{
      await page.setInputFiles('.pack-file',{name:'sample.json',mimeType:'application/json',buffer:Buffer.from(raw)});
      await page.waitForFunction(()=>!document.querySelector('.pack-apply').hidden||
        /kullanımda|taken/.test(document.querySelector('.pack-note').textContent));
    };
    const send=async text=>{await page.fill('#text',text);await page.click('#send')};
    try{
      await page.context().setOffline(true);
      await page.goto(pathToFileURL(portable).href);
      await fits();await audit(page,'command editor '+width);
      const standard=await download(page,work,'day-review.json');
      assert.deepEqual(JSON.parse(standard),reference);
      await page.fill('#tr-command','Onayla');
      assert.ok(await page.isDisabled('#export'));
      assert.ok(await page.isHidden('#results'));
      await page.fill('#tr-command','Bitirme raporu');
      await page.fill('#en-command','Finish report');
      await page.fill('#en-detail','{tasks}');
      assert.ok(await page.isDisabled('#export'));
      await page.fill('#en-detail','Done ');
      await page.click('[data-key="done"]');
      assert.equal(await page.inputValue('#en-detail'),'Done {done}');
      await page.fill('#open','-1');assert.ok(await page.isDisabled('#export'));
      await page.fill('#open','0');await page.fill('#done','17');
      assert.equal(await page.textContent('#en-answer'),'Done 17');
      await page.click('#en');assert.equal(await page.inputValue('#tr-command'),'Bitirme raporu');
      assert.equal(await page.evaluate(()=>document.documentElement.lang),'en');
      await page.fill('#tr-title','<b>Rapor</b> · {total}');
      assert.equal(await page.locator('#tr-heading b').count(),0);
      assert.equal(await page.textContent('#tr-heading'),'<b>Rapor</b> · 17');
      await fits();
      const updated=await download(page,work,'day-review.json');
      const combined=registry.withPacks([workload,updated]);
      assert.equal(combined('Finish report',{lang:'en',done:5})[1],'Done 5');
      assert.equal(await page.evaluate(()=>localStorage.length+sessionStorage.length),0);
      console.log('PASS Chrome · builder · '+width+'px · TR/EN, validation, fields, download, axe');

      await page.goto(pathToFileURL(panel).href);
      await send('Görev ekle Özel kayıt');await page.click('#confirm');
      const snapshot=()=>page.evaluate(()=>localStorage.getItem('jarvis.community.v1.tasks'));
      const before=await snapshot();assert.ok(before.includes('Özel kayıt'));
      await page.click('#extensions');await upload(workload);await enable();
      await page.click('#extensions');await upload(standard);
      assert.ok((await page.textContent('.pack-preview')).includes('0 / 1'));
      assert.ok(!(await page.textContent('.pack-preview')).includes('Özel kayıt'));
      await enable();
      await send('Gün sonu');assert.equal(await page.textContent('#headline'),'0 / 1 tamamlandı');
      await send('İş yüküm');assert.equal(await page.textContent('#headline'),'1 açık görev');
      await page.click('#extensions');
      assert.equal(await page.locator('.pack-disable').count(),2);
      await upload(updated.replace('Finish report','My workload'));
      assert.ok(await page.isDisabled('.pack-apply'));
      await upload(updated);
      assert.ok(await page.isDisabled('.pack-apply'));
      assert.equal(await page.locator('.pack-preview b').count(),0);
      await audit(page,'two packages and update approval '+width);
      assert.ok(await page.evaluate(()=>document.querySelector('dialog').scrollWidth<=document.querySelector('dialog').clientWidth+1));
      await page.check('.pack-agree');await enable();
      await send('Bitirme raporu');assert.equal(await page.textContent('#headline'),'<b>Rapor</b> · 1');
      assert.equal(await page.locator('#headline b').count(),0);
      await page.click('#en');await send('Finish report');assert.match(await page.textContent('#info'),/Done 0/);
      await page.click('#extensions');
      await page.locator('.pack-disable').filter({hasText:'workload'}).click();
      await send('Finish report');assert.match(await page.textContent('#info'),/day-review/);
      await page.click('#extensions');assert.equal(await page.locator('.pack-disable').count(),1);
      await page.reload();
      await page.click('#extensions');assert.equal(await page.locator('.pack-disable').count(),0);
      assert.equal(await snapshot(),before);assert.deepEqual(errors,[]);
      console.log('PASS Chrome · extensions · '+width+'px · import, collision, approval, removal, reload, task isolation, axe');
    }finally{await page.close()}
  }
}

// Launch two independent Chrome processes against the same throwaway profile.
// Neither process touches an existing user profile or a real account.
export async function checkSavedPacks(chromium,options,work,origin){
  const profile=join(work,'temporary-profile');
  const errors=[];
  const examples=async name=>readFile(new URL('../examples/'+name+'.json',import.meta.url));
  const original=await examples('day-review'),update=await examples('day-review-v2');
  const taskKey='jarvis.community.v1.tasks',packKey='jarvis.community.v1.packs';
  let taskRecord=null;
  for(const width of [1280,360]){
    const context=await chromium.launchPersistentContext(profile,{
      ...options,headless:true,viewport:{width,height:880},reducedMotion:'reduce'
    });
    try{
      const page=context.pages()[0]||await context.newPage();
      context.setDefaultTimeout(8000);
      context.on('request',req=>{if(req.method()!=='GET'||new URL(req.url()).origin!==origin)errors.push('unexpected request')});
      page.on('pageerror',e=>errors.push(e.message));
      const open=()=>page.click('#extensions');
      const upload=async buffer=>{
        await page.setInputFiles('.pack-file',{name:'report.json',mimeType:'application/json',buffer});
        await page.locator('.pack-apply').waitFor({state:'visible'});
      };
      const clickAndClose=async selector=>{
        await page.click(selector);
        await page.locator('#dialog').waitFor({state:'hidden'});
      };
      const confirm=async()=>{
        assert.ok(await page.isDisabled('.pack-apply'));
        await page.check('.pack-agree');
        await clickAndClose('.pack-apply');
      };
      const say=async text=>{await page.fill('#text',text);await page.click('#send')};
      const stored=k=>page.evaluate(key=>localStorage.getItem(key),k);
      const title=()=>page.textContent('#headline');
      await page.goto(origin+'/');
      if(width===1280){
        await say('Görev ekle Renk provası');await page.click('#confirm');
        taskRecord=await stored(taskKey);assert.ok(taskRecord.includes('Renk provası'));
        await open();await upload(original);assert.ok(!await page.isChecked('.pack-save'));
        await page.check('.pack-save');await clickAndClose('.pack-apply');
        assert.doesNotMatch(await stored(packKey),/Renk provası/);
        await open();await upload(update);assert.ok(await page.isHidden('.pack-save'));
        await confirm();await say('Akşam özeti');assert.equal(await title(),'İlerleme %0');
        await open();await upload(await examples('workload'));await clickAndClose('.pack-apply');
        assert.doesNotMatch(await stored(packKey),/workload/);
        console.log('PASS Chrome · saved packs · 1280px · opt-in, update, separate task data, temporary trial');
      }else{
        assert.equal(await stored(taskKey),taskRecord);
        await say('Akşam özeti');assert.equal(await title(),'İlerleme %0');
        await open();assert.equal(await page.locator('.pack-disable').count(),1);
        await page.click('.pack-rollback');assert.match(await page.textContent('.pack-preview'),/0 \/ 1 tamamlandı/);
        await audit(page,'saved pack review on narrow screens');
        assert.ok(await page.evaluate(()=>document.querySelector('dialog').scrollWidth<=document.querySelector('dialog').clientWidth+1));
        await confirm();await page.reload();await say('Gün sonu');assert.equal(await title(),'0 / 1 tamamlandı');
        await say('Akşam özeti');assert.match(await page.textContent('#info'),/tanıyamadım/);
        await open();await clickAndClose('.pack-disable');await page.reload();
        await open();assert.equal(await page.locator('.pack-disable').count(),0);
        await clickAndClose('.pack-resume');
        console.log('PASS Chrome · saved packs · 360px · browser restart, rollback, reload, pause, resume, axe');

        const other=await context.newPage();
        other.on('pageerror',e=>errors.push(e.message));
        await other.goto(origin+'/');await other.click('#extensions');
        await other.click('.pack-forget');await other.check('.pack-agree');
        await open();await clickAndClose('.pack-disable');
        await other.locator('#dialog').waitFor({state:'hidden'});
        assert.match(await other.textContent('#info'),/F5/);await other.close();
        await page.click('#en');await open();await page.click('.pack-forget');await confirm();
        assert.equal(await stored(packKey),null);
        await page.evaluate(key=>localStorage.setItem(key,'{broken'),packKey);
        await page.reload();await open();assert.match(await page.textContent('.pack-problem'),/could not be read/);
        await page.click('.pack-reset');await page.keyboard.press('Escape');
        assert.equal(await stored(packKey),'{broken');
        await open();await page.click('.pack-reset');await confirm();
        assert.equal(await stored(packKey),null);
        assert.equal(await stored(taskKey),taskRecord);
        console.log('PASS Chrome · saved packs · concurrent tabs, cancel, forget, malformed storage recovery, task isolation');
      }
      assert.deepEqual(errors,[]);
    }finally{await context.close()}
  }
}
