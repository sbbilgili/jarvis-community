// All data here is synthetic. The offline page and the mock API panel have distinct slots.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {buildMemory} from './build-pilot.mjs';
import {audit} from './keyboard.mjs';

const password='local exercise phrase';
const stored=page=>page.evaluate(()=>JSON.stringify({...localStorage}));
const memory=page=>page.click('.chat-memory');
async function save(page){
  await page.fill('.mem-password',password);
  await page.fill('.mem-repeat',password);
  await page.click('.mem-save');
  await page.locator('.mem-panel').waitFor({state:'hidden'});
}
async function restore(page){
  await page.fill('.mem-password',password);
  await page.click('.mem-load');
  await page.locator('.mem-panel').waitFor({state:'hidden'});
}
async function erase(page){
  await page.click('.mem-delete');
  assert.ok(await page.evaluate(()=>document.activeElement.matches('.mem-keep')));
  await page.click('.mem-confirm-delete');
  await page.locator('.mem-panel').waitFor({state:'hidden'});
}

export async function checkMemory(browser,work){
  const file=join(work,'memory.html');
  await writeFile(file,await buildMemory());
  for(const [lang,width] of [['tr',360],['en',1280]]){
    const page=await browser.newPage({viewport:{width,height:860}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('unexpected request')});
    page.setDefaultTimeout(10000);
    const tr=lang==='tr';
    const topic='Example sample <em>test</em> ☀️';
    try{
      await page.context().setOffline(true);
      await page.goto(pathToFileURL(file).href);
      if(!tr)await page.click('#en');
      await page.fill('.chat-input',topic);
      await page.click('.chat-send');
      await page.locator('.chat-follow').nth(1).click();
      assert.equal(await stored(page),'{}');
      await memory(page);
      assert.equal(await page.locator('.mem-answer').count(),1);
      assert.equal(await page.locator('.mem-answer em').count(),0);
      if(tr)await page.check('.mem-all');
      assert.equal(await page.locator('.mem-answer').count(),tr?2:1);
      await audit(page,'save preview '+lang);
      await page.fill('.mem-password',password);
      await page.fill('.mem-repeat','something different');
      await page.click('.mem-save');
      assert.ok(await page.locator('.mem-status').textContent());
      assert.equal(await stored(page),'{}');
      await save(page);
      const encrypted=await stored(page);
      assert.ok(encrypted.includes('v1.')&&!encrypted.includes(topic)&&!encrypted.includes(password));
      await page.reload();
      if(!tr)await page.click('#en');
      assert.equal(await page.locator('.chat-answer').count(),0);
      await memory(page);
      await page.fill('.mem-password','another wrong phrase');
      await page.click('.mem-load');
      await page.waitForFunction(()=>!document.querySelector('.mem-load').disabled);
      assert.equal(await page.inputValue('.mem-password'),'');
      assert.equal(await stored(page),encrypted);
      await restore(page);
      assert.equal(await page.locator('.chat-answer').count(),tr?2:1);
      assert.equal(await page.locator('.chat-message em').count(),0);
      await page.locator('.chat-follow').last().click();
      assert.ok((await page.locator('.chat-answer').last().textContent()).includes(topic));
      await memory(page);
      await page.fill('.mem-password',password);await page.fill('.mem-repeat',password);
      await page.click('.mem-save');
      assert.ok(await page.evaluate(()=>document.activeElement.matches('.mem-replace')));
      assert.equal(await stored(page),encrypted);
      if(!tr)await page.check('.mem-all');
      await page.check('.mem-replace');
      await page.locator('.mem-all').press('Space');
      assert.equal(await page.isChecked('.mem-replace'),false);
      assert.equal(await page.locator('.mem-answer').count(),tr?3:1);
      await page.click('.mem-save');
      assert.ok(await page.evaluate(()=>document.activeElement.matches('.mem-replace')));
      assert.equal(await stored(page),encrypted);
      console.log('PASS Chrome · memory selection resets consent · '+lang);
      await page.keyboard.press('Escape');
      assert.equal(await page.locator('input[type=password]').count(),0);
      await page.click('.chat-reset');
      assert.equal(await stored(page),encrypted);
      await page.click(tr?'#en':'#tr');
      await memory(page);
      assert.equal(await page.locator('.mem-load').count(),0);
      await page.click('.mem-back');
      await page.click('#'+lang);
      await memory(page);
      await page.click('.mem-delete');await page.click('.mem-keep');
      assert.equal(await stored(page),encrypted);
      await memory(page);
      await audit(page,'open save '+lang);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      await erase(page);
      assert.equal(await stored(page),'{}');
      assert.deepEqual(errors,[]);
      console.log('PASS Chrome · memory · '+lang+' · '+width+'px · selection, F5, wrong passphrase, restore, delete, axe');
    }finally{await page.close()}
  }
}

