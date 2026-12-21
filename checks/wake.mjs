import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {buildWake} from './build-pilot.mjs';
import {audit} from './keyboard.mjs';

export async function checkWake(browser,work){
  const file=join(work,'wake.html');
  await writeFile(file,await buildWake());
  for(const [lang,width] of [['tr',360],['en',1280]]){
    const page=await browser.newPage({viewport:{width,height:840}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('request',r=>{if(r.url()!==pathToFileURL(file).href)errors.push('unexpected request')});
    try{
      await page.context().setOffline(true);
      await page.goto(pathToFileURL(file).href);
      await page.click('#'+lang);
      const state=()=>page.getAttribute('#screen','data-state');
      assert.equal(await state(),'idle');
      await page.fill('#phrase',lang==='tr'?'MERHABA JARVİS!':'Hello Jarvis!');
      await page.press('#phrase','Enter');
      assert.equal(await state(),'yes');
      await page.check('#partial');await page.click('#test');
      assert.equal(await state(),'no');
      await page.uncheck('#partial');
      const samples=page.locator('#samples button');
      for(const [i,expected] of ['yes','yes','no','no'].entries()){
        await samples.nth(i).click();
        assert.equal(await state(),expected);
      }
      await page.fill('#phrase','<em>Jarvis</em>');await page.click('#test');
      assert.equal(await state(),'no');
      assert.equal(await page.locator('em').count(),0);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      await audit(page,'offline wake text '+lang);
      await page.click('#clear');
      assert.equal(await state(),'idle');assert.equal(await page.inputValue('#phrase'),'');
      assert.deepEqual(errors,[]);
      console.log('PASS Chrome · offline wake text · '+width+'px · '+lang);
    }finally{await page.close()}
  }
}
