import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {buildWindow} from './build-pilot.mjs';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const b=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--disable-gpu']});
const dir=await mkdtemp(join(tmpdir(),'target-'));
try{
 const file=join(dir,'test.html');
 await writeFile(file,await buildWindow());
 for(const width of [360,1100]){
  const p=await b.newPage({viewport:{width,height:900}}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',r=>{if(!r.url().startsWith('file:'))errors.push('network')});
  await p.addInitScript(()=>{
    window.actions=[];
    for(const [owner,key] of [[Storage.prototype,'setItem'],[Storage.prototype,'clear'],[Storage.prototype,'removeItem'],
      [navigator.mediaDevices,'getDisplayMedia'],[navigator.mediaDevices,'getUserMedia'],[window,'open'],[HTMLElement.prototype,'click']]){
      if(owner)owner[key]=()=>window.actions.push(key);
    }
    for(const name of ['click','input','keydown'])document.addEventListener(name,e=>{
      if(e.target.closest('svg')||!e.isTrusted)window.actions.push(name);
    },true);
  });
  await p.goto(pathToFileURL(file).href);
  const click=id=>p.click('#'+id),none=async()=>assert.equal(await p.locator('.mark').count(),0);
  const show=async()=>{
    await click('allow');await p.waitForSelector('.mark',{timeout:2000});
    assert.equal(await p.locator('.mark').count(),1);
    assert.equal(await p.evaluate(()=>document.activeElement.id),'allow');
    const m=await p.locator('.mark').boundingBox(),r=await p.locator('svg.selected .target').boundingBox();
    for(const [x,w] of [['x','width'],['y','height']]){
      assert(m[x]<r[x]&&m[w]>r[w]);
      assert(Math.abs(m[x]+m[w]/2-r[x]-r[w]/2)<0.1);
    }
  };
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await click('allow');await none();assert.match(await p.textContent('#status'),/iki kez/);
  for(const id of ['A','B']){
    await p.press('#pick','ArrowDown');await none();
    for(const scale of ['1','1.25','1.5']){
      await p.press('#scale',scale==='1'?'Home':'ArrowDown');assert.equal(await p.inputValue('#scale'),scale);await none();await show();
      assert.equal(await p.locator('svg.selected').getAttribute('aria-label'),'Rapor '+id);
    }
  }
  await click('move');await none();await show();assert.match(await p.textContent('#status'),/-1564/);
  for(const id of ['role','modal']){
    await click(id);await none();await click('allow');await p.waitForTimeout(150);await none();
    await click(id);await show();
  }
  await click('restart');await none();await show();await p.keyboard.press('Escape');await none();
  await click('late');await p.waitForTimeout(1600);await none();assert.match(await p.textContent('#status'),/Süre/);
  await click('late');await click('stop');await p.waitForTimeout(1600);await none();assert.match(await p.textContent('#status'),/kaldırıldı/);
  await show();await click('stop');await none();
  assert.deepEqual(await p.evaluate(()=>window.actions),[]);assert.deepEqual(errors,[]);
  console.log('PASS',b.version(),width,'A/B, duplicate title, 100/125/150%, move, role, modal, restart, Esc, timeout, revoke pending/visible. No synthetic input, target events, storage writes, capture or network detected.');
  await p.close();
 }
}finally{await b.close();await rm(dir,{recursive:true,force:true})}
