import assert from 'node:assert/strict';
import {mkdtemp,writeFile,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';
import {makeServer} from '../server.mjs';
import {buildHub} from './build-pilot.mjs';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const b=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--disable-gpu']});
const server=makeServer(),dir=await mkdtemp(join(tmpdir(),'hub-'));
try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const url='http://127.0.0.1:'+server.address().port+'/';
  const file=join(dir,'hub.html');await writeFile(file,await buildHub());
  for(const offline of [false,true]){
    const p=await b.newPage({viewport:{width:offline?360:1100,height:860},offline});
    p.setDefaultTimeout(12000);
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message.slice(0,100)));
    p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,130))});
    p.on('request',r=>{
      const u=r.url();
      if(u.startsWith('blob:'))return;
      if(r.method()!=='GET'||!(offline?u===pathToFileURL(file).href:u.startsWith(url))||
        /PRIVATE_MARK|%3F|\?/.test(u))errors.push('request');
    });
    p.on('popup',()=>errors.push('popup'));
    p.on('download',()=>errors.push('download'));
    await p.addInitScript(()=>{
      window.reads=0;
      const read=FileReader.prototype.readAsArrayBuffer;
      FileReader.prototype.readAsArrayBuffer=function(...args){reads++;return read.apply(this,args)};
    });
    await p.goto(offline?pathToFileURL(file).href:url);
    if(!offline)await p.click('#tools');
    const baseline=await p.evaluate(()=>JSON.stringify(localStorage));
    const frame=p.frameLocator('.hub-stage iframe');
    const locate=s=>frame.locator(s);
    async function select(id){
      const old=p.frames()[1];
      await p.click('.hub-'+id);
      await locate(id==='research'?'#query':'#file').waitFor();
      if(old)assert.ok(old.isDetached());
      assert.equal(p.frames().length,2);
      assert.ok(await locate('body').evaluate(()=>{
        try{void parent.document;return false}catch{}
        try{void localStorage.length;return false}catch{}
        return !window.opener;
      }));
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    }
    for(const [id,ext,query,expected] of [
      ['txt','txt','Teslim tarihi','12 Mayıs 2027'],['pdf','pdf','Teslim tarihi','12 Mayıs 2027'],
      ['docx','docx','Teslim tarihi','12 Mayıs 2027'],['xlsx','xlsx','B4','12 Mayıs 2027'],
      ['source','py','6','return en * boy']]){
      await select(id);
      const name=id==='source'?'Kod-Ornegi.py':'Belge-Ornegi.'+ext;
      const buffer=await readFile(new URL('../examples/'+name,import.meta.url));
      await locate('#file').setInputFiles({name,mimeType:({py:'text/x-python',txt:'text/plain',pdf:'application/pdf',
        docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        xlsx:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})[ext],buffer});
      await locate('#read').evaluate(b=>b.click());
      assert.equal(await locate('body').evaluate(()=>window.reads),0);
      await locate('#read').click();
      try{await locate('#question').fill(query)}catch(e){console.log(id,await locate('#state').textContent());throw e}
      await locate(id==='txt'?'#askField':'#ask').click();
      assert.ok((await locate(id==='txt'?'#evidence':'#answer').textContent()).includes(expected));
      assert.equal(await locate('body').evaluate(()=>window.reads),1);
      console.log('PASS',offline?'offline':'main',id,'isolated, no synthetic read, cited value');
    }
    await select('txt');
    assert.equal(await locate('#file').inputValue(),'');
    await locate('#file').setInputFiles({name:'private.txt',mimeType:'text/plain',buffer:Buffer.from('Alan: PRIVATE_MARK')});
    await locate('#read').click();await locate('#question').fill('Alan');await locate('#askField').click();
    assert.ok((await locate('#evidence').textContent()).includes('PRIVATE_MARK'));
    await select('research');
    assert.equal(await locate('#query').inputValue(),'');
    assert.ok(!(await locate('body').textContent()).includes('PRIVATE_MARK'));
    await locate('#query').fill('Atölye nerede?');await locate('#preview').click();
    assert.equal(await locate('#payload').textContent(),'Atölye nerede?');
    assert.equal(await locate('#count').textContent(),'0 çağrı');
    await select('source');assert.equal(await locate('#file').inputValue(),'');
    await select('research');assert.ok(await locate('#review').isHidden());
    await locate('#query').fill('Atölye nerede?');await locate('#preview').click();await locate('#approve').click();
    assert.equal(await locate('#result h2').textContent(),'Mavi Salon');
    assert.equal(await locate('#count').textContent(),'1 çağrı');
    assert.equal(await p.evaluate(()=>JSON.stringify(localStorage)),baseline);
    if(!offline){
      await p.click('.hub-memory');
      await p.waitForSelector('#ctx-task');assert.equal(p.frames().length,1);
      for(const id of ['task','note','reminder'])assert.equal(await p.inputValue('#ctx-'+id),'');
      await p.fill('#ctx-pass','synthetic-only-112');await p.fill('#ctx-task','PRIVATE_MARK');
      await p.click('#ctx-save');await p.click('#ctx-stop');
      assert.equal(await p.evaluate(()=>JSON.stringify(localStorage)),baseline);
      await p.click('#tools');await select('research');
    }
    await locate('#query').fill('PRIVATE_MARK');await locate('#preview').click();
    const old=p.frames()[1];
    await p.click('.hub-profile');assert.ok(old.isDetached());
    if(!offline){
      await p.click('.profile-work');
      await Promise.all([p.waitForEvent('load'),p.click('.profile-apply')]);
      await p.click('#tools');
    }
    assert.equal(await p.textContent('.hub-scope'),'İş');
    await select('research');
    assert.ok(await locate('#review').isHidden());assert.equal(await locate('#query').inputValue(),'');
    assert.equal(await locate('#count').textContent(),'0 çağrı');
    assert.equal(await p.evaluate(()=>JSON.stringify(localStorage)),baseline);
    await locate('#query').fill('Atölye nerede?');await locate('#preview').click();await locate('#approve').click();
    await select('pdf');await p.waitForTimeout(750);
    assert.equal(await locate('#file').inputValue(),'');
    assert.ok(!(await locate('body').textContent()).includes('Mavi Salon'));
    // Revoke a pending file grant before the user presses Read.
    await locate('#file').setInputFiles({name:'Pending.pdf',mimeType:'application/pdf',buffer:Buffer.from('PRIVATE_MARK')});
    assert.ok(await locate('#read').isEnabled());
    const selected=p.frames()[1];await p.click('.hub-profile');assert.ok(selected.isDetached());
    if(!offline){
      await p.click('.profile-personal');
      await Promise.all([p.waitForEvent('load'),p.click('.profile-apply')]);
      await p.click('#tools');
    }
    await select('pdf');
    assert.ok(await locate('#read').isDisabled());assert.equal(await locate('#file').inputValue(),'');
    assert.equal(await locate('body').evaluate(()=>window.reads),0);
    if(!offline){
      await p.click('.hub-profile');await p.click('.profile-viewer');
      await Promise.all([p.waitForEvent('load'),p.click('.profile-apply')]);
      assert.ok(await p.isDisabled('#tools'));assert.ok(await p.isDisabled('#taskContext'));
    }
    assert.equal(await p.evaluate(()=>JSON.stringify(localStorage)),baseline);
    assert.deepEqual(errors,[]);
    console.log('PASS',b.version(),offline?'offline 360px':'localhost 1100px','switch, approval reset, no data carryover or persistence');
    await p.close();
  }
}finally{await b.close();server.close();await rm(dir,{recursive:true,force:true})}
