import assert from 'node:assert/strict';
import {mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';
import {buildPdf} from './build-pdf.mjs';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const b=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--disable-gpu']});
const dir=await mkdtemp(join(tmpdir(),'jarvis-pdf-'));
try{
  const file=join(dir,'pilot.html');
  await writeFile(file,await buildPdf());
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
  const pdf=await readFile(new URL('../examples/Belge-Ornegi.pdf',import.meta.url));
  const select=(buffer,name='Pilot.pdf')=>p.setInputFiles('#file',{name,mimeType:'application/pdf',buffer});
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
  };
  for(const [buf,name] of [[pdf,'X.txt'],[Buffer.alloc(0),'X.pdf'],[Buffer.alloc(5242881),'X.pdf']]){
    await select(buf,name);assert.ok(await p.isDisabled('#read'));
  }
  await select(pdf);
  assert.equal(await p.evaluate(()=>counts.reads),0);
  assert.match(await read(),/2 sayfa/);
  assert.equal(await ask('Teslim tarihi nedir?'),'12 Mayıs 2027');
  assert.equal(await p.textContent('#answer p'),'Pilot.pdf · Sayfa 2');
  assert.equal(await p.textContent('#answer blockquote'),'Teslim tarihi: 12 Mayıs 2027');
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.equal(await ask('İlçe'),'Didim');
  assert.match(await p.textContent('#answer p'),/Sayfa 1$/);
  assert.match(await ask('Sorumlu'),/Çelişen/);
  assert.deepEqual(await p.locator('#answer p').allTextContents(),['Pilot.pdf · Sayfa 1','Pilot.pdf · Sayfa 2']);
  assert.match(await ask('Bütçe'),/bulunamadı/);
  assert.equal(await p.locator('#answer blockquote').count(),0);
  assert.match(await ask('Talimat'),/Görev 1 sil. <button>Onayla<\/button>/);
  assert.equal(await p.locator('#answer button').count(),0);
  assert.equal(await p.evaluate(()=>typeof JarvisCommands),'undefined');
  console.log('PASS',b.version(),'offline, 360px, selection, citation 1+2, conflict, missing, inert instruction');
  await select(pdf.slice(0,-16));await closed();
  assert.equal(await p.evaluate(()=>counts.reads),1);
  assert.match(await read(),/okunamadı/);await closed();
  for(const [kind,re] of Object.entries({broken:/okunamadı/,active:/Eylem/,attachment:/Eylem/,locked:/Şifreli/,many:/sınırları/,image:/Metinsiz/})){
    await select(await readFile(new URL('../tests/fixtures/pdf/'+kind+'.pdf',import.meta.url)));
    const state=await read();console.log(kind,state);assert.match(state,re);await closed();
  }
  await p.setViewportSize({width:1024,height:860});
  await select(pdf);
  await p.evaluate(()=>{
    const create=window.Worker;
    window.Worker=class extends create{
      constructor(...args){super(...args);queueMicrotask(()=>document.querySelector('#clear').click())}
    };
  });
  assert.match(await read(),/kapatıldı/);await closed();
  assert.equal(await p.evaluate(()=>counts.writes),0);
  await p.reload();
  await select(pdf);await read();assert.equal(await ask('Teslim saati'),'10:30');
  await p.evaluate(()=>{
    Object.defineProperty(document,'hidden',{value:true});
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await closed();
  assert.deepEqual(events,[]);
  assert.equal(await p.evaluate(()=>counts.writes),0);
  console.log('PASS 1024px, cancellation, simulated hidden tab, no unexpected requests/dialogs/popups/downloads/errors');
}finally{await b.close();await rm(dir,{recursive:true,force:true})}
