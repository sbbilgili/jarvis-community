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
      await page.evaluate(()=>{
        window.changes=0;
        new MutationObserver(records=>{window.changes+=records.length})
          .observe(document.getElementById('screen'),{attributes:true,attributeFilter:['data-state']});
      });
      await page.press('#twice','Enter');
      assert.equal(await state(),'yes');
      assert.equal(await page.evaluate(()=>window.changes),1);
      for(const action of ['cancel','clear']){
        await page.click('#hold');await page.click('#'+action);
        const count=await page.evaluate(()=>window.changes);
        await page.click('#deliver');
        assert.equal(await state(),'idle');
        assert.equal(await page.evaluate(()=>window.changes),count);
      }
      await page.click('#hold');await samples.nth(2).click();
      await page.click('#deliver');assert.equal(await state(),'no');
      await page.click('#hold');await page.click('#deliver');
      assert.equal(await state(),'yes');
      // Simulate Page Visibility transitions deterministically in headless Chrome.
      await page.fill('#phrase','Jarvis');
      await page.click('#hold');
      const hidden=await page.evaluate(()=>{
        const field=id=>document.getElementById(id);
        Object.defineProperty(document,'hidden',{configurable:true,value:true});
        document.dispatchEvent(new Event('visibilitychange'));
        field('twice').click();field('hold').click();field('test').click();
        field('deliver').onclick();
        const snapshot=[field('screen').dataset.state,field('deliver').disabled,field('cancel').disabled];
        delete document.hidden;
        document.dispatchEvent(new Event('visibilitychange'));
        return snapshot;
      });
      assert.deepEqual(hidden,['idle',true,true]);
      assert.equal(await state(),'idle');
      assert.equal(await page.inputValue('#phrase'),'Jarvis');
      await page.press('#phrase','Enter');
      assert.equal(await state(),'yes');
      console.log('PASS Chrome · wake visibility simulation · '+lang);
      await page.click('#hold');
      await page.uncheck('#enabled');
      assert.equal(await state(),'off');
      for(const id of ['phrase','partial','test','hold','twice','cancel','deliver'])
        assert.ok(await page.isDisabled('#'+id),id);
      const frozen=await page.evaluate(()=>window.changes);
      await page.evaluate(()=>{
        for(const id of ['deliver','hold','twice','test'])document.getElementById(id).onclick();
        document.querySelector('#samples button').onclick();
      });
      assert.equal(await page.evaluate(()=>window.changes),frozen);
      await audit(page,'offline wake off '+lang);
      await page.click(lang==='tr'?'#en':'#tr');
      assert.equal(await state(),'off');
      await page.click('#'+lang);
      await page.check('#enabled');
      await page.evaluate(()=>document.getElementById('deliver').onclick());
      assert.equal(await state(),'idle');
      await page.fill('#phrase','Jarvis');
      await page.focus('#test');
      const baseline=await page.evaluate(()=>window.changes);
      await page.keyboard.down('Enter');await page.keyboard.down('Enter');await page.keyboard.up('Enter');
      assert.equal(await state(),'yes');
      assert.equal(await page.evaluate(()=>window.changes),baseline+1);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      console.log('PASS Chrome · off=0 stale=0 repeated Enter=1 · '+lang);
      await page.click('#hold');await page.click(lang==='tr'?'#en':'#tr');
      assert.ok(await page.isDisabled('#deliver'));
      assert.equal(await state(),'idle');
      console.log('PASS Chrome · duplicate and stale wake events · '+lang);
      assert.deepEqual(errors,[]);
      console.log('PASS Chrome · offline wake text · '+width+'px · '+lang);
    }finally{await page.close()}
  }
}
