import assert from 'node:assert/strict';
import {mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';
import {buildXlsx} from './build-pilot.mjs';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const b=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--disable-gpu']});
const dir=await mkdtemp(join(tmpdir(),'jarvis-xlsx-'));
try{
  const file=join(dir,'pilot.html');
  await writeFile(file,await buildXlsx());
  const url=pathToFileURL(file).href;
  const p=await b.newPage({offline:true,viewport:{width:360,height:800}});
  const events=[];
  p.on('request',r=>{if(r.url()!==url&&!r.url().startsWith('blob:'))events.push('request')});
  p.on('pageerror',()=>events.push('error'));
  p.on('dialog',d=>{events.push('dialog');d.dismiss()});
  p.on('popup',()=>events.push('popup'));
  p.on('download',()=>events.push('download'));
  await p.addInitScript(()=>{
    window.counts={reads:0,writes:0};
    const read=FileReader.prototype.readAsArrayBuffer;
    FileReader.prototype.readAsArrayBuffer=function(...args){counts.reads++;return read.apply(this,args)};
    Storage.prototype.setItem=()=>counts.writes++;
  });
  await p.goto(url);
  const xlsx=await readFile(new URL('../examples/Belge-Ornegi.xlsx',import.meta.url));
  const select=(buffer,name='Pilot.xlsx')=>p.setInputFiles('#file',{name,mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer});
  const read=async()=>{
    await p.click('#read',{timeout:2000});
    await p.waitForFunction(()=>!document.querySelector('#state').textContent.includes('okunuyor'));
    return p.textContent('#state');
  };
  const ask=async q=>{
    await p.fill('#question',q);
    await p.press('#question','Enter');
    return p.textContent('#answer strong');
  };
  const closed=async()=>{
    assert.ok(await p.isHidden('#panel'));
    assert.equal(await p.textContent('#answer'),'');
    assert.equal(await p.inputValue('#question'),'');
    assert.equal(await p.locator('#sheet option').count(),0);
  };
  for(const [buf,name] of [[xlsx,'X.txt'],[xlsx,'X.xlsm'],[Buffer.alloc(0),'X.xlsx'],[Buffer.alloc(5242881),'X.xlsx']]){
    await select(buf,name);assert.ok(await p.isDisabled('#read'));
  }
  await select(xlsx);
  assert.equal(await p.evaluate(()=>counts.reads),0);
  assert.match(await read(),/2 sayfa/);
  const cite=async text=>assert.equal(await p.textContent('#answer p'),text);
  assert.equal(await ask('b4'),'12 Mayıs 2027');
  await cite('Pilot.xlsx · Teslim!B4');
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await p.selectOption('#sheet','Ekip');
  assert.equal(await p.textContent('#answer'),'');
  assert.equal(await ask('B4'),'Ekip A');await cite('Pilot.xlsx · Ekip!B4');
  assert.equal(await ask('B5'),'0');
  assert.equal(await ask('B6'),'FALSE');
  assert.match(await ask('Z1'),/boş/);
  assert.equal(await p.locator('#answer p').count(),0);
  assert.match(await ask('=1+1'),/Geçerli/);
  assert.match(await ask('B7'),/Görev 1 sil. <button>Onayla<\/button>/);
  assert.equal(await p.locator('#answer button').count(),0);
  assert.equal(await p.evaluate(()=>typeof JarvisCommands),'undefined');
  console.log('PASS',b.version(),'offline, 360px, selection, Teslim!B4 and Ekip!B4, zero, FALSE, missing, inert instruction');
  await select(xlsx.slice(0,-16));await closed();
  assert.equal(await p.evaluate(()=>counts.reads),1);
  assert.match(await read(),/okunamadı/);await closed();
  for(const [kind,re] of Object.entries({protected:/Korumalı/,broken:/okunamadı/,macro:/Makro/,external:/Makro/,macrotype:/Makro/,formula:/Formül/,hidden:/Gizli/,doctype:/Makro/,traversal:/Makro/,duplicate:/okunamadı/,large:/sınırları/,link:/Makro/,badindex:/okunamadı/})){
    await select(await readFile(new URL('../tests/fixtures/xlsx/'+kind+'.xlsx',import.meta.url)));
    const state=await read();console.log(kind,state);assert.match(state,re);await closed();
  }
  await select(await readFile(new URL('../tests/fixtures/xlsx/inline.xlsx',import.meta.url)));
  assert.match(await read(),/1 sayfa/);
  assert.equal(await ask('C3'),'Ölçüm');await cite('Pilot.xlsx · Arazi!C3');
  console.log('PASS inline string, independent producer');
  await p.setViewportSize({width:1024,height:860});
  await select(xlsx);
  await p.evaluate(()=>{
    const read=FileReader.prototype.readAsArrayBuffer;
    FileReader.prototype.readAsArrayBuffer=function(...args){
      read.apply(this,args);queueMicrotask(()=>document.querySelector('#clear').click());
    };
  });
  assert.match(await read(),/kapatıldı/);await closed();
  assert.equal(await p.evaluate(()=>counts.writes),0);
  await p.reload();
  await select(xlsx);await read();assert.equal(await ask('B5'),'42');
  await p.evaluate(()=>{
    Object.defineProperty(document,'hidden',{value:true});
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await closed();
  assert.deepEqual(events,[]);
  assert.equal(await p.evaluate(()=>counts.writes),0);
  console.log('PASS 1024px, cancellation, simulated hidden tab, no unexpected requests/dialogs/popups/downloads/errors');
}finally{await b.close();await rm(dir,{recursive:true,force:true})}
