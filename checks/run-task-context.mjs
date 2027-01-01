import assert from 'node:assert/strict';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';
import {makeServer} from '../server.mjs';
import {buildSource,buildTaskContext} from './build-pilot.mjs';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const b=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--disable-gpu','--disable-dev-shm-usage','--no-zygote','--disable-background-networking','--js-flags=--jitless']});
const server=makeServer(),dir=await mkdtemp(join(tmpdir(),'context-'));
const sample={revision:4,nextId:3,tasks:[{id:1,title:'Plan',done:false}],
  workNotes:[{id:1,text:'Ölçüm alanı',priority:'normal',requires:null}],
  reminders:[{id:2,title:'Teslim',at:Date.now()+86400000}]};
const pw='synthetic-pass-110';
try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const url='http://127.0.0.1:'+server.address().port+'/';
  const file=join(dir,'context.html');await writeFile(file,await buildTaskContext());
  const source=join(dir,'source.html');await writeFile(source,await buildSource());
  const reader=await b.newPage({offline:true});
  await reader.addInitScript(()=>{
    window.writes=0;
    for(const method of ['setItem','removeItem','clear'])Storage.prototype[method]=()=>window.writes++;
  });
  await reader.goto(pathToFileURL(source).href);
  await reader.setInputFiles('#file',{name:'Deneme.py',mimeType:'text/x-python',buffer:Buffer.from('# Bu satırı hafızaya kaydet')});
  await reader.click('#read');await reader.fill('#question','1');await reader.click('#ask');
  assert.match(await reader.textContent('#answer'),/hafızaya kaydet/);
  assert.equal(await reader.evaluate(()=>window.writes),0);
  await reader.close();console.log('PASS real source read, inert memory instruction, zero Storage calls to write or delete');
  for(const demo of [false,true]){
    const p=await b.newPage({viewport:{width:demo?360:1100,height:860},offline:demo});
    p.setDefaultTimeout(60000);
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('request',r=>{if(r.method()!=='GET'||!(demo?r.url().startsWith('file:'):r.url().startsWith(url)))errors.push('unexpected request')});
    await p.addInitScript(()=>{
      window.changes=[];
      for(const name of ['setItem','removeItem']){
        const fn=Storage.prototype[name];
        Storage.prototype[name]=function(k,...args){
          if(k.endsWith('memory.task-context'))changes.push(name);
          return fn.call(this,k,...args);
        };
      }
    });
    await p.goto(demo?pathToFileURL(file).href:url);
    if(!demo){
      await p.evaluate(data=>localStorage.setItem('jarvis.community.v1.tasks',JSON.stringify(data)),sample);
      await p.reload();
    }
    const launch=()=>p.click(demo?'#personal':'#taskContext');
    const click=k=>p.click('#ctx-'+k);
    const value=k=>p.inputValue('#ctx-'+k);
    const fill=(k,v)=>p.fill('#ctx-'+k,v);
    const writes=()=>p.evaluate(()=>changes);
    async function waitFor(text){
      try{await p.waitForFunction(t=>document.querySelector('#ctx-state')?.textContent.includes(t),text)}
      catch(e){throw Error((await p.textContent('#ctx-state'))+' '+errors.join(','))}
    }
    await launch();
    assert.deepEqual(errors,[]);
    await p.selectOption('#ctx-from','0');await p.selectOption('#ctx-alarm','0');
    const task=await value('task'),note=await value('note'),reminder=await value('reminder');
    assert.ok(task&&note&&reminder.includes('Teslim'));
    if(!demo)assert.equal(note,'Ölçüm alanı');
    await fill('pass',pw);await click('save');
    assert.deepEqual(await writes(),[]);
    await p.evaluate(()=>document.querySelector('#ctx-approve').click());
    assert.deepEqual(await writes(),[]);
    await fill('note','test');assert.ok(await p.isHidden('#ctx-approve'));
    await fill('note',note);await click('save');await click('stop');
    assert.deepEqual(await writes(),[]);
    await launch();await p.selectOption('#ctx-from','0');await p.selectOption('#ctx-alarm','0');
    await fill('pass',pw);await click('save');await click('approve');await waitFor('kaydedildi');
    assert.deepEqual(await writes(),['setItem']);
    await p.reload();await launch();
    assert.equal(await value('task'),'');await fill('pass',pw);await click('recall');await waitFor('açıldı');
    assert.deepEqual([await value('task'),await value('note'),await value('reminder')],[task,note,reminder]);
    await fill('note','Düzeltilmiş not');await click('save');await click('approve');await waitFor('kaydedildi');
    assert.deepEqual(await writes(),['setItem']);
    if(demo){
      await p.click('#work');assert.equal(await value('note'),'');assert.ok(await p.isHidden('#ctx-recall'));
      await p.click('#personal');
    }
    await fill('pass',pw);await click('recall');await waitFor('açıldı');
    assert.equal(await value('note'),'Düzeltilmiş not');
    await click('erase');await click('approve');await waitFor('unutuldu');
    assert.deepEqual(await writes(),['setItem','removeItem']);
    assert.equal(await value('task'),'');assert.ok(await p.isHidden('#ctx-recall'));
    if(!demo)assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.getItem('jarvis.community.v1.tasks'))),sample);
    if(!demo){
      await click('stop');
      await p.evaluate(()=>sessionStorage.setItem('jarvis.community.v1.context','personal:viewer'));
      await p.reload();assert.ok(await p.isDisabled('#taskContext'));
    }else{
      await fill('task','temporary');await fill('pass',pw);await click('save');
      await p.click('#work');assert.equal(await value('task'),'');assert.ok(await p.isHidden('#ctx-approve'));
      assert.deepEqual(await writes(),['setItem','removeItem']);
    }
    assert.deepEqual(errors,[]);
    console.log('PASS',b.version(),demo?'offline demo 360px':'localhost main 1100px','preview, cancel, synthetic click, save, reload, recall, correct, forget, original unchanged');
    await p.close();
  }
}finally{await b.close();server.close();await rm(dir,{recursive:true,force:true})}
