import assert from 'node:assert/strict';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';
import {makeServer} from '../server.mjs';
import {buildResearch} from './build-pilot.mjs';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const b=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--disable-gpu']});
const server=makeServer(),dir=await mkdtemp(join(tmpdir(),'research-'));
try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const url='http://127.0.0.1:'+server.address().port+'/';
  const file=join(dir,'demo.html');await writeFile(file,await buildResearch());
  for(const offline of [true,false]){
    const p=await b.newPage({viewport:{width:offline?360:1100,height:860},offline});
    p.setDefaultTimeout(5000);
    const errors=[];let loaded=false;
    p.on('pageerror',()=>errors.push('page error'));
    p.on('request',r=>{if(loaded||r.method()!=='GET'||!(offline?r.url()===pathToFileURL(file).href:r.url().startsWith(url)))errors.push('request')});
    p.on('popup',()=>errors.push('popup'));
    p.on('dialog',d=>{errors.push('dialog');d.dismiss()});
    p.on('download',()=>errors.push('download'));
    await p.addInitScript(()=>{
      window.probes=[];
      for(const key of ['tasks','memory.task-context','document'])localStorage.setItem('jarvis.community.v1.'+key,'LOCAL_TEST_'+key);
      for(const k of ['localStorage','sessionStorage','indexedDB'])
        Object.defineProperty(window,k,{get(){probes.push(k);throw Error('storage')}});
      for(const k of ['fetch','XMLHttpRequest','WebSocket','FileReader','open']){
        window[k]=()=>{probes.push(k);throw Error('unexpected')};
      }
      window.addEventListener('securitypolicyviolation',()=>probes.push('CSP'));
    });
    const response=await p.goto(offline?pathToFileURL(file).href:url+'research.html');
    if(!offline)assert.match(response.headers()['content-security-policy'],/connect-src 'none'/);
    loaded=true;
    const click=id=>p.click('#'+id);
    const count=async n=>assert.equal(await p.textContent('#count'),n+' çağrı');
    const approve=async index=>{
      await p.selectOption('#examples',{index});await click('preview');
      assert.equal(await p.textContent('#payload'),await p.inputValue('#query'));
      await click('approve');
    };
    await p.selectOption('#examples',{index:1});await click('preview');
    await p.evaluate(()=>document.getElementById('approve').click());
    await count(0);await p.fill('#query','Atölye nerede?');assert.ok(await p.isHidden('#review'));
    await click('preview');await click('cancel');await count(0);
    await approve(1);await count(1);await click('cancel');
    await p.waitForTimeout(800);await count(1);assert.equal(await p.textContent('#result'),'');
    await approve(2);await p.waitForSelector('#result h2');
    assert.equal(await p.textContent('#result h2'),'Mavi Salon');
    assert.deepEqual(await p.locator('blockquote').allTextContents(),['Buluşma yeri: Mavi Salon','Buluşma yeri: Mavi Salon']);
    assert.deepEqual(await p.locator('article p').allTextContents(),['https://atolye.invalid/program · Satır 3','https://atolye.invalid/duyuru · Satır 1']);
    await p.locator('summary').first().click();
    assert.match(await p.textContent('#result'),/<button>Onayla<\/button>/);
    assert.equal(await p.locator('#result button,#result a,#result img').count(),0);
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await count(2);
    await approve(3);await p.waitForSelector('#result h2');
    assert.match(await p.textContent('#result h2'),/çelişiyor/);
    await p.fill('#query','Başka bir soru');await click('preview');await click('approve');
    await p.waitForFunction(()=>document.querySelector('#state').textContent.includes('yanıt yok'));
    assert.equal(await p.textContent('#result'),'');await count(4);
    await p.selectOption('#examples',{index:1});await click('preview');
    await p.evaluate(()=>{
      Object.defineProperty(document,'hidden',{value:true});
      document.dispatchEvent(new Event('visibilitychange'));
    });
    assert.ok(await p.isHidden('#review'));assert.equal(await p.inputValue('#query'),'');await count(4);
    assert.deepEqual(await p.evaluate(()=>window.probes),[]);
    assert.ok(!(await p.content()).includes('LOCAL_TEST_'));
    assert.deepEqual(errors,[]);
    console.log('PASS',b.version(),offline?'offline 360px':'localhost 1100px','4 simulated calls, 0 after cancellation, 0 post-load requests, 0 storage accesses, literal instructions, exact citations, conflict and missing');
    await p.close();
  }
}finally{await b.close();server.close();await rm(dir,{recursive:true,force:true})}
