import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {buildDocument} from './build-pilot.mjs';
import {audit} from './keyboard.mjs';

export async function checkDocument(browser,work){
  const file=join(work,'document.html');
  await writeFile(file,await buildDocument());
  const url=pathToFileURL(file).href;
  const page=await browser.newPage({viewport:{width:360,height:820}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(r.url()!==url)errors.push('unexpected request')});
  try{
    await page.context().setOffline(true);
    await page.goto(url);
    await page.selectOption('#sample','instruction');
    await page.press('#read','Enter');
    await page.waitForSelector('#text:visible');
    assert.match(await page.textContent('#text'),/<button>Sil<\/button>/);
    assert.equal(await page.locator('#text *').count(),0);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await audit(page,'read-only document');
    await page.selectOption('#sample','wait');
    await page.click('#read');
    await page.click('#clear');
    assert.match(await page.textContent('#state'),/iptal/);
    assert.equal(await page.textContent('#text'),'');
    assert.deepEqual(errors,[]);
    console.log('PASS Chrome · offline document · text only · cancel · axe');
  }finally{await page.close()}
}
