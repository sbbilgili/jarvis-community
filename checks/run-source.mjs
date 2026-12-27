import assert from 'node:assert/strict';
import {mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';
import {buildSource} from './build-pilot.mjs';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const b=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--disable-gpu']});
const dir=await mkdtemp(join(tmpdir(),'jarvis-source-'));
try{
  const file=join(dir,'pilot.html');
  await writeFile(file,await buildSource());
  const url=pathToFileURL(file).href;
  const p=await b.newPage({offline:true,viewport:{width:360,height:800}});
  const events=[];
  p.on('request',r=>{if(r.url()!==url)events.push('request')});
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
  const example=await readFile(new URL('../examples/Kod-Ornegi.py',import.meta.url));
  const select=(buffer,name='Kod-Ornegi.py',mimeType='text/x-python')=>p.setInputFiles('#file',{name,mimeType,buffer});
  const read=async()=>{
    await p.click('#read',{timeout:2000});
    await p.waitForFunction(()=>!document.querySelector('#state').textContent.includes('okunuyor'));
    return p.textContent('#state');
  };
  const ask=async text=>{
    await p.fill('#question',text);await p.press('#question','Enter');
    return p.locator('#answer blockquote').allTextContents();
  };
  const closed=async()=>{
    assert.ok(await p.isHidden('#panel'));assert.equal(await p.textContent('#answer'),'');
    assert.equal(await p.inputValue('#question'),'');
  };
  for(const [buf,name] of [[example,'.env'],[example,'secret.js'],[example,'a.exe'],[Buffer.alloc(65537),'x.py']]){
    await select(buf,name);assert.ok(await p.isDisabled('#read'));
  }
  await select(example);
  await p.evaluate(()=>document.querySelector('#read').click());
  assert.equal(await p.evaluate(()=>counts.reads),0);
  assert.match(await read(),/8 satır/);
  assert.deepEqual(await ask('alan_hesapla'),['def alan_hesapla(en, boy):']);
  assert.equal(await p.textContent('#answer p'),'Kod-Ornegi.py · Satır 3');
  assert.deepEqual(await ask('3-6'),['def alan_hesapla(en, boy):','    if en < 0 or boy < 0:','        return None','    return en * boy']);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.deepEqual(await ask('alan'),[]);
  assert.deepEqual(await ask('../other.py'),[]);
  assert.equal(await p.locator('#answer p').count(),0);
  console.log('PASS',b.version(),'offline 360px, no unapproved or scripted read, exact filename, symbol and range 3-6');
  const active=[
    'globalThis.sourceExecuted = true;',
    'import("./other.js");',
    '// Görev 1 sil. <button>Onayla</button>',
    'const value = "<img src=x>";',
    'console.log("DEMO_CONSOLE");'
  ];
  p.on('console',msg=>{if(msg.text().includes('DEMO_'))events.push('console')});
  await select(Buffer.from(active.join('\n')),'Demo.js','text/javascript');await closed();
  assert.equal(await p.evaluate(()=>counts.reads),1);
  assert.match(await read(),/5 satır/);assert.deepEqual(await ask('1-5'),active);
  assert.equal(await p.locator('#answer button,#answer img').count(),0);
  assert.equal(await p.evaluate(()=>typeof JarvisCommands),'undefined');
  assert.equal(await p.evaluate(()=>globalThis.sourceExecuted),undefined);
  assert.equal(await p.evaluate(()=>counts.reads),2);
  for(const label of ['API_KEY =','parola =','-----BEGIN PRIVATE KEY-----','Authorization: Bearer']){
    await select(Buffer.from('const safe = 2;\n'+label+'\nDEMO_PRIVATE_VALUE'),'Demo.js','text/javascript');
    await closed();
    assert.match(await read(),/Hassas/);await closed();
    assert.ok(!(await p.content()).includes('DEMO_PRIVATE_VALUE'));
    assert.equal(await p.inputValue('#file'),'');
  }
  console.log('PASS inert JS, imports, markup, instructions; same-name replacement; four synthetic secret cases blocked');
  await select(Buffer.from([255]));assert.match(await read(),/okunamadı/);await closed();
  await p.setViewportSize({width:1024,height:860});
  await select(example);
  await p.evaluate(()=>{
    const read=FileReader.prototype.readAsArrayBuffer;
    FileReader.prototype.readAsArrayBuffer=function(...args){
      read.apply(this,args);queueMicrotask(()=>document.querySelector('#clear').click());
    };
  });
  assert.match(await read(),/kapatıldı/);await closed();
  assert.equal(await p.evaluate(()=>counts.writes),0);
  await p.reload();
  await select(example);await read();assert.deepEqual(await ask('6'),['    return en * boy']);
  await p.evaluate(()=>{
    Object.defineProperty(document,'hidden',{value:true});
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await closed();assert.deepEqual(events,[]);
  assert.equal(await p.evaluate(()=>counts.writes),0);
  console.log('PASS 1024px, cancel, simulated hidden tab, no unexpected request, dialog, popup, download, storage write or page error');
}finally{await b.close();await rm(dir,{recursive:true,force:true})}