// Use an existing successful mock question and verify the API boundary after reopening.
export async function panelMemory(page,calls,answer){
  const count=calls.length;
  const prior=await stored(page);
  await page.fill('.chat-input','DRAFT-UNSENT');
  await memory(page);
  assert.ok(!(await page.locator('.mem-preview').textContent()).includes('DRAFT-UNSENT'));
  await save(page);
  assert.equal(await page.inputValue('.chat-input'),'DRAFT-UNSENT');
  const original=await stored(page);
  await memory(page);
  await page.fill('.mem-password',password);
  await page.fill('.mem-repeat',password);
  await page.check('.mem-replace');
  const withdrawn=await page.evaluate(async()=>{
    const scope='jarvis.community.v1.memory.live.tr';
    return navigator.locks.request(scope,async()=>{
      const writing=document.querySelector('.mem-save').onclick();
      const pending=async()=>(await navigator.locks.query()).pending.some(item=>item.name===scope);
      const end=performance.now()+10000;
      while(!await pending()){
        if(performance.now()>end)throw Error('Memory writer did not queue');
        await new Promise(resolve=>setTimeout(resolve,20));
      }
      document.querySelector('#close').click();
      const deadline=performance.now()+2000;
      while(await pending()&&performance.now()<deadline)
        await new Promise(resolve=>setTimeout(resolve,20));
      const removed=!await pending();
      if(removed)await writing;
      return removed;
    });
  });
  assert.ok(withdrawn);
  assert.equal(await stored(page),original);
  assert.equal(calls.length,count);
  console.log('PASS Chrome · memory replacement withdrawn while another lock is held');
  await page.click('#ask');
  assert.equal(await page.locator('.chat-answer').count(),0);
  const encrypted=await stored(page);
  for(const stage of ['before','pending']){
    await memory(page);
    await page.fill('.mem-password',password);
    const result=await page.evaluate(async stage=>{
      const key=stage==='before'?'jarvis.community.v1.context':'jarvis.community.v1.modules.personal';
      const previous=sessionStorage.getItem(key),speech=outputs.length,mics=inputs.length;
      const field=name=>document.querySelector('.'+name);
      const pass=field('mem-password');
      try{
        if(stage==='before')sessionStorage.setItem(key,'work:editor');
        const opening=field('mem-load').onclick();
        if(stage==='pending')sessionStorage.setItem(key,
          JSON.stringify({version:1,profile:'personal',enabled:[]}));
        await opening;
        return {speech:outputs.length-speech,mics:inputs.length-mics,empty:pass.value==='',
          blocked:field('mem-panel').hidden&&field('chat-form').hidden&&field('chat-play').hidden,
          messages:field('chat-log').children.length};
      }finally{
        if(previous===null)sessionStorage.removeItem(key);else sessionStorage.setItem(key,previous);
      }
    },stage);
    assert.deepEqual(result,{speech:0,mics:0,empty:true,blocked:true,messages:0});
    assert.equal(await stored(page),encrypted);
    assert.equal(calls.length,count);
    await page.click('#close');await page.click('#ask');
    console.log('PASS Chrome · chat memory access change · '+stage);
  }
  await page.check('.chat-auto');
  const spoken=await page.evaluate(()=>window.outputs.length);
  await memory(page);await restore(page);
  assert.equal(await page.evaluate(()=>window.outputs.length),spoken);
  assert.equal(calls.length,count);
  assert.equal(await page.inputValue('.chat-input'),'');
  assert.ok(!(await page.isChecked('.chat-toggle')));
  assert.ok((await page.locator('.chat-answer').textContent()).includes(answer));
  await page.fill('.chat-input','Fresh only');
  await page.click('.chat-send');
  await page.waitForFunction(()=>document.querySelector('.chat-input')?.value==='');
  assert.equal(calls.at(-1).input,'Fresh only');
  await page.click('.chat-reset');
  await memory(page);await restore(page);
  await page.check('.chat-toggle');
  await page.fill('.chat-input','Use saved');
  await page.click('.chat-send');
  await page.waitForFunction(()=>document.querySelector('.chat-input')?.value==='');
  assert.deepEqual(calls.at(-1).input,[
    {role:'user',content:'Son soru'},{role:'assistant',content:answer},{role:'user',content:'Use saved'}
  ]);
  assert.ok(!JSON.stringify(calls).includes(password)&&!JSON.stringify(calls).includes('DRAFT-UNSENT'));
  await memory(page);await erase(page);
  assert.equal(await stored(page),prior);
  assert.equal(await page.locator('.chat-answer').count(),2);
  await page.click('.chat-reset');
  await page.uncheck('.chat-auto');
}
