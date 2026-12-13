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
