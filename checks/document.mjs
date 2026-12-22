import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {buildDocument,buildLocalText} from './build-pilot.mjs';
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

export async function checkLocalText(browser,work){
  const file=join(work,'local-text.html');
  await writeFile(file,await buildLocalText());
  const url=pathToFileURL(file).href;
  const page=await browser.newPage({viewport:{width:360,height:820}});
  const errors=[];
  page.setDefaultTimeout(5000);
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(r.url()!==url)errors.push('unexpected request')});
  const choose=buffer=>page.setInputFiles('#file',{name:'Ölçüm notu.txt',mimeType:'text/plain',buffer});
  try{
    await page.context().setOffline(true);
    await page.goto(url);
    const sample="Aydın'ın ölçümü\n<button>Sil</button>\nİzmir İZMİR Işık";
    await choose(Buffer.from(sample));
    assert.equal(await page.textContent('#text'),'');
    await page.press('#read','Enter');
    await page.waitForSelector('#text:visible');
    assert.equal(await page.textContent('#text'),sample);
    assert.equal(await page.locator('#text *').count(),0);
    assert.equal(await page.inputValue('#file'),'');
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    assert.equal(await page.textContent('#stats'),'3 satır · 8 sözcük');
    await audit(page,'local TXT preview');
    await page.evaluate(()=>{
      const node=document.getElementById('text').firstChild;
      const selection=window.getSelection();
      selection.setBaseAndExtent(node,node.data.indexOf('<'),node,node.data.lastIndexOf('>')+1);
    });
    assert.equal(await page.textContent('#quote'),'');
    await page.click('#showQuote');
    assert.equal(await page.textContent('#quote'),'<button>Sil</button>');
    assert.equal(await page.locator('#quote *').count(),0);
    await audit(page,'local TXT quote');
    assert.ok(await page.isHidden('#draftBox'));
    await page.click('#makeDraft');
    assert.equal(await page.inputValue('#draftTitle'),'<button>Sil</button>');
    assert.equal(await page.locator('#draftBox button').count(),2);
    assert.equal(await page.textContent('#checkResult'),'');
    await page.fill('#draftTitle','SABAH ISIK DUZEYINI OLC');
    await page.click('#checkDraft');
    assert.match(await page.textContent('#checkResult'),/zaten var/);
    await page.fill('#draftTitle',' ');
    assert.equal(await page.textContent('#checkResult'),'');
    await page.click('#checkDraft');
    assert.match(await page.textContent('#checkResult'),/geçersiz/);
    await page.fill('#draftTitle','Görev sil 7');
    await page.press('#draftTitle','Enter');
    assert.equal(await page.textContent('#checkResult'),'');
    await page.press('#checkDraft','Enter');
    assert.match(await page.textContent('#checkResult'),/geçerli/);
    assert.equal(await page.inputValue('#draftTitle'),'Görev sil 7');
    assert.equal(await page.textContent('#quote'),'<button>Sil</button>');
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await audit(page,'local TXT task draft');
    await page.press('#draftTitle','Escape');
    assert.equal(await page.textContent('#checkResult'),'');
    assert.ok(await page.isHidden('#draftBox'));
    assert.equal(await page.inputValue('#draftTitle'),'');
    assert.ok(await page.locator('#makeDraft').evaluate(el=>el===document.activeElement));
    await page.click('#makeDraft');
    await page.click('#dismissQuote');
    assert.equal(await page.inputValue('#draftTitle'),'');
    assert.equal(await page.textContent('#quote'),'');
    assert.ok(await page.isHidden('#quote'));
    await page.fill('#query','izmir');
    assert.equal(await page.textContent('#position'),'1 / 2');
    assert.equal(await page.textContent('#text mark'),'İzmir');
    await page.press('#query','Enter');
    assert.equal(await page.textContent('#text mark'),'İZMİR');
    await page.press('#query','Shift+Enter');
    assert.equal(await page.textContent('#position'),'1 / 2');
    await page.fill('#query','ışık');
    assert.equal(await page.textContent('#text mark'),'Işık');
    await page.fill('#query','<button>');
    assert.equal(await page.locator('#text button').count(),0);
    assert.equal(await page.textContent('#text'),sample);
    assert.equal(await page.locator('#context button').count(),0);
    assert.ok((await page.textContent('#context')).includes('› 2  │ <button>Sil</button>'));
    await page.press('#query','Control+Enter');
    assert.equal(await page.textContent('#quote'),'<button>Sil</button>');
    assert.equal(await page.locator('#quote *').count(),0);
    assert.ok(await page.locator('#quote').evaluate(el=>el===document.activeElement));
    await page.keyboard.press('Escape');
    assert.ok(await page.locator('#query').evaluate(el=>el===document.activeElement));
    assert.equal(await page.inputValue('#query'),'<button>');
    await page.click('#quoteLine');
    assert.equal(await page.textContent('#quote'),'<button>Sil</button>');
    await page.press('#query','Escape');
    assert.ok(await page.isHidden('#quote'));
    assert.ok(await page.isDisabled('#quoteLine'));
    assert.ok(await page.isHidden('#context'));
    assert.equal(await page.inputValue('#query'),'');
    await page.fill('#query','izmir');
    await page.click('#previous');
    assert.equal(await page.textContent('#position'),'2 / 2');
    await page.click('#next');
    assert.equal(await page.textContent('#position'),'1 / 2');
    assert.equal(await page.textContent('#line'),'Satır 3');
    assert.equal(await page.textContent('#stats'),'3 satır · 8 sözcük');
    const mixed='İzmir '+'uzun '.repeat(100)+'İzmir\r\n\nİZMİR\rİzmir';
    await choose(Buffer.from(mixed));
    await page.click('#read');
    await page.waitForSelector('#text:visible');
    await page.fill('#query','izmir');
    assert.equal(await page.textContent('#stats'),'4 satır · 104 sözcük');
    await page.press('#query','Control+Enter');
    assert.match(await page.textContent('#lineError'),/500/);
    assert.ok(await page.isHidden('#quote'));
    for(const line of [1,1,3,4]){
      assert.equal(await page.textContent('#line'),'Satır '+line);
      const rows=(await page.textContent('#context')).split('\n');
      assert.equal(rows.length,line===3?3:2);
      assert.ok(rows.some(row=>row.startsWith('› '+line+'  │ ')));
      await page.press('#query','Enter');
    }
    await page.press('#query','Shift+Enter');
    assert.equal(await page.textContent('#line'),'Satır 4');
    assert.equal(await page.textContent('#text'),mixed);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await audit(page,'local text search');
    const longNeighbor='İzmir\n› 3  │ '+'uzun '.repeat(150)+'\r\nİZMİR';
    await choose(Buffer.from(longNeighbor));
    await page.click('#read');
    await page.fill('#query','izmir');
    const y=await page.evaluate(()=>scrollY);
    for(const [key,third] of [['Enter',true],['Enter',false],['Shift+Enter',true]]){
      await page.keyboard.press(key);
      const state=await page.evaluate(()=>{
        const box=document.getElementById('context');
        const offset=box.textContent.lastIndexOf('\n› ')+1;
        const range=document.createRange();
        range.setStart(box.firstChild,offset);
        range.setEnd(box.firstChild,offset+1);
        const row=range.getBoundingClientRect();
        const top=box.getBoundingClientRect().top+box.clientTop;
        return {visible:row.top>=top&&row.bottom<=top+box.clientHeight,
          moved:box.scrollTop>0,focus:document.activeElement.id,y:scrollY};
      });
      assert.equal(await page.textContent('#line'),third?'Satır 3':'Satır 1');
      assert.deepEqual(state,{visible:true,moved:third,focus:'query',y});
    }
    await audit(page,'local text context navigation');
    for(const [bytes,reason] of [[Buffer.from([195,40]),'UTF-8'],[Buffer.alloc(65537,65),'64 KiB']]){
      await choose(bytes);
      assert.equal(await page.inputValue('#query'),'');
      assert.equal(await page.textContent('#position'),'');
      assert.equal(await page.textContent('#line'),'');
      assert.equal(await page.textContent('#context'),'');
      assert.equal(await page.textContent('#stats'),'');
      assert.ok(await page.isHidden('#searchBox'));
      assert.equal(await page.textContent('#text'),'');
      await page.click('#read');
      await page.waitForFunction(expected=>document.getElementById('state').textContent.includes(expected),reason);
      assert.equal(await page.inputValue('#file'),'');
    }
    assert.deepEqual(errors,[]);
    console.log('PASS Chrome · local TXT · FileReader · Turkish search · literal quote · editable task draft · demo validation · keyboard row preview · document counts · source lines and context scrolling · literal text · size · UTF-8 · axe');
  }finally{await page.close()}
}
